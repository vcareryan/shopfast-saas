# 🚀 Deploying ShopFast on a VPS

This guide sets up the whole platform on a single Ubuntu VPS with:

- **Node.js** backend managed by **PM2**
- **Caddy** as reverse proxy with **automatic HTTPS** (incl. on-demand certs for customer custom domains)
- 3 static SPA builds (storefront / admin / platform)

Replace `yourdomain.com` everywhere with your real domain.

---

## 0. What you need
- A VPS (Ubuntu 22.04/24.04) with a public IP, ports **80** and **443** open.
- A domain (`yourdomain.com`) whose DNS you control.

## 1. DNS records
Point these at your VPS IP (`A` records):

| Record | Type | Value |
|--------|------|-------|
| `yourdomain.com` | A | `<VPS_IP>` |
| `*.yourdomain.com` | A | `<VPS_IP>` | (wildcard → all store subdomains + admin + platform) |

For a **customer custom domain** (e.g. `hotel.nokkoo.in`), the customer adds an `A` record
pointing to your VPS IP (or a `CNAME` to `yourdomain.com`). Caddy issues its SSL cert automatically.

## 2. Install dependencies
```bash
# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git

# PM2 (process manager)
sudo npm install -g pm2

# Caddy (reverse proxy + auto HTTPS)
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

## 3. Get the code & build
```bash
sudo mkdir -p /var/www && sudo chown -R $USER /var/www
cd /var/www
git clone https://github.com/vcareryan/shopfast-saas.git shopfast
cd shopfast

npm install
npm run build          # builds storefront, admin, platform -> dist/ folders
```

## 4. Configure the backend
```bash
cp backend/.env.example backend/.env
nano backend/.env
```
Set at least:
- `JWT_SECRET` → `openssl rand -hex 32`
- `PLATFORM_DOMAINS="yourdomain.com"`
- `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD`
- `DATABASE_URL` (SQLite default is fine to start)

Create the database schema (and optionally demo data):
```bash
cd backend
npx prisma db push          # creates the tables
node prisma/seed.js         # OPTIONAL: demo stores. Skip for a clean start.
cd ..
```

## 5. Start the backend with PM2
```bash
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup            # run the command it prints, to survive reboots
pm2 logs shopfast-api  # check it's healthy
```
Test: `curl http://localhost:4000/api/health` → `{"status":"ok",...}`

## 6. Configure Caddy
```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo sed -i 's/yourdomain.com/YOURREALDOMAIN.com/g' /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy
```
Caddy now:
- serves storefront on `yourdomain.com` + any `*.yourdomain.com`
- serves admin on `admin.yourdomain.com`, platform on `platform.yourdomain.com`
- proxies `/api` and `/uploads` to the backend
- gets HTTPS certs automatically (custom domains gated by `/api/domain-check`)

## 7. First run
1. Open `https://platform.yourdomain.com` → log in with your `PLATFORM_ADMIN_*` creds.
2. Create a store (slug e.g. `biryani`). It's instantly live at `https://biryani.yourdomain.com`.
3. The store owner logs in at `https://admin.yourdomain.com` (store slug + their credentials)
   to add products, upload images, set their WhatsApp number, pick a layout template.

## 8. Custom domain for a store (hotel.nokkoo.in style)
1. Store owner sets the domain in **Admin → Settings → Custom domain** (e.g. `hotel.nokkoo.in`).
2. They point that domain's DNS (`A` record) to your VPS IP.
3. Done — Caddy auto-issues the SSL cert on the first visit (allowed because the backend
   now recognises the domain via `/api/domain-check`).

---

## Updating after new commits
```bash
cd /var/www/shopfast
git pull
npm install
npm run build
cd backend && npx prisma db push && cd ..
pm2 restart shopfast-api
sudo systemctl reload caddy   # only if you changed the Caddyfile
```

## Upgrading to PostgreSQL (recommended at scale)
1. Install PostgreSQL, create a database + user.
2. In `backend/prisma/schema.prisma` change `provider = "sqlite"` → `provider = "postgresql"`.
3. Set `DATABASE_URL` to your Postgres connection string in `backend/.env`.
4. `cd backend && npx prisma db push`, then `pm2 restart shopfast-api`.

## Backups
- **SQLite:** back up `backend/prod.db` (e.g. nightly cron copy).
- **Uploads:** back up `backend/uploads/`.
- **PostgreSQL:** `pg_dump` on a schedule.

## Troubleshooting
| Symptom | Check |
|---------|-------|
| Cert not issued for custom domain | `curl "http://localhost:4000/api/domain-check?domain=hotel.nokkoo.in"` should return `ok`; confirm the store's `customDomain` is set and DNS points to the VPS |
| 502 on the site | Is the backend up? `pm2 logs shopfast-api`, `curl localhost:4000/api/health` |
| Subdomain shows "store not found" | `PLATFORM_DOMAINS` must equal your real domain; restart the API after editing `.env` |
| Images 404 | `/uploads` proxied by Caddy? Is `UPLOAD_DIR` writable by the backend user? |
