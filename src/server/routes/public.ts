import crypto from 'crypto';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  sql,
} from 'drizzle-orm';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  cartItems,
  carts,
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
  users,
  wishlists,
} from '../../db/schema.ts';
import {
  attachOptionalCustomer,
  checkRateLimit,
  type CustomerRequest,
  getOrCreateVisitorToken,
} from '../auth.ts';
import { ensureSeeded } from '../seed.ts';

export const publicRouter = Router();

// Ensure DB seed runs once lazily
publicRouter.use(async (_req, _res, next) => {
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    next(err);
  }
});

// Helper: load all site_settings as a clean map
async function getSettingsMap(): Promise<Record<string, any>> {
  const rows = await db.select().from(siteSettings);
  const map: Record<string, any> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

// Helper: hydrate products with primary image, gallery, category, variants+inventory
export async function hydrateProducts(productRows: (typeof products.$inferSelect)[]) {
  if (productRows.length === 0) return [];
  const productIds = productRows.map((p) => p.id);
  const categoryIds = [...new Set(productRows.map((p) => p.categoryId))];

  const [catRows, imgRows, varRows] = await Promise.all([
    db.select().from(categories).where(inArray(categories.id, categoryIds)),
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        size: productVariants.size,
        colorName: productVariants.colorName,
        colorHex: productVariants.colorHex,
        sku: productVariants.sku,
        priceOverrideBdt: productVariants.priceOverrideBdt,
        isActive: productVariants.isActive,
        stockQuantity: inventory.quantity,
        reservedQuantity: inventory.reservedQuantity,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(productVariants)
      .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.id)),
  ]);

  const catMap = new Map(catRows.map((c) => [c.id, c]));
  const imgMap = new Map<number, (typeof imgRows)>();
  for (const img of imgRows) {
    const arr = imgMap.get(img.productId) || [];
    arr.push(img);
    imgMap.set(img.productId, arr);
  }

  const varMap = new Map<number, typeof varRows>();
  for (const v of varRows) {
    const arr = varMap.get(v.productId) || [];
    arr.push(v);
    varMap.set(v.productId, arr);
  }

  return productRows.map((p) => {
    const images = imgMap.get(p.id) || [];
    const primaryImage =
      images.find((i) => i.isPrimary)?.imageUrl ||
      images[0]?.imageUrl ||
      '';
    const variants = (varMap.get(p.id) || []).map((v) => ({
      ...v,
      availableStock: Math.max(
        0,
        (v.stockQuantity ?? 0) - (v.reservedQuantity ?? 0)
      ),
    }));
    const totalStock = variants
      .filter((v) => v.isActive)
      .reduce((acc, v) => acc + v.availableStock, 0);

    return {
      ...p,
      category: catMap.get(p.categoryId) || null,
      primaryImage,
      images,
      variants,
      totalStock,
    };
  });
}

// Helper: compute delivery charge from backend settings
function calculateDeliveryCharge(
  subtotalBdt: number,
  district: string,
  deliverySettings: any
): number {
  const threshold = Number(deliverySettings?.freeDeliveryThresholdBdt ?? 0);
  if (threshold > 0 && subtotalBdt >= threshold) {
    return 0;
  }
  const normalized = district.trim().toLowerCase();
  const isDhaka =
    normalized === 'dhaka' ||
    normalized === 'ঢাকা' ||
    normalized.includes('dhaka') ||
    normalized.includes('ঢাকা');
  return isDhaka
    ? Number(deliverySettings?.dhakaChargeBdt ?? 70)
    : Number(deliverySettings?.outsideDhakaChargeBdt ?? 130);
}

// 1. Storefront Bootstrap
publicRouter.get('/storefront', async (_req: Request, res: Response) => {
  try {
    const [settings, slides, features, catRows, prodRows] = await Promise.all([
      getSettingsMap(),
      db
        .select()
        .from(heroSlides)
        .where(eq(heroSlides.isActive, true))
        .orderBy(asc(heroSlides.sortOrder), asc(heroSlides.id)),
      db
        .select()
        .from(homepageFeatures)
        .where(eq(homepageFeatures.isActive, true))
        .orderBy(asc(homepageFeatures.sortOrder), asc(homepageFeatures.id)),
      db
        .select()
        .from(categories)
        .where(
          and(eq(categories.isActive, true), eq(categories.isArchived, false))
        )
        .orderBy(asc(categories.sortOrder), asc(categories.id)),
      db
        .select()
        .from(products)
        .where(and(eq(products.isActive, true), eq(products.isArchived, false)))
        .orderBy(asc(products.sortOrder), desc(products.salesCount)),
    ]);

    const hydratedProducts = await hydrateProducts(prodRows);

    res.json({
      branding: settings.branding || {},
      delivery: settings.delivery || {},
      checkout: settings.checkout || {},
      content: settings.content || {},
      heroSlides: slides,
      trustFeatures: features,
      categories: catRows,
      products: hydratedProducts,
    });
  } catch (err) {
    console.error('Storefront load error:', err);
    res.status(500).json({ error: 'Failed to load storefront data' });
  }
});

// 2. Categories List
publicRouter.get('/categories', async (_req: Request, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(categories)
      .where(
        and(eq(categories.isActive, true), eq(categories.isArchived, false))
      )
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    res.json(rows);
  } catch (err) {
    console.error('Categories error:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// 3. Products Catalog Search & Filter
publicRouter.get('/products', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const categorySlug = String(req.query.category || '').trim().toLowerCase();
    const size = String(req.query.size || '').trim();
    const color = String(req.query.color || '').trim().toLowerCase();
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const inStockOnly = req.query.inStock === 'true';
    const discountOnly = req.query.discount === 'true';
    const sort = String(req.query.sort || 'popular');

    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.isActive, true), eq(products.isArchived, false)));

    let hydrated = await hydrateProducts(rows);

    if (categorySlug && categorySlug !== 'all') {
      if (categorySlug === 'offers') {
        hydrated = hydrated.filter(
          (p) => p.isOffer || p.discountPercent > 0
        );
      } else {
        hydrated = hydrated.filter(
          (p) => p.category?.slug.toLowerCase() === categorySlug
        );
      }
    }

    if (q) {
      hydrated = hydrated.filter(
        (p) =>
          p.nameBn.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.descriptionBn.toLowerCase().includes(q) ||
          p.descriptionEn.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category?.nameBn || '').toLowerCase().includes(q) ||
          (p.category?.nameEn || '').toLowerCase().includes(q)
      );
    }

    if (size) {
      hydrated = hydrated.filter((p) =>
        p.variants.some((v) => v.isActive && v.size === size && v.availableStock > 0)
      );
    }

    if (color) {
      hydrated = hydrated.filter((p) =>
        p.variants.some(
          (v) =>
            v.isActive &&
            v.colorName.toLowerCase().includes(color) &&
            v.availableStock > 0
        )
      );
    }

    if (minPrice !== null && Number.isFinite(minPrice)) {
      hydrated = hydrated.filter((p) => p.priceBdt >= minPrice);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      hydrated = hydrated.filter((p) => p.priceBdt <= maxPrice);
    }
    if (inStockOnly) {
      hydrated = hydrated.filter((p) => p.totalStock > 0);
    }
    if (discountOnly) {
      hydrated = hydrated.filter((p) => p.discountPercent > 0);
    }

    if (sort === 'price_asc') {
      hydrated.sort((a, b) => a.priceBdt - b.priceBdt);
    } else if (sort === 'price_desc') {
      hydrated.sort((a, b) => b.priceBdt - a.priceBdt);
    } else if (sort === 'newest') {
      hydrated.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      hydrated.sort((a, b) => b.salesCount - a.salesCount || a.sortOrder - b.sortOrder);
    }

    res.json(hydrated);
  } catch (err) {
    console.error('Products filter error:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

// 4. Single Product Detail + Related Products
publicRouter.get('/products/:slug', async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug);
    const found = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.slug, slug),
          eq(products.isActive, true),
          eq(products.isArchived, false)
        )
      )
      .limit(1);

    if (!found.length) {
      return res.status(404).json({ error: 'পণ্যটি পাওয়া যায়নি' });
    }

    const [hydratedProduct] = await hydrateProducts(found);
    const relatedRows = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.categoryId, found[0].categoryId),
          eq(products.isActive, true),
          eq(products.isArchived, false),
          sql`${products.id} != ${found[0].id}`
        )
      )
      .orderBy(desc(products.salesCount))
      .limit(4);

    const related = await hydrateProducts(relatedRows);

    res.json({
      product: hydratedProduct,
      related,
    });
  } catch (err) {
    console.error('Product detail error:', err);
    res.status(500).json({ error: 'Failed to load product' });
  }
});

// 5. Persistent Cart Endpoints
async function getOrCreateCart(
  visitorToken: string,
  customerId?: number
): Promise<typeof carts.$inferSelect> {
  const existing = await db
    .select()
    .from(carts)
    .where(eq(carts.visitorToken, visitorToken))
    .limit(1);
  if (existing[0]) {
    if (customerId && !existing[0].userId) {
      await db
        .update(carts)
        .set({ userId: customerId, updatedAt: new Date() })
        .where(eq(carts.id, existing[0].id));
    }
    return existing[0];
  }
  const [created] = await db
    .insert(carts)
    .values({ visitorToken, userId: customerId || null })
    .returning();
  return created;
}

async function buildCartResponse(cartId: number, district?: string) {
  const items = await db
    .select({
      cartItemId: cartItems.id,
      quantity: cartItems.quantity,
      productId: products.id,
      productNameBn: products.nameBn,
      productNameEn: products.nameEn,
      productSlug: products.slug,
      basePriceBdt: products.priceBdt,
      originalPriceBdt: products.originalPriceBdt,
      variantId: productVariants.id,
      size: productVariants.size,
      colorName: productVariants.colorName,
      colorHex: productVariants.colorHex,
      sku: productVariants.sku,
      priceOverrideBdt: productVariants.priceOverrideBdt,
      stockQuantity: inventory.quantity,
      reservedQuantity: inventory.reservedQuantity,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(
      and(
        eq(cartItems.cartId, cartId),
        eq(products.isActive, true),
        eq(products.isArchived, false)
      )
    )
    .orderBy(asc(cartItems.createdAt));

  const productIds = [...new Set(items.map((i) => i.productId))];
  const imgRows =
    productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, productIds))
          .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder))
      : [];
  const primaryImgMap = new Map<number, string>();
  for (const img of imgRows) {
    if (!primaryImgMap.has(img.productId)) {
      primaryImgMap.set(img.productId, img.imageUrl);
    }
  }

  const hydratedItems = items.map((item) => {
    const unitPriceBdt = item.priceOverrideBdt ?? item.basePriceBdt;
    const availableStock = Math.max(
      0,
      (item.stockQuantity ?? 0) - (item.reservedQuantity ?? 0)
    );
    const subtotalBdt = unitPriceBdt * item.quantity;
    return {
      id: item.cartItemId,
      productId: item.productId,
      variantId: item.variantId,
      productNameBn: item.productNameBn,
      productNameEn: item.productNameEn,
      productSlug: item.productSlug,
      imageUrl: primaryImgMap.get(item.productId) || '',
      size: item.size,
      colorName: item.colorName,
      colorHex: item.colorHex,
      sku: item.sku,
      unitPriceBdt,
      originalPriceBdt: item.originalPriceBdt,
      quantity: item.quantity,
      availableStock,
      subtotalBdt,
    };
  });

  const subtotalBdt = hydratedItems.reduce((sum, i) => sum + i.subtotalBdt, 0);
  const totalQuantity = hydratedItems.reduce((sum, i) => sum + i.quantity, 0);
  const settings = await getSettingsMap();
  const deliverySettings = settings.delivery || {};
  const estimatedDeliveryBdt =
    hydratedItems.length > 0
      ? calculateDeliveryCharge(
          subtotalBdt,
          district || 'ঢাকা',
          deliverySettings
        )
      : 0;

  return {
    items: hydratedItems,
    totalQuantity,
    subtotalBdt,
    estimatedDeliveryBdt,
    grandTotalBdt: subtotalBdt + estimatedDeliveryBdt,
    deliverySettings,
  };
}

publicRouter.get(
  '/cart',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const visitorToken = getOrCreateVisitorToken(req, res);
      const cart = await getOrCreateCart(visitorToken, req.customer?.id);
      const district = req.query.district ? String(req.query.district) : undefined;
      res.json(await buildCartResponse(cart.id, district));
    } catch (err) {
      console.error('Get cart error:', err);
      res.status(500).json({ error: 'Failed to load cart' });
    }
  }
);

const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});

publicRouter.post(
  '/cart/items',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const parsed = addCartItemSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'সঠিক তথ্য দিন' });
      }
      const { productId, quantity } = parsed.data;

      // Pick specified variant or first active in-stock variant
      const variants = await db
        .select({
          id: productVariants.id,
          isActive: productVariants.isActive,
          stockQuantity: inventory.quantity,
          reservedQuantity: inventory.reservedQuantity,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(eq(productVariants.productId, productId))
        .orderBy(asc(productVariants.id));

      const chosen = parsed.data.variantId
        ? variants.find((v) => v.id === parsed.data.variantId && v.isActive)
        : variants.find(
            (v) =>
              v.isActive &&
              (v.stockQuantity ?? 0) - (v.reservedQuantity ?? 0) > 0
          ) || variants.find((v) => v.isActive);

      if (!chosen) {
        return res.status(404).json({ error: 'ভ্যারিয়েন্ট পাওয়া যায়নি' });
      }

      const available = Math.max(
        0,
        (chosen.stockQuantity ?? 0) - (chosen.reservedQuantity ?? 0)
      );
      if (available <= 0) {
        return res.status(409).json({ error: 'দুঃখিত, এই সাইজটি স্টকে নেই' });
      }

      const visitorToken = getOrCreateVisitorToken(req, res);
      const cart = await getOrCreateCart(visitorToken, req.customer?.id);

      const existing = await db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.cartId, cart.id),
            eq(cartItems.variantId, chosen.id)
          )
        )
        .limit(1);

      const nextQty = (existing[0]?.quantity || 0) + quantity;
      if (nextQty > available) {
        return res.status(409).json({
          error: `স্টকে সর্বোচ্চ ${available} টি পণ্য অবশিষ্ট আছে`,
        });
      }

      if (existing[0]) {
        await db
          .update(cartItems)
          .set({ quantity: nextQty, updatedAt: new Date() })
          .where(eq(cartItems.id, existing[0].id));
      } else {
        await db.insert(cartItems).values({
          cartId: cart.id,
          productId,
          variantId: chosen.id,
          quantity: nextQty,
        });
      }

      res.json(await buildCartResponse(cart.id));
    } catch (err) {
      console.error('Add cart item error:', err);
      res.status(500).json({ error: 'কার্টে যোগ করতে সমস্যা হয়েছে' });
    }
  }
);

publicRouter.patch(
  '/cart/items/:id',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const qty = Number(req.body?.quantity);
      if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 0 || qty > 20) {
        return res.status(400).json({ error: 'অকার্যকর পরিমাণ' });
      }

      const visitorToken = getOrCreateVisitorToken(req, res);
      const cart = await getOrCreateCart(visitorToken, req.customer?.id);

      const itemRows = await db
        .select()
        .from(cartItems)
        .where(and(eq(cartItems.id, id), eq(cartItems.cartId, cart.id)))
        .limit(1);

      if (!itemRows.length) {
        return res.status(404).json({ error: 'কার্ট আইটেম পাওয়া যায়নি' });
      }

      if (qty === 0) {
        await db.delete(cartItems).where(eq(cartItems.id, id));
      } else {
        const [inv] = await db
          .select()
          .from(inventory)
          .where(eq(inventory.variantId, itemRows[0].variantId))
          .limit(1);
        const available = Math.max(
          0,
          (inv?.quantity ?? 0) - (inv?.reservedQuantity ?? 0)
        );
        if (qty > available) {
          return res.status(409).json({
            error: `স্টকে সর্বোচ্চ ${available} টি পণ্য অবশিষ্ট আছে`,
          });
        }
        await db
          .update(cartItems)
          .set({ quantity: qty, updatedAt: new Date() })
          .where(eq(cartItems.id, id));
      }

      res.json(await buildCartResponse(cart.id));
    } catch (err) {
      console.error('Update cart item error:', err);
      res.status(500).json({ error: 'Failed to update cart' });
    }
  }
);

publicRouter.delete(
  '/cart/items/:id',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const visitorToken = getOrCreateVisitorToken(req, res);
      const cart = await getOrCreateCart(visitorToken, req.customer?.id);
      await db
        .delete(cartItems)
        .where(and(eq(cartItems.id, id), eq(cartItems.cartId, cart.id)));
      res.json(await buildCartResponse(cart.id));
    } catch (err) {
      console.error('Delete cart item error:', err);
      res.status(500).json({ error: 'Failed to remove item' });
    }
  }
);

// 6. Persistent Wishlist Endpoints
publicRouter.get(
  '/wishlist',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const visitorToken = getOrCreateVisitorToken(req, res);
      const rows = await db
        .select({ productId: wishlists.productId })
        .from(wishlists)
        .where(eq(wishlists.visitorToken, visitorToken))
        .orderBy(desc(wishlists.createdAt));

      const ids = rows.map((r) => r.productId);
      if (ids.length === 0) {
        return res.json({ productIds: [], products: [] });
      }

      const prodRows = await db
        .select()
        .from(products)
        .where(
          and(
            inArray(products.id, ids),
            eq(products.isActive, true),
            eq(products.isArchived, false)
          )
        );
      const hydrated = await hydrateProducts(prodRows);
      res.json({
        productIds: hydrated.map((p) => p.id),
        products: hydrated,
      });
    } catch (err) {
      console.error('Wishlist error:', err);
      res.status(500).json({ error: 'Failed to load wishlist' });
    }
  }
);

publicRouter.post(
  '/wishlist/toggle',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const productId = Number(req.body?.productId);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: 'Invalid product' });
      }
      const visitorToken = getOrCreateVisitorToken(req, res);

      const existing = await db
        .select()
        .from(wishlists)
        .where(
          and(
            eq(wishlists.visitorToken, visitorToken),
            eq(wishlists.productId, productId)
          )
        )
        .limit(1);

      let wishlisted = false;
      if (existing[0]) {
        await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
      } else {
        await db.insert(wishlists).values({
          visitorToken,
          userId: req.customer?.id || null,
          productId,
        });
        wishlisted = true;
      }

      const all = await db
        .select({ productId: wishlists.productId })
        .from(wishlists)
        .where(eq(wishlists.visitorToken, visitorToken));

      res.json({
        wishlisted,
        productIds: all.map((r) => r.productId),
      });
    } catch (err) {
      console.error('Wishlist toggle error:', err);
      res.status(500).json({ error: 'Failed to update wishlist' });
    }
  }
);

// 7. Cash on Delivery Transactional Checkout
const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'পূর্ণ নাম লিখুন').max(120),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)'),
  district: z.string().trim().min(2, 'জেলা নির্বাচন করুন').max(80),
  thana: z.string().trim().min(2, 'থানা / উপজেলা লিখুন').max(80),
  fullAddress: z.string().trim().min(6, 'সম্পূর্ণ ঠিকানা লিখুন').max(400),
  orderNote: z.string().trim().max(400).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(100),
});

function generateOrderReference(): string {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MS-${y}${m}${day}-${rand}`;
}

publicRouter.post(
  '/orders',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    try {
      const rl = checkRateLimit(`order:${req.ip}`, 15, 10 * 60 * 1000);
      if (!rl.allowed) {
        return res.status(429).json({
          error: `অনেকগুলো অনুরোধ পাঠানো হয়েছে। ${rl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
        });
      }

      const parsed = checkoutSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'তথ্য যাচাইয়ে ত্রুটি',
          issues: parsed.error.issues,
        });
      }

      const data = parsed.data;
      const visitorToken = getOrCreateVisitorToken(req, res);

      // Idempotency check (prevent duplicate submissions)
      const existingOrder = await db
        .select()
        .from(orders)
        .where(eq(orders.idempotencyKey, data.idempotencyKey))
        .limit(1);
      if (existingOrder[0]) {
        return res.status(200).json({
          orderReference: existingOrder[0].orderReference,
          grandTotalBdt: existingOrder[0].grandTotalBdt,
          duplicate: true,
        });
      }

      const cart = await getOrCreateCart(visitorToken, req.customer?.id);
      const settings = await getSettingsMap();
      const deliverySettings = settings.delivery || {};

      const createdOrder = await db.transaction(async (tx) => {
        const cItems = await tx
          .select({
            cartItemId: cartItems.id,
            quantity: cartItems.quantity,
            productId: products.id,
            productNameBn: products.nameBn,
            productSlug: products.slug,
            basePriceBdt: products.priceBdt,
            isActiveProduct: products.isActive,
            isArchivedProduct: products.isArchived,
            variantId: productVariants.id,
            size: productVariants.size,
            colorName: productVariants.colorName,
            colorHex: productVariants.colorHex,
            sku: productVariants.sku,
            priceOverrideBdt: productVariants.priceOverrideBdt,
            isActiveVariant: productVariants.isActive,
          })
          .from(cartItems)
          .innerJoin(products, eq(cartItems.productId, products.id))
          .innerJoin(
            productVariants,
            eq(cartItems.variantId, productVariants.id)
          )
          .where(eq(cartItems.cartId, cart.id));

        if (cItems.length === 0) {
          throw new Error('EMPTY_CART');
        }

        const pIds = [...new Set(cItems.map((i) => i.productId))];
        const imgs = await tx
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, pIds))
          .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder));
        const imgMap = new Map<number, string>();
        for (const im of imgs) {
          if (!imgMap.has(im.productId)) imgMap.set(im.productId, im.imageUrl);
        }

        let subtotalBdt = 0;
        const preparedItems: Array<{
          productId: number;
          variantId: number;
          productNameBn: string;
          productSlug: string;
          productImageUrl: string;
          sku: string;
          size: string;
          colorName: string;
          colorHex: string;
          unitPriceBdt: number;
          quantity: number;
          subtotalBdt: number;
        }> = [];

        for (const item of cItems) {
          if (
            !item.isActiveProduct ||
            item.isArchivedProduct ||
            !item.isActiveVariant
          ) {
            throw new Error(`UNAVAILABLE:${item.productNameBn}`);
          }

          // Atomic stock decrement preventing overselling
          const decremented = await tx
            .update(inventory)
            .set({
              quantity: sql`${inventory.quantity} - ${item.quantity}`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(inventory.variantId, item.variantId),
                sql`${inventory.quantity} - ${inventory.reservedQuantity} >= ${item.quantity}`
              )
            )
            .returning();

          if (decremented.length === 0) {
            throw new Error(
              `OUT_OF_STOCK:${item.productNameBn} (${item.size})`
            );
          }

          const unitPriceBdt = item.priceOverrideBdt ?? item.basePriceBdt;
          const lineTotal = unitPriceBdt * item.quantity;
          subtotalBdt += lineTotal;

          preparedItems.push({
            productId: item.productId,
            variantId: item.variantId,
            productNameBn: item.productNameBn,
            productSlug: item.productSlug,
            productImageUrl: imgMap.get(item.productId) || '',
            sku: item.sku,
            size: item.size,
            colorName: item.colorName,
            colorHex: item.colorHex,
            unitPriceBdt,
            quantity: item.quantity,
            subtotalBdt: lineTotal,
          });
        }

        const deliveryChargeBdt = calculateDeliveryCharge(
          subtotalBdt,
          data.district,
          deliverySettings
        );
        const grandTotalBdt = subtotalBdt + deliveryChargeBdt;
        const orderReference = generateOrderReference();

        const [order] = await tx
          .insert(orders)
          .values({
            orderReference,
            idempotencyKey: data.idempotencyKey,
            userId: req.customer?.id || null,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            district: data.district,
            thana: data.thana,
            fullAddress: data.fullAddress,
            orderNote: data.orderNote || '',
            subtotalBdt,
            deliveryChargeBdt,
            discountBdt: 0,
            grandTotalBdt,
            paymentMethod: 'COD',
            paymentStatus: 'UNPAID',
            orderStatus: 'Pending',
          })
          .returning();

        await tx.insert(orderItems).values(
          preparedItems.map((it) => ({
            orderId: order.id,
            ...it,
          }))
        );

        await tx.insert(orderStatusHistory).values({
          orderId: order.id,
          previousStatus: null,
          newStatus: 'Pending',
          note: 'ক্যাশ অন ডেলিভারি অর্ডার তৈরি হয়েছে',
        });

        // Update product sales counts
        for (const it of preparedItems) {
          await tx
            .update(products)
            .set({
              salesCount: sql`${products.salesCount} + ${it.quantity}`,
            })
            .where(eq(products.id, it.productId));
        }

        // Clear cart after successful order
        await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));

        return order;
      });

      res.status(201).json({
        orderReference: createdOrder.orderReference,
        grandTotalBdt: createdOrder.grandTotalBdt,
        subtotalBdt: createdOrder.subtotalBdt,
        deliveryChargeBdt: createdOrder.deliveryChargeBdt,
        paymentMethod: createdOrder.paymentMethod,
        paymentStatus: createdOrder.paymentStatus,
        orderStatus: createdOrder.orderStatus,
      });
    } catch (err: any) {
      if (err?.message === 'EMPTY_CART') {
        return res.status(400).json({ error: 'আপনার কার্টে কোনো পণ্য নেই' });
      }
      if (err?.message?.startsWith('OUT_OF_STOCK:')) {
        return res.status(409).json({
          error: `দুঃখিত, স্টক শেষ: ${err.message.replace('OUT_OF_STOCK:', '')}`,
        });
      }
      if (err?.message?.startsWith('UNAVAILABLE:')) {
        return res.status(409).json({
          error: `পণ্যটি বর্তমানে পাওয়া যাচ্ছে না: ${err.message.replace('UNAVAILABLE:', '')}`,
        });
      }
      console.error('Checkout error:', err);
      res.status(500).json({ error: 'অর্ডার সম্পন্ন করতে সমস্যা হয়েছে' });
    }
  }
);

// 8. Order Confirmation Summary (non-sensitive summary by reference)
publicRouter.get(
  '/orders/confirmation/:reference',
  async (req: Request, res: Response) => {
    try {
      const reference = String(req.params.reference).trim().toUpperCase();
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderReference, reference))
        .limit(1);

      if (!order) {
        return res.status(404).json({ error: 'অর্ডার পাওয়া যায়নি' });
      }

      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      // Mask phone & full address for privacy on unauthenticated confirmation link
      const maskedPhone =
        order.customerPhone.length >= 6
          ? `${order.customerPhone.slice(0, 3)}****${order.customerPhone.slice(-4)}`
          : '****';

      res.json({
        orderReference: order.orderReference,
        customerFirstName: order.customerName.split(' ')[0],
        maskedPhone,
        district: order.district,
        thana: order.thana,
        subtotalBdt: order.subtotalBdt,
        deliveryChargeBdt: order.deliveryChargeBdt,
        grandTotalBdt: order.grandTotalBdt,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        items,
      });
    } catch (err) {
      console.error('Order confirmation error:', err);
      res.status(500).json({ error: 'Failed to load order summary' });
    }
  }
);

// 9. Order Tracking (requires Order Reference + Last 4 digits or full phone match)
const trackSchema = z.object({
  orderReference: z.string().trim().min(4),
  phoneVerification: z.string().trim().min(4),
});

publicRouter.post('/orders/track', async (req: Request, res: Response) => {
  try {
    const rl = checkRateLimit(`track:${req.ip}`, 20, 5 * 60 * 1000);
    if (!rl.allowed) {
      return res.status(429).json({
        error: 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন',
      });
    }

    const parsed = trackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'অর্ডার নম্বর এবং মোবাইল নম্বর (শেষ ৪ ডিজিট বা পূর্ণ নম্বর) দিন',
      });
    }

    const ref = parsed.data.orderReference.toUpperCase();
    const phoneInput = parsed.data.phoneVerification.replace(/\D/g, '');

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderReference, ref))
      .limit(1);

    if (!order) {
      return res.status(404).json({
        error: 'এই অর্ডার নম্বর এবং মোবাইল নম্বরের সাথে মিল পাওয়া যায়নি',
      });
    }

    const storedDigits = order.customerPhone.replace(/\D/g, '');
    const matchesFull = storedDigits === phoneInput;
    const matchesLast4 =
      phoneInput.length >= 4 && storedDigits.endsWith(phoneInput.slice(-4));

    if (!matchesFull && !matchesLast4) {
      return res.status(404).json({
        error: 'এই অর্ডার নম্বর এবং মোবাইল নম্বরের সাথে মিল পাওয়া যায়নি',
      });
    }

    const [items, history] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db
        .select({
          id: orderStatusHistory.id,
          previousStatus: orderStatusHistory.previousStatus,
          newStatus: orderStatusHistory.newStatus,
          note: orderStatusHistory.note,
          createdAt: orderStatusHistory.createdAt,
        })
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.id))
        .orderBy(asc(orderStatusHistory.createdAt)),
    ]);

    const maskedPhone = `${order.customerPhone.slice(0, 3)}****${order.customerPhone.slice(-4)}`;

    res.json({
      orderReference: order.orderReference,
      customerNameMasked: `${order.customerName.slice(0, 2)}***`,
      maskedPhone,
      district: order.district,
      thana: order.thana,
      subtotalBdt: order.subtotalBdt,
      deliveryChargeBdt: order.deliveryChargeBdt,
      grandTotalBdt: order.grandTotalBdt,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items,
      history,
    });
  } catch (err) {
    console.error('Order tracking error:', err);
    res.status(500).json({ error: 'অর্ডার ট্র্যাক করতে সমস্যা হয়েছে' });
  }
});

// 10. Customer Account Endpoints (Firebase Auth)
publicRouter.get(
  '/account/me',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    if (!req.customer) {
      return res.status(401).json({ error: 'সাইন ইন করা নেই' });
    }
    const [profile] = await db
      .select()
      .from(users)
      .where(eq(users.id, req.customer.id))
      .limit(1);
    const myOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, req.customer.id))
      .orderBy(desc(orders.createdAt));

    res.json({ profile, orders: myOrders });
  }
);

publicRouter.patch(
  '/account/me',
  attachOptionalCustomer,
  async (req: CustomerRequest, res: Response) => {
    if (!req.customer) {
      return res.status(401).json({ error: 'সাইন ইন করা নেই' });
    }
    const schema = z.object({
      displayName: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().max(20).optional(),
      defaultDistrict: z.string().trim().max(80).optional(),
      defaultThana: z.string().trim().max(80).optional(),
      defaultAddress: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'অকার্যকর তথ্য' });
    }

    const [updated] = await db
      .update(users)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.customer.id))
      .returning();

    res.json({ profile: updated });
  }
);
