import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  sql,
} from 'drizzle-orm';
import { Router, type Response } from 'express';
import multer from 'multer';
import sharp, { type Metadata } from 'sharp';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  adminAuditLogs,
  adminSessions,
  adminUsers,
  categories,
  heroSlides,
  homepageFeatures,
  inventory,
  orderItems,
  orders,
  orderStatusHistory,
  productImages,
  products,
  productVariants,
  siteSettings,
  uploadedAssets,
} from '../../db/schema.ts';
import {
  ADMIN_COOKIE_NAME,
  type AdminRequest,
  checkRateLimit,
  clearSecureCookie,
  createAdminSession,
  hashPassword,
  logAdminAction,
  requireAdmin,
  resolveAdminSession,
  verifyPassword,
} from '../auth.ts';
import { ensureSeeded, isLocalDevEnv } from '../seed.ts';
import { hydrateProducts } from './public.ts';

export const adminRouter = Router();

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const ALLOWED_UPLOAD_FOLDERS = new Set([
  'logos',
  'hero',
  'categories',
  'products',
]);

for (const folder of ALLOWED_UPLOAD_FOLDERS) {
  fs.mkdirSync(path.join(UPLOADS_ROOT, folder), { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

adminRouter.use(async (_req, _res, next) => {
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    next(err);
  }
});

// --- Auth Status & First-Run Bootstrap ---
adminRouter.get('/auth/status', async (_req, res: Response) => {
  try {
    const [{ total }] = await db.select({ total: count() }).from(adminUsers);
    res.json({
      needsBootstrap: total === 0,
      isLocalDev: isLocalDevEnv(),
    });
  } catch (err) {
    console.error('Auth status error:', err);
    res.status(500).json({ error: 'Failed to check admin auth status' });
  }
});

adminRouter.post('/auth/bootstrap', async (req, res: Response) => {
  try {
    const schema = z.object({
      username: z
        .string()
        .trim()
        .min(3)
        .max(40)
        .regex(/^[a-zA-Z0-9_.-]+$/),
      password: z.string().min(8).max(128),
      fullName: z.string().trim().min(2).max(80).default('MenStyle Admin'),
      email: z.string().email().optional().or(z.literal('')),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error:
          'ইউজারনেম (৩+ অক্ষর) এবং শক্তিশালী পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) দিন',
      });
    }

    const [{ total }] = await db.select({ total: count() }).from(adminUsers);
    if (total > 0) {
      return res.status(403).json({ error: 'Admin account already initialized' });
    }

    if (
      parsed.data.username.toLowerCase() === 'admin' &&
      parsed.data.password === 'admin' &&
      !isLocalDevEnv()
    ) {
      return res.status(400).json({
        error: 'প্রোডাকশনে ডিফল্ট admin পাসওয়ার্ড ব্যবহার করা যাবে না',
      });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(adminUsers)
      .values({
        username: parsed.data.username,
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        passwordHash,
        role: 'super_admin',
        mustChangePassword: false,
        isActive: true,
      })
      .returning();

    const { csrfToken } = await createAdminSession(created.id, req, res);
    await logAdminAction({
      adminUserId: created.id,
      action: 'ADMIN_BOOTSTRAP',
      entityType: 'admin_users',
      entityId: created.id,
      ipAddress: req.ip,
    });

    res.status(201).json({
      admin: {
        id: created.id,
        username: created.username,
        fullName: created.fullName,
        email: created.email,
        role: created.role,
        mustChangePassword: created.mustChangePassword,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Admin bootstrap error:', err);
    res.status(500).json({ error: 'Failed to create admin account' });
  }
});

// --- Admin Login ---
adminRouter.post('/auth/login', async (req, res: Response) => {
  try {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    const rl = checkRateLimit(
      `admin_login:${req.ip}:${username.toLowerCase()}`,
      10,
      15 * 60 * 1000
    );
    if (!rl.allowed) {
      return res.status(429).json({
        error: `অনেকবার ভুল চেষ্টা হয়েছে। ${Math.ceil(rl.retryAfterSec / 60)} মিনিট পর আবার চেষ্টা করুন।`,
      });
    }

    if (!username || !password) {
      return res
        .status(400)
        .json({ error: 'ইউজারনেম এবং পাসওয়ার্ড উভয়ই দিন' });
    }

    // Block development default credentials in production
    if (!isLocalDevEnv() && username === 'admin' && password === 'admin') {
      return res.status(403).json({
        error: 'প্রোডাকশন পরিবেশে ডিফল্ট ডেভেলপমেন্ট ক্রেডেনশিয়াল অনুমোদিত নয়',
      });
    }

    const [user] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.username, username))
      .limit(1);

    if (!user || !user.isActive) {
      return res
        .status(401)
        .json({ error: 'ভুল ইউজারনেম অথবা পাসওয়ার্ড' });
    }

    const valid = await verifyPassword(user.passwordHash, password);
    if (!valid) {
      await logAdminAction({
        adminUserId: user.id,
        action: 'ADMIN_LOGIN_FAILED',
        entityType: 'admin_users',
        entityId: user.id,
        ipAddress: req.ip,
      });
      return res
        .status(401)
        .json({ error: 'ভুল ইউজারনেম অথবা পাসওয়ার্ড' });
    }

    // Extra production guard: reject if account still uses default dev password
    if (!isLocalDevEnv() && user.mustChangePassword) {
      const stillDefault = await verifyPassword(user.passwordHash, 'admin');
      if (stillDefault) {
        return res.status(403).json({
          error:
            'প্রোডাকশনে প্রবেশের আগে ডেভেলপমেন্ট পাসওয়ার্ড পরিবর্তন করা বাধ্যতামূলক',
        });
      }
    }

    await db
      .update(adminUsers)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(adminUsers.id, user.id));

    const { csrfToken } = await createAdminSession(user.id, req, res);

    await logAdminAction({
      adminUserId: user.id,
      action: 'ADMIN_LOGIN_SUCCESS',
      entityType: 'admin_users',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({
      admin: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'লগইন করতে সমস্যা হয়েছে' });
  }
});

adminRouter.get('/auth/me', async (req, res: Response) => {
  try {
    const admin = await resolveAdminSession(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    res.json({
      admin: {
        id: admin.adminUserId,
        username: admin.username,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        mustChangePassword: admin.mustChangePassword,
      },
      csrfToken: admin.csrfToken,
    });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to load session' });
  }
});

adminRouter.post('/auth/logout', requireAdmin, async (req: AdminRequest, res: Response) => {
  try {
    if (req.admin) {
      await db
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(eq(adminSessions.id, req.admin.sessionId));
      await logAdminAction({
        adminUserId: req.admin.adminUserId,
        action: 'ADMIN_LOGOUT',
        entityType: 'admin_sessions',
        entityId: req.admin.sessionId,
        ipAddress: req.ip,
      });
    }
    clearSecureCookie(req, res, ADMIN_COOKIE_NAME);
    res.json({ ok: true });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Failed to logout' });
  }
});

// Protect all routes below with requireAdmin
adminRouter.use(requireAdmin);

// --- Admin Profile & Password Change ---
adminRouter.patch('/profile', async (req: AdminRequest, res: Response) => {
  try {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(80),
      email: z.string().email().optional().or(z.literal('')),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'সঠিক তথ্য দিন' });
    }

    const [updated] = await db
      .update(adminUsers)
      .set({
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, req.admin!.adminUserId))
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_ADMIN_PROFILE',
      entityType: 'admin_users',
      entityId: req.admin!.adminUserId,
      ipAddress: req.ip,
    });

    res.json({
      admin: {
        id: updated.id,
        username: updated.username,
        fullName: updated.fullName,
        email: updated.email,
        role: updated.role,
        mustChangePassword: updated.mustChangePassword,
      },
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'প্রোফাইল আপডেট করতে সমস্যা হয়েছে' });
  }
});

adminRouter.post('/profile/password', async (req: AdminRequest, res: Response) => {
  try {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে' });
    }
    if (parsed.data.newPassword === 'admin') {
      return res
        .status(400)
        .json({ error: 'অন্য একটি শক্তিশালী পাসওয়ার্ড নির্বাচন করুন' });
    }

    const [user] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, req.admin!.adminUserId))
      .limit(1);

    if (!user || !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
      return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়' });
    }

    const nextHash = await hashPassword(parsed.data.newPassword);
    await db
      .update(adminUsers)
      .set({
        passwordHash: nextHash,
        mustChangePassword: false,
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, user.id));

    await logAdminAction({
      adminUserId: user.id,
      action: 'CHANGE_ADMIN_PASSWORD',
      entityType: 'admin_users',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({ ok: true, mustChangePassword: false });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে' });
  }
});

// --- Dashboard Overview ---
adminRouter.get('/dashboard', async (_req: AdminRequest, res: Response) => {
  try {
    const [
      [totalProdRow],
      [activeProdRow],
      [totalCatRow],
      [totalOrderRow],
      [pendingOrderRow],
      [deliveredOrderRow],
      [codRevenueRow],
      recentOrders,
      lowStockRows,
      auditRows,
    ] = await Promise.all([
      db
        .select({ total: count() })
        .from(products)
        .where(eq(products.isArchived, false)),
      db
        .select({ total: count() })
        .from(products)
        .where(and(eq(products.isActive, true), eq(products.isArchived, false))),
      db
        .select({ total: count() })
        .from(categories)
        .where(eq(categories.isArchived, false)),
      db.select({ total: count() }).from(orders),
      db
        .select({ total: count() })
        .from(orders)
        .where(eq(orders.orderStatus, 'Pending')),
      db
        .select({ total: count() })
        .from(orders)
        .where(eq(orders.orderStatus, 'Delivered')),
      db
        .select({
          total: sql<number>`COALESCE(SUM(${orders.grandTotalBdt}), 0)::int`,
        })
        .from(orders)
        .where(eq(orders.paymentStatus, 'COLLECTED')),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8),
      db
        .select({
          variantId: productVariants.id,
          productId: products.id,
          productNameBn: products.nameBn,
          size: productVariants.size,
          colorName: productVariants.colorName,
          sku: productVariants.sku,
          quantity: inventory.quantity,
          lowStockThreshold: inventory.lowStockThreshold,
        })
        .from(inventory)
        .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
        .innerJoin(products, eq(productVariants.productId, products.id))
        .where(
          and(
            eq(products.isArchived, false),
            sql`${inventory.quantity} <= ${inventory.lowStockThreshold}`
          )
        )
        .orderBy(asc(inventory.quantity))
        .limit(8),
      db
        .select()
        .from(adminAuditLogs)
        .orderBy(desc(adminAuditLogs.createdAt))
        .limit(10),
    ]);

    res.json({
      stats: {
        totalProducts: totalProdRow.total,
        activeProducts: activeProdRow.total,
        totalCategories: totalCatRow.total,
        totalOrders: totalOrderRow.total,
        pendingOrders: pendingOrderRow.total,
        deliveredOrders: deliveredOrderRow.total,
        collectedCodRevenueBdt: Number(codRevenueRow.total || 0),
      },
      recentOrders,
      lowStockVariants: lowStockRows,
      recentAuditLogs: auditRows,
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'ড্যাশবোর্ড ডেটা লোড করতে সমস্যা হয়েছে' });
  }
});

// --- Secure Image Upload System ---
adminRouter.post(
  '/upload',
  upload.single('file'),
  async (req: AdminRequest, res: Response) => {
    try {
      const folder = String(req.body?.folder || 'products').trim();
      if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
        return res.status(400).json({ error: 'অকার্যকর ফোল্ডার' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'কোনো ছবি নির্বাচন করা হয়নি' });
      }

      const allowedMimes = new Set([
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
      ]);
      if (!allowedMimes.has(req.file.mimetype)) {
        return res.status(400).json({
          error: 'শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে',
        });
      }

      // Decode & verify real image headers using sharp (blocks disguised executables/SVG)
      let meta: Metadata;
      try {
        meta = await sharp(req.file.buffer).metadata();
      } catch {
        return res
          .status(400)
          .json({ error: 'অকার্যকর বা ক্ষতিগ্রস্ত ইমেজ ফাইল' });
      }

      if (
        !meta.format ||
        !['jpeg', 'png', 'webp', 'gif'].includes(meta.format)
      ) {
        return res.status(400).json({ error: 'সমর্থিত ইমেজ ফরম্যাট নয়' });
      }

      const variantType = String(req.body?.variant || '');
      let targetWidth = 1200;
      let targetHeight = 1200;
      let fit: 'cover' | 'inside' = 'inside';

      if (folder === 'logos') {
        targetWidth = 600;
        targetHeight = 200;
        fit = 'inside';
      } else if (folder === 'categories') {
        targetWidth = 800;
        targetHeight = 800;
        fit = 'cover';
      } else if (folder === 'hero') {
        if (variantType === 'mobile') {
          targetWidth = 1200;
          targetHeight = 650;
        } else {
          targetWidth = 1920;
          targetHeight = 750;
        }
        fit = 'cover';
      } else {
        targetWidth = 1200;
        targetHeight = 1200;
        fit = 'cover';
      }

      const preservePng = folder === 'logos' && meta.format === 'png';
      const ext = preservePng ? 'png' : 'webp';
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const folderDir = path.resolve(UPLOADS_ROOT, folder);
      const outPath = path.resolve(folderDir, safeName);

      if (!outPath.startsWith(folderDir + path.sep)) {
        return res.status(400).json({ error: 'Invalid file path' });
      }

      let pipeline = sharp(req.file.buffer)
        .rotate()
        .resize(targetWidth, targetHeight, {
          fit,
          withoutEnlargement: false,
        });

      const outBuffer = preservePng
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : await pipeline.webp({ quality: 86 }).toBuffer();

      const outMeta = await sharp(outBuffer).metadata();
      await fs.promises.writeFile(outPath, outBuffer);

      const url = `/uploads/${folder}/${safeName}`;
      await db.insert(uploadedAssets).values({
        folder,
        filename: safeName,
        mimeType: preservePng ? 'image/png' : 'image/webp',
        width: outMeta.width || targetWidth,
        height: outMeta.height || targetHeight,
        sizeBytes: outBuffer.length,
        url,
        uploadedByAdminId: req.admin!.adminUserId,
      });

      await logAdminAction({
        adminUserId: req.admin!.adminUserId,
        action: 'UPLOAD_IMAGE',
        entityType: 'uploaded_assets',
        entityId: url,
        details: { folder, width: outMeta.width, height: outMeta.height },
        ipAddress: req.ip,
      });

      res.status(201).json({
        url,
        width: outMeta.width,
        height: outMeta.height,
        sizeBytes: outBuffer.length,
      });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'ছবি আপলোড করতে সমস্যা হয়েছে' });
    }
  }
);

// --- Products Management ---
adminRouter.get('/products', async (_req: AdminRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(products)
      .orderBy(asc(products.sortOrder), desc(products.id));
    res.json(await hydrateProducts(rows));
  } catch (err) {
    console.error('Admin products list error:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

adminRouter.get('/products/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    if (!rows.length) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const [hydrated] = await hydrateProducts(rows);
    res.json(hydrated);
  } catch (err) {
    console.error('Admin single product error:', err);
    res.status(500).json({ error: 'Failed to load product' });
  }
});

const productPayloadSchema = z.object({
  categoryId: z.number().int().positive(),
  nameBn: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/),
  descriptionBn: z.string().trim().min(2),
  descriptionEn: z.string().trim().optional().default(''),
  sku: z.string().trim().min(2).max(60),
  priceBdt: z.number().int().min(1),
  originalPriceBdt: z.number().int().min(1).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isOffer: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isArchived: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  images: z
    .array(
      z.object({
        imageUrl: z.string().min(1),
        altText: z.string().optional().default(''),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .min(1, 'কমপক্ষে একটি ছবি দিন'),
  variants: z
    .array(
      z.object({
        id: z.number().int().optional(),
        size: z.string().trim().min(1).max(20),
        colorName: z.string().trim().min(1).max(40),
        colorHex: z.string().trim().min(4).max(16),
        sku: z.string().trim().min(2).max(80),
        priceOverrideBdt: z.number().int().min(1).nullable().optional(),
        isActive: z.boolean().default(true),
        stockQuantity: z.number().int().min(0).default(0),
        lowStockThreshold: z.number().int().min(0).default(5),
      })
    )
    .min(1, 'কমপক্ষে একটি সাইজ ও কালার ভ্যারিয়েন্ট দিন'),
});

adminRouter.post('/products', async (req: AdminRequest, res: Response) => {
  try {
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'অকার্যকর পণ্যের তথ্য',
      });
    }
    const d = parsed.data;
    const discountPercent =
      d.originalPriceBdt && d.originalPriceBdt > d.priceBdt
        ? Math.round(
            ((d.originalPriceBdt - d.priceBdt) / d.originalPriceBdt) * 100
          )
        : 0;

    const created = await db.transaction(async (tx) => {
      const [prod] = await tx
        .insert(products)
        .values({
          categoryId: d.categoryId,
          nameBn: d.nameBn,
          nameEn: d.nameEn,
          slug: d.slug,
          descriptionBn: d.descriptionBn,
          descriptionEn: d.descriptionEn,
          sku: d.sku,
          priceBdt: d.priceBdt,
          originalPriceBdt: d.originalPriceBdt ?? null,
          discountPercent,
          isFeatured: d.isFeatured,
          isOffer: d.isOffer,
          isActive: d.isActive,
          isArchived: d.isArchived,
          sortOrder: d.sortOrder,
        })
        .returning();

      await tx.insert(productImages).values(
        d.images.map((im, idx) => ({
          productId: prod.id,
          imageUrl: im.imageUrl,
          altText: im.altText || d.nameBn,
          isPrimary: idx === 0 ? true : Boolean(im.isPrimary),
          sortOrder: idx + 1,
        }))
      );

      for (const v of d.variants) {
        const [variant] = await tx
          .insert(productVariants)
          .values({
            productId: prod.id,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex,
            sku: v.sku,
            priceOverrideBdt: v.priceOverrideBdt ?? null,
            isActive: v.isActive,
          })
          .returning();

        await tx.insert(inventory).values({
          variantId: variant.id,
          quantity: v.stockQuantity,
          lowStockThreshold: v.lowStockThreshold,
        });
      }

      return prod;
    });

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'CREATE_PRODUCT',
      entityType: 'products',
      entityId: created.id,
      details: { slug: created.slug, sku: created.sku },
      ipAddress: req.ip,
    });

    res.status(201).json(created);
  } catch (err: any) {
    console.error('Create product error:', err);
    if (err?.code === '23505') {
      return res
        .status(409)
        .json({ error: 'এই Slug বা SKU ইতিমধ্যে ব্যবহৃত হয়েছে' });
    }
    res.status(500).json({ error: 'পণ্য তৈরি করতে সমস্যা হয়েছে' });
  }
});

adminRouter.put('/products/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'অকার্যকর পণ্যের তথ্য',
      });
    }
    const d = parsed.data;
    const discountPercent =
      d.originalPriceBdt && d.originalPriceBdt > d.priceBdt
        ? Math.round(
            ((d.originalPriceBdt - d.priceBdt) / d.originalPriceBdt) * 100
          )
        : 0;

    const updated = await db.transaction(async (tx) => {
      const [prod] = await tx
        .update(products)
        .set({
          categoryId: d.categoryId,
          nameBn: d.nameBn,
          nameEn: d.nameEn,
          slug: d.slug,
          descriptionBn: d.descriptionBn,
          descriptionEn: d.descriptionEn,
          sku: d.sku,
          priceBdt: d.priceBdt,
          originalPriceBdt: d.originalPriceBdt ?? null,
          discountPercent,
          isFeatured: d.isFeatured,
          isOffer: d.isOffer,
          isActive: d.isActive,
          isArchived: d.isArchived,
          sortOrder: d.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!prod) {
        throw new Error('NOT_FOUND');
      }

      await tx.delete(productImages).where(eq(productImages.productId, id));
      await tx.insert(productImages).values(
        d.images.map((im, idx) => ({
          productId: id,
          imageUrl: im.imageUrl,
          altText: im.altText || d.nameBn,
          isPrimary: idx === 0 ? true : Boolean(im.isPrimary),
          sortOrder: idx + 1,
        }))
      );

      // Sync variants cleanly (preserve existing variant IDs if provided)
      const existingVars = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, id));
      const keepIds = new Set(
        d.variants.map((v) => v.id).filter((x): x is number => Boolean(x))
      );

      for (const ev of existingVars) {
        if (!keepIds.has(ev.id)) {
          await tx.delete(productVariants).where(eq(productVariants.id, ev.id));
        }
      }

      for (const v of d.variants) {
        if (v.id && existingVars.some((e) => e.id === v.id)) {
          await tx
            .update(productVariants)
            .set({
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              sku: v.sku,
              priceOverrideBdt: v.priceOverrideBdt ?? null,
              isActive: v.isActive,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, v.id));

          await tx
            .update(inventory)
            .set({
              quantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              updatedAt: new Date(),
            })
            .where(eq(inventory.variantId, v.id));
        } else {
          const [insertedVar] = await tx
            .insert(productVariants)
            .values({
              productId: id,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              sku: v.sku,
              priceOverrideBdt: v.priceOverrideBdt ?? null,
              isActive: v.isActive,
            })
            .returning();

          await tx.insert(inventory).values({
            variantId: insertedVar.id,
            quantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
          });
        }
      }

      return prod;
    });

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_PRODUCT',
      entityType: 'products',
      entityId: id,
      details: { slug: updated.slug },
      ipAddress: req.ip,
    });

    res.json(updated);
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') {
      return res.status(404).json({ error: 'পণ্যটি পাওয়া যায়নি' });
    }
    if (err?.code === '23505') {
      return res
        .status(409)
        .json({ error: 'এই Slug বা SKU ইতিমধ্যে ব্যবহৃত হয়েছে' });
    }
    console.error('Update product error:', err);
    res.status(500).json({ error: 'পণ্য আপডেট করতে সমস্যা হয়েছে' });
  }
});

adminRouter.patch('/products/:id/quick', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      isActive: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
      isOffer: z.boolean().optional(),
      isArchived: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input' });
    }
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'QUICK_UPDATE_PRODUCT',
      entityType: 'products',
      entityId: id,
      details: parsed.data,
      ipAddress: req.ip,
    });

    res.json(updated);
  } catch (err) {
    console.error('Quick update product error:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// --- Categories Management ---
adminRouter.get('/categories', async (_req: AdminRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    res.json(rows);
  } catch (err) {
    console.error('Admin categories error:', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

const categorySchema = z.object({
  nameBn: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(300).optional().default(''),
  imageUrl: z.string().min(1),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  isArchived: z.boolean().default(false),
});

adminRouter.post('/categories', async (req: AdminRequest, res: Response) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'সঠিক ক্যাটাগরি তথ্য দিন' });
    }
    const [created] = await db
      .insert(categories)
      .values(parsed.data)
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'CREATE_CATEGORY',
      entityType: 'categories',
      entityId: created.id,
      details: { slug: created.slug },
      ipAddress: req.ip,
    });

    res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'এই Slug ইতিমধ্যে ব্যবহৃত হয়েছে' });
    }
    console.error('Create category error:', err);
    res.status(500).json({ error: 'ক্যাটাগরি তৈরি করতে সমস্যা হয়েছে' });
  }
});

adminRouter.put('/categories/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'সঠিক ক্যাটাগরি তথ্য দিন' });
    }
    const [updated] = await db
      .update(categories)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_CATEGORY',
      entityType: 'categories',
      entityId: id,
      details: { slug: updated.slug },
      ipAddress: req.ip,
    });

    res.json(updated);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'এই Slug ইতিমধ্যে ব্যবহৃত হয়েছে' });
    }
    console.error('Update category error:', err);
    res.status(500).json({ error: 'ক্যাটাগরি আপডেট করতে সমস্যা হয়েছে' });
  }
});

// --- Hero Slides Management ---
adminRouter.get('/hero', async (_req: AdminRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(heroSlides)
      .orderBy(asc(heroSlides.sortOrder), asc(heroSlides.id));
    res.json(rows);
  } catch (err) {
    console.error('Admin hero error:', err);
    res.status(500).json({ error: 'Failed to load hero slides' });
  }
});

const heroSlideSchema = z.object({
  subtitle: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(300),
  badgeText: z.string().trim().max(60).default('নতুন কালেকশন'),
  ctaText: z.string().trim().min(1).max(60),
  ctaLink: z.string().trim().min(1).max(200),
  desktopImageUrl: z.string().min(1),
  mobileImageUrl: z.string().min(1),
  focalPointX: z.number().int().min(0).max(100).default(75),
  focalPointY: z.number().int().min(0).max(100).default(25),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

adminRouter.post('/hero', async (req: AdminRequest, res: Response) => {
  try {
    const parsed = heroSlideSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'সঠিক স্লাইড তথ্য দিন' });
    }
    const [created] = await db
      .insert(heroSlides)
      .values(parsed.data)
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'CREATE_HERO_SLIDE',
      entityType: 'hero_slides',
      entityId: created.id,
      ipAddress: req.ip,
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('Create hero error:', err);
    res.status(500).json({ error: 'Failed to create slide' });
  }
});

adminRouter.put('/hero/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const parsed = heroSlideSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'সঠিক স্লাইড তথ্য দিন' });
    }
    const [updated] = await db
      .update(heroSlides)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(heroSlides.id, id))
      .returning();

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_HERO_SLIDE',
      entityType: 'hero_slides',
      entityId: id,
      ipAddress: req.ip,
    });
    res.json(updated);
  } catch (err) {
    console.error('Update hero error:', err);
    res.status(500).json({ error: 'Failed to update slide' });
  }
});

adminRouter.delete('/hero/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await db.delete(heroSlides).where(eq(heroSlides.id, id));
    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'DELETE_HERO_SLIDE',
      entityType: 'hero_slides',
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete hero error:', err);
    res.status(500).json({ error: 'Failed to delete slide' });
  }
});

// --- Orders Management ---
adminRouter.get('/orders', async (req: AdminRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const paymentStatus = String(req.query.paymentStatus || '').trim();

    let rows = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    if (status && status !== 'ALL') {
      rows = rows.filter((o) => o.orderStatus === status);
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      rows = rows.filter((o) => o.paymentStatus === paymentStatus);
    }
    if (q) {
      rows = rows.filter(
        (o) =>
          o.orderReference.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          o.district.toLowerCase().includes(q)
      );
    }

    const orderIds = rows.map((o) => o.id);
    const items =
      orderIds.length > 0
        ? await db
            .select()
            .from(orderItems)
            .where(inArray(orderItems.orderId, orderIds))
        : [];
    const itemsMap = new Map<number, typeof items>();
    for (const it of items) {
      const arr = itemsMap.get(it.orderId) || [];
      arr.push(it);
      itemsMap.set(it.orderId, arr);
    }

    res.json(
      rows.map((o) => ({
        ...o,
        items: itemsMap.get(o.id) || [],
      }))
    );
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

adminRouter.get('/orders/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const [items, history] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, id)),
      db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, id))
        .orderBy(asc(orderStatusHistory.createdAt)),
    ]);

    res.json({ ...order, items, history });
  } catch (err) {
    console.error('Admin order detail error:', err);
    res.status(500).json({ error: 'Failed to load order details' });
  }
});

const ALLOWED_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
] as const;

adminRouter.patch('/orders/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      orderStatus: z.enum(ALLOWED_ORDER_STATUSES).optional(),
      paymentStatus: z.enum(['UNPAID', 'COLLECTED', 'REFUNDED']).optional(),
      internalNote: z.string().max(1000).optional(),
      statusNote: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid order update payload' });
    }

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);
      if (!existing) throw new Error('NOT_FOUND');

      const nextOrderStatus = parsed.data.orderStatus ?? existing.orderStatus;
      const nextPaymentStatus =
        parsed.data.paymentStatus ?? existing.paymentStatus;
      const collectedAt =
        nextPaymentStatus === 'COLLECTED' && existing.paymentStatus !== 'COLLECTED'
          ? new Date()
          : nextPaymentStatus !== 'COLLECTED'
            ? null
            : existing.collectedAt;

      // Restore inventory if transitioning into Cancelled/Returned from an active status
      const restorableFrom = !['Cancelled', 'Returned'].includes(
        existing.orderStatus
      );
      const movingToRestored = ['Cancelled', 'Returned'].includes(
        nextOrderStatus
      );
      if (restorableFrom && movingToRestored) {
        const oItems = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, id));
        for (const it of oItems) {
          if (it.variantId) {
            await tx
              .update(inventory)
              .set({
                quantity: sql`${inventory.quantity} + ${it.quantity}`,
                updatedAt: new Date(),
              })
              .where(eq(inventory.variantId, it.variantId));
          }
        }
      }

      const [saved] = await tx
        .update(orders)
        .set({
          orderStatus: nextOrderStatus,
          paymentStatus: nextPaymentStatus,
          internalNote:
            parsed.data.internalNote !== undefined
              ? parsed.data.internalNote
              : existing.internalNote,
          collectedAt,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();

      if (nextOrderStatus !== existing.orderStatus) {
        await tx.insert(orderStatusHistory).values({
          orderId: id,
          previousStatus: existing.orderStatus,
          newStatus: nextOrderStatus,
          note:
            parsed.data.statusNote ||
            `স্ট্যাটাস ${existing.orderStatus} থেকে ${nextOrderStatus} করা হয়েছে`,
          changedByAdminId: req.admin!.adminUserId,
        });
      }

      return saved;
    });

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_ORDER',
      entityType: 'orders',
      entityId: id,
      details: parsed.data,
      ipAddress: req.ip,
    });

    res.json(updated);
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Order not found' });
    }
    console.error('Update order error:', err);
    res.status(500).json({ error: 'অর্ডার আপডেট করতে সমস্যা হয়েছে' });
  }
});

// --- Site Settings & Trust Features ---
adminRouter.get('/settings', async (_req: AdminRequest, res: Response) => {
  try {
    const [settingsRows, featuresRows] = await Promise.all([
      db.select().from(siteSettings),
      db
        .select()
        .from(homepageFeatures)
        .orderBy(asc(homepageFeatures.sortOrder), asc(homepageFeatures.id)),
    ]);

    const settings: Record<string, any> = {};
    for (const r of settingsRows) {
      settings[r.key] = r.value;
    }

    res.json({ settings, features: featuresRows });
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

adminRouter.put('/settings/:key', async (req: AdminRequest, res: Response) => {
  try {
    const key = String(req.params.key);
    const allowedKeys = new Set([
      'branding',
      'delivery',
      'checkout',
      'content',
    ]);
    if (!allowedKeys.has(key)) {
      return res.status(400).json({ error: 'Invalid settings key' });
    }
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid settings payload' });
    }

    await db
      .insert(siteSettings)
      .values({ key, value: req.body, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: req.body, updatedAt: new Date() },
      });

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_SITE_SETTINGS',
      entityType: 'site_settings',
      entityId: key,
      ipAddress: req.ip,
    });

    res.json({ key, value: req.body });
  } catch (err) {
    console.error('Update setting error:', err);
    res.status(500).json({ error: 'সেটিংস সেভ করতে সমস্যা হয়েছে' });
  }
});

adminRouter.put('/features', async (req: AdminRequest, res: Response) => {
  try {
    const schema = z.array(
      z.object({
        id: z.number().int().optional(),
        title: z.string().trim().min(1).max(120),
        subtitle: z.string().trim().max(200).optional().default(''),
        iconName: z.string().trim().min(1).max(40),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
    );
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid features payload' });
    }

    await db.transaction(async (tx) => {
      await tx.delete(homepageFeatures);
      if (parsed.data.length > 0) {
        await tx.insert(homepageFeatures).values(
          parsed.data.map((f, idx) => ({
            title: f.title,
            subtitle: f.subtitle || '',
            iconName: f.iconName,
            sortOrder: f.sortOrder || idx + 1,
            isActive: f.isActive,
          }))
        );
      }
    });

    await logAdminAction({
      adminUserId: req.admin!.adminUserId,
      action: 'UPDATE_TRUST_FEATURES',
      entityType: 'homepage_features',
      ipAddress: req.ip,
    });

    const updated = await db
      .select()
      .from(homepageFeatures)
      .orderBy(asc(homepageFeatures.sortOrder));
    res.json(updated);
  } catch (err) {
    console.error('Update features error:', err);
    res.status(500).json({ error: 'Failed to update features' });
  }
});
