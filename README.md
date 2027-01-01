# ZERO TWO SHOP — Jersey Storefront & Admin Console

Premium football & cricket jersey e-commerce demo for Bangladesh — a high-end
black / charcoal / red storefront plus a full admin console, priced in
**৳ BDT** (Cash on Delivery is the only live payment method).

## Branches

| Branch | What it is | Status |
| --- | --- | --- |
| [`feat/laravel-inertia`](https://github.com/unknownroot0/ztshop-frontend/tree/feat/laravel-inertia) | **The full application rebuilt on Laravel 12 + Inertia v3 + React 19 + TypeScript + Tailwind CSS v4** — real database, 17-screen admin console, RBAC, zero-touch install, locked first-run admin setup | ✅ **active** |
| `main` (this branch) | The original Vite + React SPA prototype (including the admin RBAC demo added in Dec 2026) | frozen / superseded |

**All development happens on `feat/laravel-inertia`.** The application lives in
[`zerotwo-shop/`](https://github.com/unknownroot0/ztshop-frontend/tree/feat/laravel-inertia/zerotwo-shop)
on that branch, and its full documentation is
[`zerotwo-shop/README.md`](https://github.com/unknownroot0/ztshop-frontend/blob/feat/laravel-inertia/zerotwo-shop/README.md):
screenshots, feature highlights, accounts & first-run setup, hosting checklist,
architecture and roadmap.

## What the active branch gives you

- **Zero-touch bootstrap** — the first HTTP request auto-creates the database,
  runs all migrations and seeds the demo catalog (WordPress `install.php`
  semantics). MySQL/MariaDB, PostgreSQL or sqlite — chosen via `.env`.
- **No shipped credentials** — every seeded staff account ships with an
  unusable random password. The first `/admin` visitor claims the console as
  Super Admin with the `ADMIN_SETUP_TOKEN` from `.env`, sets their own
  password, then issues passwords to the rest of the team (with optional
  "must change at next sign-in"). The repo never ships a default admin
  password.
- §25 / §25.4 cart & purchase limits enforced server-side, coupons, banners,
  reviews, shipping zones, order workflow — all persisted and admin-managed.

## Quick start (active branch)

```bash
git clone -b feat/laravel-inertia https://github.com/unknownroot0/ztshop-frontend.git
cd ztshop-frontend/zerotwo-shop
composer install
npm install && npm run build
php artisan serve        # first request auto-installs the database
```

> **Demo project** — no payment gateway (COD only), no outbound mail,
> customer registration is client-side. See the hosting checklist in the
> active branch README before going live.
