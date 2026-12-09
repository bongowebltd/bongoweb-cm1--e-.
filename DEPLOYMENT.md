# MenStyle Deployment & Operations Guide

## 1. Architecture Overview
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router, TanStack Query, React Hook Form, Zod.
- **Backend**: Express (`server.ts`), Drizzle ORM (`src/db/schema.ts`), PostgreSQL (Cloud SQL), Argon2id password hashing, HttpOnly cookie sessions with CSRF verification, Sharp image validation & optimization, Firebase Auth for optional customer accounts.
- **Media Storage**: Uploaded assets saved under `uploads/{logos,hero,categories,products}` with MIME/header verification via `sharp` and 5 MB upload ceiling.

## 2. Environment Variables
Configure the following in production:
- `NODE_ENV=production`
- `PORT=3000`
- `PUBLIC_APP_URL` (e.g. `https://your-domain.com`) — used for `sitemap.xml` and `robots.txt` without hardcoding a domain.
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD` — runtime PostgreSQL pool credentials.
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Drizzle Kit schema migration credentials.
- `COOKIE_SECRET` — strong random 64-char hex secret for signing visitor cookies.
- `ADMIN_DEV_SEED=false` — **must remain unset or `false` in production** so default `admin`/`admin` development credentials are disabled.

## 3. Build & Run Commands
1. Push schema to PostgreSQL: `npx drizzle-kit push --config=src/db/drizzle.config.ts`
2. Build production client bundle: `npm run build`
3. Start production server: `npm run start`

## 4. First-Run Production Admin Setup
When `ADMIN_DEV_SEED` is disabled in production and no admin user exists yet:
1. Navigate to `/bw-admin/login`.
2. Complete the one-time **Initial Admin Setup** form with a unique username and strong password (minimum 8 characters).
3. Once created, the bootstrap route locks permanently.
