<?php

use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\ClientInfoController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\Admin\AdminBannerController;
use App\Http\Controllers\Api\Admin\AdminCatalogController;
use App\Http\Controllers\Api\Admin\AdminCouponController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\Auth\AuthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Storefront API (Phase 4 real data layer) — session-based JSON endpoints.
| Same 'web' middleware group → sessions, CSRF and cookies work with the
| Inertia frontend; the §25.4 rules engine enforces all cart limits here.
|--------------------------------------------------------------------------
*/

Route::prefix('api')->name('api.')->group(function () {
    Route::get('/catalog', [CatalogController::class, 'index'])->name('catalog');
    Route::get('/client-info', [ClientInfoController::class, 'show'])->name('client-info');

    Route::get('/cart', [CartController::class, 'show'])->name('cart.show');
    Route::post('/cart/items', [CartController::class, 'add'])->name('cart.add');
    Route::patch('/cart/items/{id}', [CartController::class, 'update'])->name('cart.update');
    Route::delete('/cart/items/{id}', [CartController::class, 'remove'])->name('cart.remove');
    Route::post('/cart/clear', [CartController::class, 'clear'])->name('cart.clear');
    Route::post('/cart/validate', [CartController::class, 'validate'])->name('cart.validate');

    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::post('/orders', [OrderController::class, 'store'])->name('orders.store');
    Route::get('/orders/{number}', [OrderController::class, 'show'])->where('number', '[A-Z0-9\-]+')->name('orders.show');

    Route::post('/reviews', [ReviewController::class, 'store'])->name('reviews.store');
    Route::delete('/reviews/{id}', [ReviewController::class, 'destroy'])->where('id', '[A-Za-z0-9\-]+')->name('reviews.destroy');
});

/*
|--------------------------------------------------------------------------
| Auth API — real session authentication for the admin console.
| login/logout/bootstrap are public (bootstrap additionally gated by
| ADMIN_SETUP_TOKEN server-side); everything else requires a session.
|--------------------------------------------------------------------------
*/

Route::prefix('api/auth')->name('api.auth.')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->name('login');
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::post('/bootstrap', [AuthController::class, 'bootstrap'])->name('bootstrap');
    Route::get('/bootstrap-emails', [AuthController::class, 'bootstrapEmails'])->name('bootstrap-emails');

    Route::middleware('auth')->group(function () {
        Route::post('/password', [AuthController::class, 'setOwnPassword'])->name('password');

        Route::middleware('role:super_admin')->group(function () {
            Route::get('/staff', [AuthController::class, 'staff'])->name('staff');
            Route::post('/staff/{id}/password', [AuthController::class, 'setStaffPassword'])
                ->where('id', '[0-9]+')->name('staff.password');
        });
    });
});

/*
|--------------------------------------------------------------------------
| Admin API (Phase 4 CRUD) — now server-guarded: an authenticated, active
| admin who has completed password setup ('staff.ready') and passes the
| RBAC matrix ('role', config/roles.php). The console is no longer open.
|--------------------------------------------------------------------------
*/

Route::prefix('api/admin')->name('api.admin.')->middleware(['auth', 'staff.ready', 'role'])->group(function () {
    Route::post('/catalog/reset', [AdminCatalogController::class, 'resetDemo'])->name('catalog.reset');
    Route::post('/catalog/rename-team', [AdminCatalogController::class, 'renameTeam'])->name('catalog.rename-team');

    Route::post('/products', [AdminCatalogController::class, 'store'])->name('products.store');
    Route::patch('/products/{slug}', [AdminCatalogController::class, 'update'])->where('slug', '[A-Za-z0-9\-]+')->name('products.update');
    Route::delete('/products/{slug}', [AdminCatalogController::class, 'destroy'])->where('slug', '[A-Za-z0-9\-]+')->name('products.destroy');

    Route::post('/coupons', [AdminCouponController::class, 'store'])->name('coupons.store');
    Route::patch('/coupons/{code}', [AdminCouponController::class, 'update'])->where('code', '[A-Za-z0-9\-]+')->name('coupons.update');
    Route::delete('/coupons/{code}', [AdminCouponController::class, 'destroy'])->where('code', '[A-Za-z0-9\-]+')->name('coupons.destroy');

    Route::post('/banners', [AdminBannerController::class, 'store'])->name('banners.store');
    Route::patch('/banners/{id}', [AdminBannerController::class, 'update'])->where('id', '[0-9]+')->name('banners.update');
    Route::delete('/banners/{id}', [AdminBannerController::class, 'destroy'])->where('id', '[0-9]+')->name('banners.destroy');
});

/*
|--------------------------------------------------------------------------
| Storefront — every URL is an Inertia page served from resources/js/Pages
|--------------------------------------------------------------------------
*/

Route::get('/', [PageController::class, 'home'])->name('home');
Route::get('/shop', [PageController::class, 'shop'])->name('shop');
Route::get('/shop/{category}', [PageController::class, 'shop'])->name('shop.category');
Route::get('/product/{slug}', [PageController::class, 'product'])->name('product.show');
Route::get('/cart', [PageController::class, 'cart'])->name('cart');
Route::get('/checkout', [PageController::class, 'checkout'])->name('checkout');
Route::get('/wishlist', [PageController::class, 'wishlist'])->name('wishlist');
Route::get('/track-order', [PageController::class, 'trackOrder'])->name('track-order');
Route::get('/invoice/{id}', [PageController::class, 'invoice'])->name('invoice.show');
Route::get('/about', [PageController::class, 'about'])->name('about');
Route::get('/contact', [PageController::class, 'contact'])->name('contact');
Route::get('/faq', [PageController::class, 'faq'])->name('faq');
Route::get('/login', [PageController::class, 'login'])->name('login');
Route::get('/register', [PageController::class, 'register'])->name('register');

/*
|--------------------------------------------------------------------------
| Customer account — the demo session lives on the client for now; protect
| with ->middleware('auth') when Laravel authentication is enabled
|--------------------------------------------------------------------------
*/

Route::prefix('account')->name('account.')->group(function () {
    Route::get('/', [PageController::class, 'accountDashboard'])->name('dashboard');
    Route::get('/profile', [PageController::class, 'accountProfile'])->name('profile');
    Route::get('/addresses', [PageController::class, 'accountAddresses'])->name('addresses');
    Route::get('/orders', [PageController::class, 'accountOrders'])->name('orders');
    Route::get('/orders/{id}', [PageController::class, 'accountOrderDetail'])->name('orders.show');
    Route::get('/wishlist', [PageController::class, 'accountWishlist'])->name('wishlist');
    Route::get('/reviews', [PageController::class, 'accountReviews'])->name('reviews');
    Route::get('/password', [PageController::class, 'accountPassword'])->name('password');
});

/*
|--------------------------------------------------------------------------
| Admin console — real guards. /admin/login and /admin/setup-password are
| public (they ARE the entry points); every other page requires an
| authenticated admin whose password is claimed and whose role passes the
| config/roles.php matrix. Servers enforce; the React gates mirror.
|--------------------------------------------------------------------------
*/

Route::get('/admin/login', [PageController::class, 'adminLogin'])->name('admin.login');
Route::get('/admin/setup-password', [PageController::class, 'adminSetupPassword'])->name('admin.setup-password');

Route::prefix('admin')->name('admin.')->middleware(['auth', 'staff.ready', 'role'])->group(function () {
    Route::get('/', [PageController::class, 'adminOverview'])->name('overview');
    Route::get('/products', [PageController::class, 'adminProducts'])->name('products');
    Route::get('/categories', [PageController::class, 'adminCategories'])->name('categories');
    Route::get('/variations', [PageController::class, 'adminVariations'])->name('variations');
    Route::get('/inventory', [PageController::class, 'adminInventory'])->name('inventory');
    Route::get('/limits', [PageController::class, 'adminLimits'])->name('limits');
    Route::get('/orders', [PageController::class, 'adminOrders'])->name('orders');
    Route::get('/customers', [PageController::class, 'adminCustomers'])->name('customers');
    Route::get('/coupons', [PageController::class, 'adminCoupons'])->name('coupons');
    Route::get('/banners', [PageController::class, 'adminBanners'])->name('banners');
    Route::get('/reviews', [PageController::class, 'adminReviews'])->name('reviews');
    Route::get('/newsletter', [PageController::class, 'adminNewsletter'])->name('newsletter');
    Route::get('/shipping', [PageController::class, 'adminShipping'])->name('shipping');
    Route::get('/payments', [PageController::class, 'adminPayments'])->name('payments');
    Route::get('/settings', [PageController::class, 'adminSettings'])->name('settings');
    Route::get('/users', [PageController::class, 'adminUsers'])->name('users');
    Route::get('/logs', [PageController::class, 'adminLogs'])->name('logs');
});

Route::fallback([PageController::class, 'notFound']);
