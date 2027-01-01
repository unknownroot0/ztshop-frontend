<?php

use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureStaffReady;
use Illuminate\Foundation\Application;
use Illuminate\Auth\Middleware\Authenticate;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Zero-touch database bootstrap (WordPress-style): runs before any
        // session/auth/DB-backed middleware, auto-installs tables + default
        // data on the first successful connection and preserves all data
        // afterwards. Bad credentials render a branded setup screen (503)
        // instead of a stack trace.
        $middleware->prepend(\App\Http\Middleware\EnsureDatabaseInstalled::class);

        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);

        // Admin guards — RBAC matrix (config/roles.php) + the forced
        // first-run password gate. Applied to /admin pages and /api/admin.
        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'staff.ready' => EnsureStaffReady::class,
        ]);

        // Unauthenticated /admin requests must land on the admin sign-in
        // screen (not the storefront /login page); API calls get 401 JSON.
        Authenticate::redirectUsing(function ($request) {
            if ($request->expectsJson()) {
                return null; // AuthenticationException → 401 JSON
            }

            return str_starts_with($request->getRequestUri(), '/admin') || str_starts_with($request->getRequestUri(), '/api/admin')
                ? '/admin/login'
                : route('login', absolute: false);
        });
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
