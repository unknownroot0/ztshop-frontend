<?php

/*
|--------------------------------------------------------------------------
| Admin RBAC matrix — parity with the demo console
|--------------------------------------------------------------------------
|
| Mirrors ADMIN_ROLES / ROLE_PERMISSIONS from resources/js/lib/data.ts so the
| 7 demo roles (Super Admin … Viewer) translate 1:1 onto Laravel guards.
| Once Laravel authentication is enabled, protect the admin routes with:
|
|   Route::middleware(['auth', 'role'])->group(...);          // any admin
|   Route::middleware(['auth', 'role:super_admin,store_manager'])->group(...);
|
| and the client-side matrix can be replaced by HandleInertiaRequests
| sharing the resolved permissions with the React console.
*/

return [
    'roles' => [
        'super_admin' => [
            'label' => 'Super Admin',
            'sections' => ['overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers', 'coupons', 'banners', 'reviews', 'newsletter', 'shipping', 'payments', 'settings', 'users', 'logs', 'backups'],
        ],
        'store_manager' => [
            'label' => 'Store Manager',
            'sections' => ['overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers', 'coupons', 'shipping', 'payments', 'settings', 'logs', 'backups'],
        ],
        'product_manager' => [
            'label' => 'Product Manager',
            'sections' => ['overview', 'products', 'categories', 'variations', 'inventory', 'logs'],
        ],
        'order_manager' => [
            'label' => 'Order Manager',
            'sections' => ['overview', 'orders', 'customers', 'shipping', 'logs'],
        ],
        'content_editor' => [
            'label' => 'Content Editor',
            'sections' => ['overview', 'banners', 'reviews', 'newsletter', 'logs'],
        ],
        'support_agent' => [
            'label' => 'Support Agent',
            'sections' => ['overview', 'orders', 'customers', 'reviews', 'logs'],
        ],
        'viewer' => [
            'label' => 'Viewer',
            'sections' => ['overview'],
        ],
    ],

    'sections' => [
        'overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders',
        'customers', 'coupons', 'banners', 'reviews', 'newsletter', 'shipping',
        'payments', 'settings', 'users', 'logs', 'backups',
    ],
];
