import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { and, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { categories, products } from './src/db/schema.ts';
import { adminRouter } from './src/server/routes/admin.ts';
import { publicRouter } from './src/server/routes/public.ts';
import { ensureSeeded } from './src/server/seed.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (preserve iframe embed compatibility in AI Studio while hardening uploads & MIME sniffing)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Static uploaded media with strict MIME safety
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // API Routes
  app.use('/api', publicRouter);
  app.use('/api/admin', adminRouter);

  // Dynamic SEO: robots.txt & sitemap.xml (no hardcoded domain)
  const resolveOrigin = (req: Request) => {
    if (process.env.PUBLIC_APP_URL) {
      return process.env.PUBLIC_APP_URL.replace(/\/+$/, '');
    }
    const proto =
      (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host');
    return `${proto}://${host}`;
  };

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolveOrigin(req);
    res.type('text/plain');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /bw-admin',
        'Disallow: /api/',
        `Sitemap: ${origin}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const origin = resolveOrigin(req);
      const [catRows, prodRows] = await Promise.all([
        db
          .select({ slug: categories.slug, updatedAt: categories.updatedAt })
          .from(categories)
          .where(
            and(eq(categories.isActive, true), eq(categories.isArchived, false))
          ),
        db
          .select({ slug: products.slug, updatedAt: products.updatedAt })
          .from(products)
          .where(
            and(eq(products.isActive, true), eq(products.isArchived, false))
          ),
      ]);

      const staticUrls = [
        '/',
        '/products',
        '/categories',
        '/offers',
        '/track-order',
        '/about',
        '/contact',
      ];

      const entries = [
        ...staticUrls.map((p) => ({
          loc: `${origin}${p}`,
          lastmod: new Date().toISOString(),
        })),
        ...catRows.map((c) => ({
          loc: `${origin}/category/${c.slug}`,
          lastmod: c.updatedAt.toISOString(),
        })),
        ...prodRows.map((p) => ({
          loc: `${origin}/products/${p.slug}`,
          lastmod: p.updatedAt.toISOString(),
        })),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `  <url><loc>${e.loc}</loc><lastmod>${e.lastmod}</lastmod></url>`
  )
  .join('\n')}
</urlset>`;

      res.type('application/xml').send(xml);
    } catch (err) {
      console.error('Sitemap error:', err);
      res.status(500).send('Error generating sitemap');
    }
  });

  // Frontend Vite middleware (dev) or dist static serving (prod) + SPA fallback
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(413)
        .json({ error: 'ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইটের মধ্যে হতে হবে' });
    }
    res.status(500).json({ error: 'সার্ভারে অপ্রত্যাশিত ত্রুটি হয়েছে' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MenStyle server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
