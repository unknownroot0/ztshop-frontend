<?php

use App\Http\Middleware\EnsureUserHasRole;
use Illuminate\Foundation\Application;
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

        // Admin RBAC guard — mirrors config/roles.php. Wire it to the admin
        // routes together with 'auth' once Laravel authentication is enabled.
        $middleware->alias([
            'role' => EnsureUserHasRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
