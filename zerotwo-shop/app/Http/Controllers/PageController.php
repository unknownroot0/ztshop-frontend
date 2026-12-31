<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class PageController extends Controller
{
    /**
     * Render an Inertia page. Route parameters are always forwarded as the
     * `params` page prop — resources/js/lib/router.tsx (the react-router
     * compatibility shim) resolves useParams() from it.
     */
    private function render(string $page, Request $request, array $props = []): \Inertia\Response
    {
        return Inertia::render($page, $props + [
            'params' => $request->route()->parameters(),
        ]);
    }

    // ---- storefront ----

    public function home(Request $request): \Inertia\Response
    {
        return $this->render('Home', $request);
    }

    public function shop(Request $request): \Inertia\Response
    {
        return $this->render('Shop', $request);
    }

    public function product(Request $request): \Inertia\Response
    {
        return $this->render('ProductDetail', $request);
    }

    public function cart(Request $request): \Inertia\Response
    {
        return $this->render('Cart', $request);
    }

    public function checkout(Request $request): \Inertia\Response
    {
        return $this->render('Checkout', $request);
    }

    public function wishlist(Request $request): \Inertia\Response
    {
        return $this->render('Wishlist', $request);
    }

    public function trackOrder(Request $request): \Inertia\Response
    {
        return $this->render('TrackOrder', $request);
    }

    public function invoice(Request $request): \Inertia\Response
    {
        return $this->render('Invoice', $request);
    }

    public function about(Request $request): \Inertia\Response
    {
        return $this->render('About', $request);
    }

    public function contact(Request $request): \Inertia\Response
    {
        return $this->render('Contact', $request);
    }

    public function faq(Request $request): \Inertia\Response
    {
        return $this->render('FAQ', $request);
    }

    public function login(Request $request): \Inertia\Response
    {
        return $this->render('Login', $request);
    }

    public function register(Request $request): \Inertia\Response
    {
        return $this->render('Register', $request);
    }

    // ---- customer account ----

    public function accountDashboard(Request $request): \Inertia\Response
    {
        return $this->render('Account/Dashboard', $request);
    }

    public function accountProfile(Request $request): \Inertia\Response
    {
        return $this->render('Account/Profile', $request);
    }

    public function accountAddresses(Request $request): \Inertia\Response
    {
        return $this->render('Account/Addresses', $request);
    }

    public function accountOrders(Request $request): \Inertia\Response
    {
        return $this->render('Account/Orders', $request);
    }

    public function accountOrderDetail(Request $request): \Inertia\Response
    {
        return $this->render('Account/OrderDetail', $request);
    }

    public function accountWishlist(Request $request): \Inertia\Response
    {
        return $this->render('Account/Wishlist', $request);
    }

    public function accountReviews(Request $request): \Inertia\Response
    {
        return $this->render('Account/Reviews', $request);
    }

    public function accountPassword(Request $request): \Inertia\Response
    {
        return $this->render('Account/Password', $request);
    }

    // ---- admin console ----

    /**
     * Admin sign-in screen — public entry point. An authenticated admin who
     * already completed password setup goes straight to the console; one
     * still owing a password is sent to the forced setup screen.
     */
    public function adminLogin(Request $request): \Inertia\Response
    {
        $user = $request->user();

        if ($user && $user->role === 'admin') {
            return redirect()->to(
                $user->password_set_at === null ? '/admin/setup-password' : '/admin'
            );
        }

        return $this->render('Admin/Login', $request);
    }

    /**
     * Forced first-run password setup (password_set_at NULL) — the only page
     * an authenticated-but-not-ready admin can reach.
     */
    public function adminSetupPassword(Request $request): \Inertia\Response
    {
        $user = $request->user();

        if ($user && $user->role === 'admin' && $user->password_set_at !== null) {
            return redirect()->to('/admin');
        }

        return $this->render('Admin/SetupPassword', $request);
    }

    public function adminOverview(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Overview', $request);
    }

    public function adminProducts(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Products', $request);
    }

    public function adminCategories(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Categories', $request);
    }

    public function adminVariations(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Variations', $request);
    }

    public function adminInventory(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Inventory', $request);
    }

    public function adminLimits(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Limits', $request);
    }

    public function adminOrders(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Orders', $request);
    }

    public function adminCustomers(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Customers', $request);
    }

    public function adminCoupons(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Coupons', $request);
    }

    public function adminBanners(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Banners', $request);
    }

    public function adminReviews(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Reviews', $request);
    }

    public function adminNewsletter(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Newsletter', $request);
    }

    public function adminShipping(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Shipping', $request);
    }

    public function adminPayments(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Payments', $request);
    }

    public function adminSettings(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Settings', $request);
    }

    public function adminUsers(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Users', $request);
    }

    public function adminLogs(Request $request): \Inertia\Response
    {
        return $this->render('Admin/Logs', $request);
    }

    public function notFound(Request $request): \Inertia\Response
    {
        return $this->render('NotFound', $request);
    }
}
