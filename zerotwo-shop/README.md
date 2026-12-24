# ZERO TWO SHOP — Laravel + Inertia (React)

Premium football jerseys and sportswear storefront for Bangladesh — refactored from the
React SPA prototype onto **Laravel 12 + Inertia v3** on the `feat/laravel-inertia` branch.

> **Branch context:** `main` keeps the original Vite + React SPA prototype untouched.
> This branch restructures the same storefront into a Laravel application with Inertia
> serving the React pages. All prototype UI, flows and demo data are preserved.

---

## Stack

| Layer | Technology |
| --- | --- |
| Backend | Laravel 12 (PHP ^8.2), sqlite by default |
| Pages | Inertia (`inertiajs/inertia-laravel` + `@inertiajs/react` v3) |
| Frontend | React 19, TypeScript, Vite 8 + `laravel-vite-plugin` |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Demo state | `localStorage` (catalog, cart, orders, RBAC — see below) |

## Quickstart

```bash
# backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed   # RBAC demo admins + categories + starter catalog

# frontend
npm install
npm run build                # production assets → public/build

# run
php artisan serve            # http://127.0.0.1:8000
# or, for HMR during development:
npm run dev                  # Vite dev server, then `php artisan serve`
```

## Architecture

```
zerotwo-shop/
├── app/
│   ├── Http/Controllers/PageController.php   # one render method per Inertia page
│   ├── Http/Middleware/HandleInertiaRequests.php  # shared props: auth, flash, shop
│   ├── Http/Middleware/EnsureUserHasRole.php      # admin RBAC route guard
│   └── Models/                                  # User, Category, Product, Order, OrderItem
├── bootstrap/app.php                        # middleware + 'role' alias registration
├── config/
│   ├── shop.php                             # pricing engine parity (see below)
│   └── roles.php                            # admin RBAC matrix parity (see below)
├── database/migrations/                     # users(+role), cache, jobs, catalog, orders
├── database/seeders/DatabaseSeeder.php      # 7 admin RBAC accounts + catalog
├── resources/js/
│   ├── app.tsx                              # createInertiaApp bootstrap
│   ├── lib/router.tsx                       # react-router → Inertia compatibility layer
│   ├── lib/store.tsx                        # demo store (localStorage) — unchanged
│   ├── components/                          # SiteLayout, Header, Footer, cards…
│   ├── screens/                             # the original page components (moved from src/pages)
│   └── Pages/                               # 37 Inertia pages composing screens + layouts
├── resources/css/app.css                    # Tailwind v4 entry (moved from src/index.css)
└── routes/web.php                           # every URL → Inertia::render('Page')
```

### How the port works

- **Routes are server-owned.** `routes/web.php` maps each URL to `PageController`, which
  calls `Inertia::render('Page/Name', [...])`. The React page components under
  `resources/js/Pages` are resolved by name — no client-side route table anymore.
- **Layouts compose per page.** The former `<Outlet>` nesting
  (`SiteLayout` → `AccountLayout` → screen) is reproduced by the `Pages/*` wrappers;
  the layouts now take `children` instead of router outlets.
- **A small compatibility layer keeps components untouched.** `resources/js/lib/router.tsx`
  re-exposes `Link`, `NavLink`, `Navigate`, `useNavigate`, `useParams`, `useLocation` and
  `useSearchParams` with the react-router signatures, backed by `@inertiajs/react`.
  Navigation therefore runs through real Inertia visits while the screens keep their
  original code. Route parameters travel as the `params` page prop (always passed by
  `PageController`); query-string state (shop filters, tracking) stays client-side for
  the demo. Migrate page-by-page to native Inertia APIs and delete the shim later.
- **Demo data still lives in `localStorage`.** Per the original product decision the
  storefront runs on demonstration data (`lib/store.tsx`, `lib/data.ts`) — no real
  authentication, payments or order fulfilment. The Laravel layer ships the schema,
  models and seeders the API-driven phase will consume.

### Pricing engine parity

`config/shop.php` mirrors the client demo settings: base kit price **৳1290**,
**+৳500** surcharge for XXL/XXXL (admin-configurable), ৳900 player-version upcharge,
৳150 name/number printing fees, Dhaka/outside shipping and the free-shipping threshold.
`HandleInertiaRequests` shares `shop.*` with every page so the React engine can
hydrate from server config once wired.

### Admin RBAC parity

`config/roles.php` mirrors the 7 demo admin roles (Super Admin, Store Manager,
Product Manager, Order Manager, Content Editor, Support Agent, Viewer) and their
16-section permission matrix from the console. `EnsureUserHasRole` is registered as
the `role` middleware alias; guard admin routes with `->middleware(['auth', 'role'])`
when Laravel authentication lands. `DatabaseSeeder` creates the same 7 demo accounts
the admin login screen advertises (`admin123` demo password).

## Demonstration scope

- Storefront, customer account area and admin console are **front-end demonstrations**
  with deterministic demo data in the browser's `localStorage`.
- No real payment gateway, e-mail dispatch or fulfilment — checkout is a UI flow.
- Demo admin logins are documented in the admin sign-in screen; they are not real
  credentials.

## Roadmap (suggested next PRs)

1. Serve catalog, orders and settings from Eloquent via `PageController` props and
   replace the client seeds (the migrations/seeders/models are already in place).
2. Laravel authentication (Breeze-style) + move the RBAC guard server-side.
3. Replace the react-router compatibility shim with native Inertia APIs.
4. Server-side shop filtering/pagination (`useSearchParams` → `router.visit`).
