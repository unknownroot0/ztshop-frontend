# ZERO TWO SHOP — Jersey Storefront & Admin Console

Premium football & cricket jersey e-commerce prototype for Bangladesh — a high-end
black / charcoal / red storefront plus a full admin console, built on
**Laravel 12 + Inertia v3 + React 19 + TypeScript + Tailwind CSS v4**.

> **Demo project.** No real payments or third-party integrations — Cash on
> Delivery is the only live payment method (bKash / Nagad / card return when
> their gateway integrations ship). All prices
> in **৳ BDT**. Persistence is real: the catalog, carts, orders, coupons,
> banners and reviews live in MySQL/MariaDB **or** PostgreSQL (or the
> sqlite demo default) via `.env`, with zero-touch bootstrap — Phase 4 & 5
> of the improvement roadmap below.

| Branch | What it is |
| --- | --- |
| `main` | The original Vite + React SPA prototype (frozen) |
| `feat/laravel-inertia` | **This branch** — the same storefront restructured as a Laravel application |

**Current status:** All five phases complete — prototype finished and fully tested.

| Phase | Scope | Commit |
| --- | --- | --- |
| 1 | Laravel 12 + Inertia port of the SPA (RBAC route guards, layout composition) | `2308af3` |
| 2 | Product catalog, size pricing, inventory, §25 cart & purchase limits admin | `ca2868e` |
| 3 | Storefront & e-commerce management + §25.4 client-side cart enforcement | `c67285c` |
| 4 | Granular permissions, custom roles, IP login history, backup management | `2f32eac` |
| 5 | Final testing & polish — 60/60 rule tests, 7/7 role matrix, ORDER_FLOW e2e, responsive fixes | `30a225f` + `d024122` |

---

## Screenshots

| | |
| --- | --- |
| ![Home](docs/screenshots/home.jpg) | ![Shop](docs/screenshots/shop.jpg) |
| ![Cart with limit banner](docs/screenshots/cart-limit-banner.jpg) | ![Checkout gate](docs/screenshots/checkout-gate.jpg) |
| ![Invoice](docs/screenshots/invoice.jpg) | ![Cart & purchase limits admin](docs/screenshots/admin-limits.jpg) |
| ![Permissions matrix](docs/screenshots/admin-permissions.jpg) | ![Backup management](docs/screenshots/admin-backups.jpg) |
| ![Logs & login history](docs/screenshots/admin-logs.jpg) | |

<details>
<summary><b>Complete screenshot index — all 63 shots, start to finish</b></summary>

**Storefront**

| File | Shows |
| --- | --- |
| `01-home.jpg` | Home page |
| `02-shop.jpg` | Shop / catalog grid |
| `40-product-detail.jpg` | Product detail (views, sizes, versions, pricing) |
| `03-cart.jpg` | Cart |
| `04-checkout.jpg` | Checkout |
| `41-wishlist.jpg` | Wishlist with a saved kit |
| `05-track-order.jpg` | Track order |
| `22-invoice.jpg` | Printable invoice |
| `06-about.jpg` | About |
| `42-contact.jpg` | Contact |
| `43-faq.jpg` | FAQ |
| `07-login.jpg` | Login |
| `44-register.jpg` | Registration |

**Account area (customer)**

| File | Shows |
| --- | --- |
| `45-account-dashboard.jpg` | Account dashboard |
| `46-account-profile.jpg` | Profile |
| `47-account-addresses.jpg` | Address book |
| `48-account-orders.jpg` | Order history |
| `49-account-order-detail.jpg` | Order detail with timeline |
| `50-account-wishlist.jpg` | Saved kits |
| `51-account-reviews.jpg` | My reviews |
| `52-account-password.jpg` | Change password |

**Admin console (all 18 sections)**

| File | Shows |
| --- | --- |
| `08-admin-overview.jpg` | Overview dashboard |
| `09-admin-products.jpg` | Products |
| `53-admin-categories.jpg` | Categories & teams |
| `18-admin-size-pricing.jpg` | Size pricing (surcharge editor) |
| `19-admin-inventory.jpg` | Inventory / stock |
| `17-admin-cart-purchase-limits.jpg` | §25 cart & purchase limits |
| `11-admin-orders.jpg` | Order management |
| `12-admin-customers.jpg` | Customers |
| `13-admin-coupons.jpg` | Coupons |
| `14-admin-banners.jpg` | Banners |
| `24-admin-homepage-nav.jpg` | Homepage content + nav builder |
| `15-admin-reviews.jpg` | Reviews moderation |
| `54-admin-newsletter.jpg` | Newsletter subscribers |
| `55-admin-shipping.jpg` | Shipping & delivery zones |
| `56-admin-payments.jpg` | Payment methods |
| `10-admin-settings.jpg` | Store settings |
| `16-admin-users.jpg` | Admin users & roles |
| `26-admin-permissions.jpg` | Role × section permission matrix |
| `27-admin-logs.jpg` | Activity logs + login history |
| `25-admin-backups.jpg` | Backup management |

**Cart-limit rules in action (§25 / §25.4)**

| File | Shows |
| --- | --- |
| `20-cart-min-violation.jpg` | Minimum-quantity violation banner in cart |
| `21-max-clamp-toast.jpg` | Max-units clamp toast |
| `23-checkout-gate.jpg` | Checkout gate blocking a rule-violating cart |
| `30-p5-limit-warning-never-delete.jpg` | §25.6-5: tighter limits warn, never delete items |
| `phase5-28-empty-cart.jpg` | Empty cart state |
| `phase5-29-guest-value-gate.jpg` | Guest cart-value gate |

**Invoice pricing feature (admin manual prices & discounts)**

| File | Shows |
| --- | --- |
| `38-admin-edit-prices.jpg` | Order editor: price override + % discount toggle |
| `39-admin-manual-order-price.jpg` | Manual order creator: manual price + 5% discount |
| `37-admin-price-invoice.jpg` | Invoice with struck-through original price, MANUAL chip, "(admin applied)" discount |

**Responsive verification & Phase 5 evidence**

| File | Shows |
| --- | --- |
| `31-p5-mobile-home.jpg` / `34-p5-mobile-home-after.jpg` | Mobile home before / after the overflow fix |
| `32-p5-mobile-admin-before.jpg` / `33-p5-mobile-admin-after.jpg` | Mobile admin console before / after |
| `phase5-33-mobile-shop.jpg` | Mobile shop grid |
| `phase5-34-mobile-admin.jpg` | Mobile admin console (second pass) |
| `35-p5-tablet-home.jpg` | Tablet 768px |
| `36-p5-desktop-final.jpg` | Desktop 1440px final |
| `28-p5-home.jpg` | Home after Phase 5 polish |
| `29-p5-invoice.jpg` | Invoice (Phase 5 verification) |
| `phase5-30-login-history.jpg` | Login history with IP/method |
| `phase5-31-order-drawer-invoice.jpg` | Admin order drawer with invoice shortcut |
| `phase5-32-access-restricted.jpg` | RBAC access-restricted panel for limited roles |
| `54-p5-admin-setup.jpg` | Phase 5: first-run setup — create the bootstrap Super Admin (no shipped credentials) |
| `55-p5-login-clean.jpg` | Phase 5: storefront sign-in without demo-credential hints |
| `56-p5-checkout-cod.jpg` | Phase 5: checkout payment step — Cash on Delivery only |
| `57-p5-order-confirmed.jpg` | Phase 5: order confirmation without demo disclaimers |

</details>

---

## Accounts & first-run setup (no shipped credentials)

Phase 5 removed every published credential — no `admin123`, no demo
quick-access role buttons, no seeded demo customers in the UI. Access is
now **real server-side authentication** (Laravel session guard, CSRF, rate
limiting, hashed passwords):

1. **First run — the console is locked.** Every seeded staff account has an
   unusable random password and `password_set_at = NULL`, so nobody can
   sign in until the owning **Super Admin** claims the console: the first
   visitor of `/admin` proves server access with **`ADMIN_SETUP_TOKEN`**
   from `.env` and sets their own password (WordPress `install.php`
   semantics, without the open-to-the-internet footgun). The token is asked
   for once and never again.
2. **Team passwords** — from **Admin → Users → "Database accounts"**, the
   Super Admin sets a password for each admin (minimum 10 characters with
   letters + numbers). With **"must change at next sign-in"** the teammate
   signs in once with the temporary password and is then forced through
   `/admin/setup-password` to set their own before the console opens.
   Issuing/resetting a password also kills that teammate's live sessions.
3. **Normal sign-in** — `/admin/login` posts to `/api/auth/login` (5
   attempts / minute per IP+email, throttled 429 afterwards). Suspended
   admins are refused at the door; suspension also blocks every section
   server-side (`EnsureUserHasRole`).
4. **Server-side enforcement** — `/admin/*` pages and `/api/admin/*` CRUD
   run through `['auth', 'staff.ready', 'role']`: an authenticated, active
   admin whose password is claimed and whose role passes the
   `config/roles.php` matrix. Unauthenticated `/admin` visits land on
   `/admin/login`; anonymous API calls get `401` JSON; password-owing
   admins are redirected to the forced setup screen (`409` on JSON calls).
5. **Customers** — self-register through the storefront `/register` page.

Regression suites: `scripts/test-phase5-auth.sh` (34 checks) and
`scripts/test-phase4-admin-crud.sh` (25 checks, now authenticating first).

### Hosting checklist (deploying this for real)

- **Set `ADMIN_SETUP_TOKEN`** in `.env` to a long random value (`php
  artisan tinker --execute="echo bin2hex(random_bytes(20));"`) — it is the
  one-time key that unlocks the first-run setup.
- Run `php artisan migrate` (or just start serving — the zero-touch
  bootstrap applies everything automatically) and `npm run build`.
- Set `APP_URL` to the real domain, `APP_DEBUG=false`, and keep
  `DB_CONNECTION=mysql` / `pgsql` with real credentials (Option A/B).
- Terminate TLS in front of the app (session cookie is `same-origin`).
- The demo database ships with **no usable credentials** — first-run setup
  is mandatory, which is exactly what you want when hosting.
- Known demo limitations: payments are COD-only (no gateway), customer
  registration/password-reset are client-side only, and no outbound mail
  (`MAIL_MAILER=log`) — wire those before charging real money.

---

## Feature highlights

### Storefront

- Catalog with live search (debounced), badge / in-stock / special filters, category
  browsing across Club Kits, National Teams, Cricket World Cup, Retro Classics, Accessories.
- Product detail with variant-aware pricing, quick view, wishlist and stock indicators.
- Cart with real-time limit validation, per-line "remaining" hints and disabled
  add-buttons when a cap is reached.
- Checkout gated by §25.4 validation: delivery zone selection, **Cash on
  Delivery** with an admin-configurable instruction (online gateways are
  pending — see Phase 5).
- Order tracking with a timeline of admin notes, and a **printable invoice** page
  (`/invoice/{id}`, `ZT-INV-…` numbering, print-optimized CSS).
- Admin-driven storefront chrome: navigation links, rotating mottos in the footer and
  home-page section order / visibility are all editable from the admin console.

### Cart & purchase limits (plan §25 / §25.4)

Limits are configured in **Admin → Cart & Purchase Limits** and enforced in the
browser by a validation engine (`resources/js/lib/cartRules.ts`) on every add / edit
and re-checked at checkout.

Override chain — the most specific limit wins:

```
Global defaults → Customer-group override (retail / wholesale / vip) → Per-customer override
```

| Rule code | Meaning | Effect |
| --- | --- | --- |
| `guest_blocked` | Guests are not allowed to order | checkout blocked until login |
| `guest_value` | Guest cart value cap | blocks add / checkout for guests |
| `max_distinct` | Max different products per order | blocks add |
| `max_units` | Max total units per order | blocks add |
| `max_value` | Max cart value | blocks add |
| `min_qty` | Order minimum quantity | blocks checkout with banner |
| `product_min` | Per-product minimum per order | blocks checkout for that line |
| `product_max` | Per-product maximum per order | clamps quantity |
| `product_customer_cap` | Per-customer cap on a product | clamps quantity |
| `product_once` | Product limited to one per customer | clamps to 1 |

Behavior rules:

- Lowering a limit **never deletes items already in the cart** — it shows a warning
  and blocks checkout until the cart complies (plan §25.6-5).
- Violations render a "Cart limits (N)" banner with a blocked checkout button and
  per-line explanations.
- Limits sync live across browser tabs via `storage` events.

### Admin console (17 screens)

- **Overview, Products, Categories, Variations, Inventory** — catalog & stock management.
- **Orders** — manual order creation (customer picker with address & pricing
  pre-fill, line-item editor with size/variant repricing), order editing with an
  audit timeline, status flow select, invoice shortcut. Admins can set **manual
  unit prices** per line (original struck through on the invoice with a MANUAL
  chip) and apply **order discounts** as a ৳ amount or % of subtotal — every
  override and discount change is written to the order timeline and activity log.
- **Customers** — purchase history drawer and per-customer limit override summary.
- **Coupons, Reviews, Newsletter** — marketing surfaces.
- **Banners** — 4 tabs: banners, home-page sections (toggle + reorder), navigation
  links (CRUD + reorder), mottos (CRUD), each with confirmation dialogs.
- **Shipping** — parity cards (inside Dhaka / outside Dhaka / free-shipping threshold)
  and an editable delivery-zone table.
- **Payments** — Cash on Delivery toggle + editable checkout instruction; bKash /
  Nagad / card are listed as "gateway pending" until their integrations ship (Phase 5).
- **Users** — invite, role change, suspend, remove — with guards (cannot remove the
  last super admin or yourself).
- **Cart & Purchase Limits** — §25 admin configuration (Phase 2).
- **Size Pricing** — base ৳1290 + XXL / XXXL surcharge matrix.
- **Permissions** — editable role × section matrix (Phase 4).
- **Logs** — activity log + login history with **real client IPs** (resolved by the
  server via `/api/client-info`, Phase 5), method and failure counts (Phase 4).

Database backups moved to the CLI — see **`db:backup`** below.

### Order workflow

Status transitions are codified in `ORDER_FLOW` — the admin status select only offers
legal moves:

```
Pending ──▶ Confirmed ──▶ Printing ──▶ Shipped ──▶ Delivered
   │             │             │            │
   └─────────────┴─────────────┴────────────┴──▶ Cancelled
```

(Forward jumps are allowed, e.g. `Pending → Printing`; `Delivered` and `Cancelled`
are terminal. Every transition can carry an audit note on the order timeline.)

### Access control

- Role model with a persisted **permission matrix** (role × admin section); the super
  admin row is locked and always full.
- **Custom roles** — create a role from section checkboxes, assign it, delete it
  (members fall back to viewer).
- **Login history** — email, **real client IP** (server-resolved, Phase 5), method
  (storefront / admin), success / failure with failure counters, one-click clear.
- Route guards: `EnsureUserHasRole` middleware on all `/admin/*` routes.

### Database backups (CLI, Phase 5)

The simulated SSH / SFTP / FTP backup console was removed; backups are now REAL:

```bash
php artisan db:backup          # dump the configured database → storage/app/backups
php artisan db:backup --list   # list existing archives
php artisan db:backup --keep=5 # retain the newest 5 archives after the run
```

sqlite archives are file copies (no external tools needed); MySQL/MariaDB use
`mysqldump`/`mariadb-dump` and PostgreSQL uses `pg_dump` when the client binary
exists on the host (clear error otherwise — use the hosting panel's tool).

### Pricing engine

| Item | Value |
| --- | --- |
| Base price | ৳1290 |
| XXL / XXXL surcharge | +৳500 each (admin-configurable, env: `SHOP_SURCHARGE_XXL` / `SHOP_SURCHARGE_XXXL`) |
| Free shipping threshold | ৳4000 |

---

## Improvement roadmap — the next 5 phases (planned)

The build phases (Phase 1–5, table at the top) are **complete**. The five
phases below are the planned next rounds, ordered from zero-risk polish to
launch-ready. They come from a screen-by-screen review (Home, Header, Shop,
ProductDetail, Cart, Checkout, AdminLayout, `app.css`) plus the production
decisions on database and demo removal. Nothing is blocking — each phase
ships as its own commit round. **Quick win** = small, low-risk, immediately
user-visible; **larger** = needs a new component or interaction model.

| Phase | Scope | Items |
| --- | --- | --- |
| 1 | Storefront quick wins — small fixes across shop, product, cart and page chrome | 10 |
| 2 | Conversion & checkout UX — mini-cart, inline validation, address picker | 3 |
| 3 | Admin console UX & Activity log 2.0 — detailed entries with diffs, filters, CSV export | 7 |
| 4 | Real data layer — MySQL/MariaDB & PostgreSQL persistence + server-side limit enforcement + zero-touch DB init | 5 (4 done, 1 remaining) |
| 5 | De-demo & production hardening — credentials, privileges, disclaimers, simulated subsystems | 5 (4 shipped, 1 ship-day action) |

### Phase 1 — Storefront quick wins

All zero-risk, immediately visible fixes; no data-model changes.
**Shipped in `46cbc53`** — all 10 items implemented and verified in-browser
(360px mobile + desktop: no horizontal overflow, coupon persists across
navigation, auto BACK-view confirmed, scroll reset confirmed).

Shop & product:

- [x] **Mobile wishlist entry point** (quick win) — the heart icon is
  `hidden sm:grid` and the mobile drawer has no wishlist link, so screens
  under 640px have no path to the wishlist at all. Always show the icon and
  add a drawer link. *(icon now always visible; header icons compact at
  360px; drawer link added)*
- [x] **Auto-switch to the BACK view on customization** (quick win) — typing a
  custom name/number now calls `setView('back')` automatically; hint text
  updated.
- [x] **Scroll-to-top on pagination & filter changes in Shop** (quick win) —
  Shop resets the viewport whenever any query param changes.
- [x] **Bulletproof national flags** (quick win) — emoji replaced with
  per-nation CSS gradient flags (Argentina, Brazil, Portugal, France,
  Germany, Bangladesh).

Cart & pricing trust:

- [x] **Coupon survives navigation** (quick win) — applied coupon moved into
  the store (`zt_coupon`, localStorage-backed); Checkout consumes it,
  re-validates the minimum order on mount and drops the coupon after the
  order is placed. `?coupon=` deep links still work.
- [x] **Confirm before "Clear cart"** (quick win) — confirm dialog added;
  clearing the cart also drops the applied coupon.
- [x] **Related products show discounted prices** (quick win) — "Complete the
  Look" strip uses `discountedBase()` with a struck-through list price.

Page chrome:

- [x] **Per-page browser tab titles** (quick win) — `<DocumentTitle>` route
  map in the router layer + `setPageTitle()` overrides for product and
  invoice pages; Inertia's own title callback removed so it can't override.
- [x] **Back-to-top button** (quick win) — *(already present in SiteLayout;
  verified working: fades in after 600px, smooth-scrolls to top)*
- [x] **Honest flash-sale chip** (quick win) — countdown renders only while
  at least one product has `discountPct > 0`.

### Phase 2 — Conversion & checkout UX

The bigger customer-facing components, built on top of Phase 1's cleanup.
**Shipped in `b0a4f55`** — all 3 items implemented and verified in-browser
(desktop 1440px + mobile 360px): empty & filled flyout with working qty
steppers, per-field inline errors, saved-address switching, and a full bKash
order placed end-to-end (order confirmed, cart emptied).

- [x] **Mini-cart flyout in the header** (larger) — new `MiniCart` component
  (`components/MiniCart.tsx`): the bag icon toggles a dropdown with line
  items, qty steppers, subtotal (and the applied coupon's discount line) plus
  View cart / Checkout buttons, so users can preview the bag without leaving
  the page. Honors §25.4 — while cart restrictions are violated the Checkout
  button is disabled behind an amber notice linking to the cart. Closes on
  outside click, Escape and any route change; empty state included.
- [x] **Inline checkout validation** (medium) — per-field error text with a
  red ring (`.field-invalid` in `app.css`): required name / street / area,
  email format and BD mobile `01XXXXXXXXX` validate on blur instead of a
  single toast; a `+880`/`880` prefix is normalized back to `0…` so seeded
  demo numbers stay valid. bKash number and the demo card validate inline on
  the payment step too; "Continue" / "Place demo order" reveals every
  remaining error at once.
- [x] **Address picker at checkout** (medium) — signed-in customers with
  saved addresses get radio cards (label, "Default" chip, full address) plus
  a "New address" option. Picking a card fills name / phone / street / area /
  city / postcode; "New address" clears the street block for fresh input.
  Guests (and customers with no saved addresses) see the plain form as before.

### Phase 3 — Admin console UX & Activity log 2.0

Today every log entry is a flat line `{ ts, user, action, detail, ip }` created
by `addLog(action, detail)` (`store.tsx`); the upgrades below are all
backward-compatible with entries already in `localStorage`.
**Shipped in this commit round** — all 7 items implemented and verified
in-browser (Super Admin session): severity counters render from the 11 rich
seed entries, row expansion shows the before→after diff + metadata panel,
severity/section filters narrow the table, the ⌘K palette jumps to
`/admin/orders?q=…` with the filter pre-filled, and a live settings save
recorded `Low stock threshold 20 → 25` with auto-captured role and section.

- [x] **Richer `LogEntry` model** (`lib/types.ts`) — add optional fields:
  `role` (admin role label at time of action), `section` (admin section the
  action happened in), `target` (affected entity — order ID, product name,
  coupon code, email…), `severity` (`info | success | warning | critical`),
  `changes` (`{ field, from, to }[]` before→after diff) and `meta`
  (extra key/values such as order total, item count, surcharges). Old entries
  keep rendering — every new field is optional. *(done, `LogChange` type added;
  legacy entries show a “Legacy entry” note in the expanded panel)*
- [x] **Auto-capture actor context in `addLog`** — derive `user`, `role`
  (from `adminRole`/`roleLabelOf`) and `ip` automatically; accept a third
  `extra` argument so call sites only pass what is specific to the action.
  *(done — `section` also derives from the action prefix via
  `LOG_ACTION_SECTIONS`; `extra.section` can override)*
- [x] **Enrich the high-value call sites with before→after data** —
  order create/edit/status (price overrides, discount delta, old→new status,
  totals), admin users & permissions (role changes, gained/lost sections,
  suspend/reactivate, invite), coupons (code/kind/value/min order),
  shipping (fee changes, zone toggles), payments (method toggles), store
  settings & size-pricing surcharges (field diffs), cart & purchase limits
  (old→new limit values), backups (destination/job/run + quotas).
  Destructive actions (`*.delete`, `permissions.reset`, `catalog.reset`,
  suspend) → `severity: 'critical'`; creates → `'success'`; limit/permission
  tightening → `'warning'`. *(done across all 11 admin screens — every
  `addLog` call now carries target/severity and, where applicable, changes
  + meta)*
- [x] **Logs screen (`AdminLogs.tsx`) upgrade** — expandable rows that reveal
  the before→after diff and metadata panel; severity + section filter
  dropdowns next to the existing text search; severity counters in the page
  header; relative timestamps ("5m ago") next to absolute time; CSV export
  of the filtered list. Login-history tab stays as is. *(done — sticky
  header + target column included; search now also matches role/target/meta)*
- [x] **Update `SEED_LOGS`** so a fresh browser showcases the new rich
  format on first visit. *(done — 11 entries spanning 5 different demo
  admins, every severity, diffs and metadata)*
- [x] **Sticky table headers** (medium) — Orders / Logs / Customers /
  Inventory tables lose their column headers on long scrolls; make the
  header rows sticky within their scroll containers. *(done — opt-in
  `sticky` prop on `TableWrap` + `.table-sticky` CSS; the four main tables
  scroll inside the card with the header pinned)*
- [x] **Quick-jump palette** (larger) — 18 sidebar sections is a lot of
  scanning; add a ⌘K / Ctrl-K palette to jump to a section, an order ID or a
  product. *(done — new `QuickJump.tsx`, header search button + global
  shortcut, keyboard navigation, order/product jumps deep-link to
  `/admin/orders?q=…` and `/admin/products?q=…` which pre-fill the screens'
  filters)*

### Phase 4 — Real data layer (MySQL/MariaDB & PostgreSQL)

Decision: the production build ships **two alternative deployment
configurations — not a database replication or migration strategy**. The
same Laravel code and the same migrations run on both flavors (and on
sqlite, the demo default); the flavor is chosen purely by `DB_CONNECTION`
in `.env`, and sessions/cache/queue (all `database` drivers) follow that
connection automatically. Data never moves between flavors — each
deployment seeds and owns its own database.

- **Option A — MySQL / MariaDB (traditional shared hosting).** Used for
  shared-hosting environments. MariaDB is the primary choice where the host
  provides a MySQL-compatible database (`DB_CONNECTION=mysql`, or
  `mariadb`). No dependency on PostgreSQL-specific features.
- **Option B — PostgreSQL (free hosting & testing).** Used independently
  for testing and deployment on platforms supporting PostgreSQL — e.g.
  Supabase and other PostgreSQL hosting providers (`DB_CONNECTION=pgsql`).
  No requirement to migrate data from MariaDB or MySQL.

Checkout is already server-side (carts, orders, coupons and the §25.4 limit
engine run against the database — see items below). With the last item done,
the whole catalog is database-backed too: the storefront hydrates from
`/api/catalog` and the admin console writes through the controllers.

- [x] **Dual-database readiness** (medium) — the shop must be deployable on
  either option with zero migration edits. *(done — `.env.mysql.example`
  (Option A) and `.env.pgsql.example` (Option B) templates with provisioning
  notes plus an `.env.example` pointer, and `scripts/audit-db-portability.sh`
  which fails on dialect-locked migration constructs (raw SQL, `->change()`,
  MySQL-only column types, backticks, ENGINE/PRAGMA hints), re-runs
  `migrate:fresh --seed` on the active connection and inventories which PDO
  drivers the PHP build can live-test. Audit passes — migrations are
  portable, 7 batches re-ran on sqlite. Live MySQL/PostgreSQL runs happen at
  provisioning: the dev sandbox has no DB server binaries, and its PHP ships
  pdo_mysql but not pdo_pgsql.)*
- [x] **Real data layer & storefront API** (larger) — the shop's state now has
  a complete database layer with real controllers, keeping `config/shop.php`
  as the pricing source of truth. *(done — migration `000005_create_shop_state_tables`
  adds §25.1–25.3 limit tables, server-side carts, coupons, banners, reviews,
  shipping zones and a settings store, plus the `orders` columns the demo type
  carries (notes/zone/invoice) and product `discount_pct`/`size_stock`;
  Eloquent models for every table; seeder parity with `lib/data.ts` seeds
  (§25.1 limits, §25.2 plan table, 5 coupons, 6 zones, 5 banners, 10 reviews);
  JSON API under `routes/web.php` → `/api/catalog`, `/api/cart/*` (6 endpoints,
  cookie-token cart identity) and `/api/orders/*`; the checkout posts to
  `POST /api/orders` — the server re-prices the cart, re-validates the coupon
  and writes the real order row, and the confirmation screen shows the
  server's canonical order id (`ZT-10432`, invoice `ZT-INV-10432`), stock is
  decremented server-side. Totals verified line-for-line against the client
  engine: unit ৳1590 = (৳1290 + 2 print fees), subtotal ৳3180, 10% ZT10
  discount ৳318, shipping ৳80, total ৳2942.)*
- [x] **Storefront hydration & admin CRUD over the API** (larger) — switch
  `store.tsx` bootstrapping from the `SEED_*` constants to `/api/catalog` so
  the storefront serves its catalog from MySQL/MariaDB or PostgreSQL, and
  move the admin console's product/category/coupon/banner screens from
  `localStorage` writes to the controllers. *(done — `GET /api/catalog`
  now carries the whole hydration payload (categories, all 60 demo products,
  §25 limits, coupons, banners, reviews, shipping zones, pricing settings)
  and `StoreProvider` replaces its boot state with it on mount; a cached
  copy in localStorage (`zt_products_v2`, versioned so the old partial-overlay
  format is ignored) keeps the paint synchronous and the storefront usable
  offline, with the `SEED_*` constants as the no-API fallback. Admin writes
  go through new same-origin session endpoints — `POST/PATCH/DELETE
  /api/admin/products/{slug}`, `POST /api/admin/catalog/rename-team`,
  `POST /api/admin/catalog/reset`, coupon CRUD by code and banner CRUD by id
  (`routes/web.php`, `app/Http/Controllers/Api/Admin/*`) — and every store
  mutation reconciles with the canonical server row, surfacing "saved in
  this browser — store API unreachable" when the API is down (offline demo
  fallback preserved). Product galleries now persist: additive migration
  `000006_add_images_to_products_table` (auto-applied by the zero-touch
  bootstrap). "Restore demo catalog" re-seeds from `App\Support\DemoCatalog`
  — the same dataset `DatabaseSeeder` ships (generated mechanically from
  `lib/data.ts` via `scripts/dump-demo-catalog.mts`, full 60-product parity;
  the seeder's 12 factory filler rows are gone). The storefront review form
  and the admin delete now persist too (`POST/DELETE /api/reviews`), and
  hydrated review ids are the canonical `r`+pk. Verified in-browser: fresh
  admin bootstrap → products screen renders 60 DB rows; create/edit/delete
  a product through the modal lands in the database; coupon and banner
  toggles persist; the storefront ticker/footer/shop render from hydration.
  Regression test: repo-root `scripts/test-phase4-admin-crud.sh` — 22
  checks across hydration payload, product CRUD, rename propagation,
  validation, coupon uniqueness, banner CRUD, review writes and the
  demo-catalog reset; `scripts/test-phase4-api.sh` (cart/order totals)
  stays green.)*
- [x] **Server-side cart & limits enforcement** (larger) — port the §25.4
  validation engine (`cartRules.ts`) to a backend service so limits cannot
  be bypassed from the browser; keep the client-side checks as instant
  feedback only. *(done — `app/Services/CartRules.php` is a 1:1 PHP port with
  identical violation codes and messages, driven by `app/Support/RulesContext.php`
  (database limits, product map, purchase history — client-declared
  identities are never trusted). Enforced at three points: `POST
  /api/cart/items` clamps adds to `maxAddableForProduct` (6 units → 5),
  `POST /api/cart/validate` powers the cart page's "server-enforced"
  restrictions banner, and `POST /api/orders` rejects bypass attempts with
  422 + the violation list. Regression test: repo-root
  `scripts/test-phase4-api.sh` — clamped add, valid placement, 25-unit
  bypass rejected (`guest_value`+`max_units`+`product_max`), coupon message
  parity. Client checks unchanged as instant feedback.)*

- [x] **Zero-touch database initialization** (WordPress-style) — providing
  the `.env` credentials is the only step: on the first successful
  connection the app creates every table, relationship and index and seeds
  the default data by itself; later connections detect the existing
  installation and preserve all data. *(done —
  `App\Support\Installer\DatabaseBootstrapper` inspects the configured
  connection on every request (`EnsureDatabaseInstalled` global middleware,
  prepended in `bootstrap/app.php`) and under a storage lock runs `migrate`
  + seed-if-empty when the migrations/users tables are absent; pending
  additive migrations are applied to existing installs without touching
  data, and seeding only runs when the users table is empty so nothing is
  ever overwritten; a missing MySQL/MariaDB or PostgreSQL database is
  created from the credentials (WordPress behaviour,
  `SHOP_AUTO_CREATE_DATABASE`) and the sqlite demo file is auto-created;
  unreachable credentials render a branded setup screen (HTTP 503, JSON for
  API clients) instead of a stack trace; `php artisan db:auto-init
  [--status]` is the explicit CLI entry point and no `.sql` files exist —
  schema stays 100% Laravel migrations. Verified: fresh sqlite installs +
  seeds via the first web request and via `.env`-only credentials, second
  run preserves inserted probe data, pending migration auto-applies, demo
  database untouched, portability audit stays green.)*

### Phase 5 — De-demo & production hardening

Strips every demonstration affordance so the codebase can ship to real
users. Shipped in one round (before Phase 4's last item, by explicit
direction); the `SEED_*` catalog bootstrapping it left documented as the
final Phase 4 leftover has since been replaced by `/api/catalog` hydration.

- [x] **Remove demo credentials everywhere** — the admin sign-in
  quick-access role buttons and the shared `admin123` hint, the storefront
  demo customers (`customer@…` / `nusrat@…`), and the seeded demo accounts;
  ship only real accounts created through the invite flow. *(done —
  `SEED_USERS` deleted; the login page and admin sign-in are plain forms;
  the invite form now asks for a temporary password instead of pre-filling
  `admin123`; the database factory gives every seeded user a random
  24-character password that is never printed; the first visitor of
  `/admin` creates the owning Super Admin through a WordPress-style setup
  screen — verified in-browser: fresh browser shows "Create Your Admin
  Account", the account lands directly in the console, and the storefront
  sign-in works with it.)*
- [x] **Remove demo privileges from the admin console** — the header
  "Live demo" chip, the instant role switcher, the "Locked · N sections"
  preview and any other UI affordances that exist only for demonstration.
  *(done — header now shows only quick-jump + the signed-in email; the
  sidebar shows the account's real role with no switcher or locked-section
  preview; demo notes removed from Users/Limits/Customers/Settings; footer
  reads "signed in as …".)*
- [x] **Remove demo disclaimers from storefront surfaces** — the
  "demonstration checkout" notices on cart / checkout / product / invoice,
  once real payment methods (or their disabled states) are decided;
  bKash / Nagad / Card become real gateway integrations or are removed from
  the payment list. *(done — payment list is Cash on Delivery only, with
  the admin Payments screen showing the gateways as "gateway pending"
  disabled states; "Place demo order" → "Place order"; the demo notices on
  cart / checkout / product / invoice / FAQ / footer were replaced with
  neutral copy; verified in-browser end-to-end: order `ZT-10433` placed
  COD-only and confirmed without demo language.)*
- [x] **Replace simulated subsystems** — login-history IPs and the backup
  pipeline (SSH/SFTP/FTP runs) are currently generated in the browser; make
  them real or drop those screens before production. *(done —
  `GET /api/client-info` returns the server's view of the client and the
  store records that real IP in login history AND the activity log
  (previously browser-generated `103.x.x.x` values); the fake seed entries
  were removed so both lists start empty and record only real events —
  verified: the bootstrap entry shows `127.0.0.1`. The simulated backup
  console (destinations/jobs/runs) was dropped and replaced by a real
  `php artisan db:backup` command — sqlite file copy, `mysqldump`/
  `mariadb-dump`/`pg_dump` on hosts that have the client, `--list` and
  `--keep=N` retention; verified: 192 KB archive created from the seeded
  sqlite database and listed.)*
- [ ] **Delete the environment snapshot branch from GitHub** — the full dev
  worktree (`vendor/`, `node_modules/`, seeded demo db, built assets) is
  exported to the `snapshot/worktree-full` branch so a recycled session
  restores in ~1 minute instead of a full composer/npm rebuild. Refresh it
  with repo-root `scripts/export-worktree-snapshot.sh` (temp-index plumbing
  only — the live worktree/index are never touched) and rehydrate with
  `scripts/restore-worktree-snapshot.sh`. Once the project ships, remove the
  branch with `git push origin --delete snapshot/worktree-full`. *(kept
  intentionally — ship-day action, not pre-ship work: while development
  continues the branch IS the session-recovery mechanism.)*

> Verified as already fine during the review (no action needed):
> `prefers-reduced-motion` is handled in `app.css`, inputs have a proper
> focus ring (`.field:focus`), the search overlay focuses and escapes
> correctly, size buttons expose per-size stock and surcharges, and cart
> restriction banners are clear.

---

## Stack

| Layer | Technology |
| --- | --- |
| Backend | Laravel 12 (PHP ^8.2) — sqlite by default; production = Option A MySQL/MariaDB (shared hosting) or Option B PostgreSQL (free hosting/testing) via `.env` |
| Pages | Inertia (`inertiajs/inertia-laravel` + `@inertiajs/react` v3) |
| Frontend | React 19, TypeScript, Vite 8 + `laravel-vite-plugin` |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Demo state | Catalog (products/categories/coupons/banners/reviews/limits) hydrates from `/api/catalog` and admin catalog writes go through the controllers (Phase 4); console preferences, RBAC and order snapshots stay `localStorage` with `storage`-event sync; accounts carry no shipped credentials (Phase 5) |

**Surface:** 42 routes → 39 Inertia pages (14 storefront, 8 account, 17 admin)
backed by 17 admin screen implementations, plus 11 storefront and 11 admin
JSON endpoints (`/api/catalog`, `/api/client-info`, `/api/cart/*`,
`/api/orders/*`, `/api/reviews`, `/api/admin/*` — catalog hydration, cart &
§25.4 enforcement, admin CRUD) behind the same session + CSRF.

## Quickstart

```bash
cd zerotwo-shop

# backend
composer install
cp .env.example .env
php artisan key:generate
# that's it — the first request auto-creates the sqlite database, runs the
# migrations and seeds the default data (zero-touch bootstrap, Phase 4)

# frontend
npm install
npm run build                # production assets → public/build

# run
php artisan serve            # http://127.0.0.1:8000
# or, for HMR during development:
npm run dev                  # Vite dev server, then `php artisan serve`
```

**Production databases — pick ONE; these are alternative deployment
configurations, not a replication/migration strategy.** Option A (shared
hosting): `cp .env.mysql.example .env` — MariaDB on MySQL-compatible hosts.
Option B (free hosting & testing, e.g. Supabase): `cp .env.pgsql.example .env`.
Then fill credentials and `php artisan key:generate` — that is the only
manual step: on the first successful connection the app runs the migrations
and seeds the default data by itself (WordPress-style zero-touch bootstrap,
see Phase 4) and later connections preserve all data. `php artisan migrate
--seed` and `php artisan db:auto-init --status` remain available for
explicit control. The same migrations run on all three flavors;
`bash ../scripts/audit-db-portability.sh` verifies portability before and
after the switch. Data never migrates between flavors — each deployment
seeds and owns its own database.

## Architecture

```
zerotwo-shop/
├── app/
│   ├── Console/Commands/                    # db:auto-init (zero-touch status/repair), db:backup (real archives, Phase 5)
│   ├── Http/Controllers/PageController.php        # one render method per Inertia page
│   ├── Http/Controllers/Api/                      # storefront JSON API (Phase 4) incl. ClientInfoController (real IPs, Phase 5)
│   ├── Http/Middleware/HandleInertiaRequests.php  # shared props: auth, flash, shop
│   ├── Http/Middleware/EnsureUserHasRole.php      # admin RBAC route guard
│   ├── Http/Middleware/EnsureDatabaseInstalled.php # zero-touch DB bootstrap (first request installs)
│   ├── Services/CartRules.php                     # §25.4 engine (server-side port)
│   ├── Support/                                   # Pricing, RulesContext, ShopSerializer + Installer/DatabaseBootstrapper (auto-install)
│   └── Models/                                    # User, Category, Product, Order, OrderItem, Cart(+Item), limits, Coupon, Banner, Review, ShippingZone, Setting
├── bootstrap/app.php                        # middleware + 'role' alias registration
├── config/
│   ├── shop.php                             # pricing engine parity (৳1290 + size surcharges)
│   ├── roles.php                            # admin RBAC matrix parity
│   └── installer.php                        # zero-touch DB bootstrap switches (SHOP_AUTO_INSTALL*)
├── database/migrations/                     # users(+role), cache, jobs, catalog, orders (+ images column)
├── database/seeders/DatabaseSeeder.php      # demo catalog (App\Support\DemoCatalog) + limits; users get random passwords (Phase 5)
├── docs/screenshots/                        # images used by this README
├── resources/js/
│   ├── app.tsx                              # createInertiaApp bootstrap
│   ├── lib/router.tsx                       # react-router → Inertia compatibility layer
│   ├── lib/store.tsx                        # store — hydrated from /api/catalog; catalog writes go through the controllers
│   ├── lib/cartRules.ts                     # §25.4 validation engine (client-side instant feedback; enforced server-side since Phase 4)
│   ├── lib/api.ts                           # API client — catalog hydration, cart/order placement, admin CRUD, review writes
│   ├── lib/types.ts                         # ORDER_FLOW, limits, roles & nav types
│   ├── lib/data.ts                          # seed data (nav links, mottos, zones, demo orders…)
│   ├── components/                          # SiteLayout, Header, Footer, cards…
│   ├── screens/                             # storefront page components
│   ├── screens/admin/                       # 17 admin screens + layout + first-run setup
│   └── Pages/                               # 39 Inertia pages composing screens + layouts
├── resources/css/app.css                    # Tailwind v4 entry + invoice print CSS
└── routes/web.php                           # every URL → Inertia::render('Page')
```

### How the port works

- **Routes are server-owned.** `routes/web.php` maps each URL to `PageController`,
  which calls `Inertia::render('Page/Name', [...])`. The React page components under
  `resources/js/Pages` are resolved by name — no client-side route table.
- **Layouts compose per page.** The former `<Outlet>` nesting
  (`SiteLayout` → `AccountLayout` → screen) is reproduced by the `Pages/*` wrappers;
  layouts take `children` instead of router outlets.
- **A small compatibility layer keeps screens untouched.** `resources/js/lib/router.tsx`
  re-exposes `Link`, `NavLink`, `Navigate`, `useNavigate`, `useParams`, `useLocation`
  and `useSearchParams` with the react-router signatures, backed by `@inertiajs/react`.
  Navigation runs through real Inertia visits while the screens keep their original
  code. Route parameters travel as the `params` page prop.
- **Admin console writes go through the API.** The catalog screens (products,
  categories/teams, coupons, banners) call the controllers under
  `routes/web.php` → `app/Http/Controllers/Api/Admin/*` and reconcile with
  the canonical server rows; `localStorage` keeps console preferences, RBAC
  and the order snapshot client-side. Laravel provides routing, the §25.4
  server enforcement and the real data layer.

## Demo disclaimer

- No real payments are processed; **Cash on Delivery is the only live payment
  method** (bKash / Nagad / card appear as "gateway pending" until integrated).
- The catalog lives in the database: it resets by re-running
  `php artisan migrate --seed` or via the admin's "Restore demo catalog"
  (`POST /api/admin/catalog/reset`); order snapshots and console preferences
  stay browser-local.
- No shipped credentials exist: the first `/admin` visitor creates the owning
  Super Admin; every seeded database account has a random unpublished password.
