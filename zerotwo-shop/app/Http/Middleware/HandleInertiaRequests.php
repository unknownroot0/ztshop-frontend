<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @see resources/views/app.blade.php
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version — Inertia busts the cache when it
     * changes (vite build writes public/build/manifest.json).
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Props shared with every Inertia page.
     *
     * The demo storefront keeps its own localStorage session, so `auth` stays
     * null until Laravel authentication is enabled; the client store can then
     * hydrate from these props instead of seeding itself.
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),

            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                    'adminRole' => $request->user()->admin_role,
                    'adminStatus' => $request->user()->admin_status,
                    'mustSetPassword' => $request->user()->role === 'admin'
                        && $request->user()->password_set_at === null,
                ] : null,
            ],

            /* First-run admin setup: true while no staff member has claimed a
               password yet (seeded state). The React console then shows the
               ADMIN_SETUP_TOKEN bootstrap screen instead of the login form. */
            // Eager (not lazy closures) — the client gates need these on EVERY visit.
            'needsBootstrap' => \App\Models\User::where('role', 'admin')
                ->whereNotNull('password_set_at')->doesntExist(),

            /* Super Admin emails for the first-run picker (public: no secrets). */
            'bootstrapEmails' => \App\Models\User::where('role', 'admin')
                ->where('admin_role', 'super_admin')->orderBy('id')->pluck('email')->all(),

            'setupTokenConfigured' => (string) config('shop.admin_setup_token') !== '',

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],

            // Server-side store configuration (pricing engine parity with the
            // client demo settings — see config/shop.php).
            'shop' => [
                'name' => config('shop.name'),
                'currency' => config('shop.currency'),
                'currencySymbol' => config('shop.currency_symbol'),
                'basePrice' => config('shop.base_price'),
                'oversizeSurcharge' => config('shop.pricing.surcharge_xxl'),
                'demoMode' => config('shop.demo_mode'),
            ],
        ];
    }
}
