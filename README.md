# ⚡ ShopFast — Multi-tenant E-commerce SaaS

A speed-optimized platform that lets any business spin up their own fast online store
in minutes — inspired by sites like `hotel.nokkoo.in`.

Each business gets:
- an isolated **storefront** (PWA) with a choice of **5 layout templates**
- a full **admin panel** (PWA) to manage everything
- its own **custom domain** (`hotel.nokkoo.in`) or a platform subdomain (`store.myshop.com`)

## Architecture

```
shopfast-saas/
├── backend/        Fastify + Prisma API (multi-tenant, cache-optimized, JWT auth)
│   ├── prisma/     schema + seed
│   └── src/        server, tenant resolver, auth, cache, routes
├── storefront/     Vite + React + Tailwind + PWA (customer-facing, 5 templates)
├── admin/          Vite + React + Tailwind + PWA (store owner dashboard)
└── platform/       Vite + React + Tailwind + PWA (super-admin: manage ALL stores)
```

## Apps & ports
| App | Port | Who | Purpose |
|-----|------|-----|---------|
| API | 4000 | — | Fastify backend |
| Storefront | 5173 | customers | The shop |
| Admin | 5174 | store owner | Manage one store |
| Platform | 5175 | you (SaaS owner) | Manage all stores, onboard/disable/delete |

## Image uploads
- Admin panel has real image upload for **products, banners, and store logo** (`POST /api/admin/upload`, auth + tenant scoped).
- Files are stored on disk under `backend/uploads/<storeId>/` and served at `/uploads/*`.
- **Production:** swap the disk write in `src/routes/upload.js` for S3/GCS — it's the single seam.

## Platform super-admin
- Log in at `http://localhost:5175` with `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` (default `owner@shopfast.com` / `super123`).
- See aggregate stats (stores, products, orders, GMV), onboard new stores, reset a store's password, enable/disable, and delete stores.

## Layout templates
A store picks one in **Admin → Settings → Storefront layout**:

| Template | For |
|----------|-----|
| `hotel` | Restaurants / food |
| `grocery` | Grocery / kirana |
| `fish` | Fish / seafood |
| `textiles` | Fashion / fabrics (portrait cards) |
| `general` | Anything else |

The template changes copy, icons, hero and product-grid density.

## Custom domains
- Platform subdomain works out of the box: `yourstore.myshop.com`.
- To use a custom domain, set it in **Admin → Settings → Custom domain** and point DNS to the platform.
- Tenant resolution order: `?store=` / `x-store-slug` header → platform subdomain → custom domain (Host header).
- Configure which domains are "ours" via `PLATFORM_DOMAINS` in `backend/.env`.

### Why it's fast
| Layer | Technique |
|-------|-----------|
| Storefront & Admin | Vite hashed bundles, route-based code-splitting, lazy images, **PWA service-worker precache** |
| API | **Fastify** (low overhead), gzip/brotli compression, in-memory response cache, rate-limiting, Helmet |
| Delivery | Cache-Control headers tuned for CDN (Cloudflare-ready) |
| DB | Prisma with indexed columns |

## Quick start

```bash
npm install                 # install all workspaces
npm run seed                # create SQLite db + 5 demo stores (one per template)
npm run dev                 # API :4000 · storefront :5173 · admin :5174 · platform :5175
```

### Demo logins (admin panel at http://localhost:5174)
| Store | Template | Storefront | Admin login |
|-------|----------|------------|-------------|
| Biryani Hub | hotel | `:5173/?store=biryanihub` | admin@store.com / admin123 |
| FreshMart | grocery | `:5173/?store=freshmart` | admin@freshmart.com / admin123 |
| SeaFresh | fish | `:5173/?store=seafresh` | admin@seafresh.com / admin123 |
| Vastra | textiles | `:5173/?store=vastra` | admin@vastra.com / admin123 |
| General Store | general | `:5173/?store=generalstore` | admin@generalstore.com / admin123 |

## Admin panel features
Dashboard (stats + recent orders) · Products (CRUD) · Categories · Orders (status updates) ·
Customers · Inventory (stock + low-stock alerts) · Banners · Settings (branding, template, custom domain).

## Deployment
See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for a full VPS setup (Caddy auto-HTTPS incl.
on-demand certs for customer custom domains, PM2, DNS, and custom-domain onboarding).

## Production notes
- Switch Prisma `provider` from `sqlite` to `postgresql` (one line) + set `DATABASE_URL`.
- Set a strong `JWT_SECRET` and real `PLATFORM_DOMAINS`.
- Put Cloudflare in front for edge caching + HTTP/3.
- Swap the in-memory cache for Redis (`src/cache.js` is the single seam).
