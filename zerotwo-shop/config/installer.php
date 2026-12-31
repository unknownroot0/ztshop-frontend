<?php

/*
 * Zero-touch database bootstrap (WordPress-style auto-install).
 *
 * On the first successful connection to the database configured in .env the
 * application runs the Laravel migrations (all tables, relationships and
 * indexes) and seeds the default data. Every later connection detects the
 * existing installation and preserves all data untouched. No manual
 * `migrate`, no SQL imports.
 */
return [
    // Master switch. Set SHOP_AUTO_INSTALL=false to fall back to explicit
    // `php artisan migrate --seed` (or `php artisan db:auto-init`).
    'enabled' => env('SHOP_AUTO_INSTALL', true),

    // WordPress behaviour: when the target database does not exist yet,
    // attempt to CREATE it from the .env credentials (MySQL/MariaDB and
    // PostgreSQL). sqlite database files are always created automatically.
    // Requires a database user with creation privileges — on managed hosts
    // where you create the database in a control panel, the credentials
    // user usually still owns it and this is a harmless no-op.
    'auto_create_database' => env('SHOP_AUTO_CREATE_DATABASE', true),

    // Seconds a concurrent worker waits on the install lock before failing.
    'lock_timeout' => (int) env('SHOP_INSTALL_LOCK_TIMEOUT', 30),
];
