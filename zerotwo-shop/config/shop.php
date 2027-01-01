<?php

/*
|--------------------------------------------------------------------------
| Store configuration — server-side source of truth for ZERO TWO SHOP
|--------------------------------------------------------------------------
|
| These values mirror the demonstration Settings model shipped with the
| storefront (resources/js/lib/data.ts → SEED_SETTINGS). The demo UI still
| runs on localStorage; once the catalog and checkout move to Eloquent,
| controllers read this config so the pricing engine stays consistent:
|
|   unit price = base price (৳1290)
|              + surcharge when size is XXL / XXXL (৳500, admin-configurable)
|              + player-version upcharge (৳900)
|              + name / number printing fees (৳150 each)
|
*/

return [
    'name' => env('APP_NAME', 'ZERO TWO SHOP'),
    'currency' => 'BDT',
    'currency_symbol' => '৳',

    // Jersey pricing engine.
    'base_price' => 1290,
    'jersey_sizes' => ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
    'pricing' => [
        'surcharge_xxl' => (int) env('SHOP_SURCHARGE_XXL', 500),
        'surcharge_xxxl' => (int) env('SHOP_SURCHARGE_XXXL', 500),
        'player_upcharge' => 900,
        'custom_name_fee' => 150,
        'custom_number_fee' => 150,
    ],

    'shipping' => [
        'dhaka' => 80,
        'outside' => 130,
        'free_over' => 4000,
    ],

    'payments' => [
        'cod' => true,
        'bkash' => true,
        'nagad' => true,
        'card' => true,
    ],

    'support' => [
        'phone' => '+880 1700-000000',
        'email' => 'support@zerotwoshop.com',
    ],

    'low_stock_threshold' => 20,

    'announcements' => [
        'FREE CUSTOM NAME & NUMBER PRINTING ON ALL ORDERS OVER ৳2,500',
        'NEW SEASON 25/26 CLUB KITS — IN STOCK NOW',
        'CASH ON DELIVERY AVAILABLE NATIONWIDE',
    ],

    // The storefront remains a front-end demonstration: no real payments,
    // authentication or order fulfilment until the API phase lands.
    'demo_mode' => (bool) env('SHOP_DEMO_MODE', true),

    /*
    |------------------------------------------------------------------
    | First-run admin setup token (hosting readiness)
    |------------------------------------------------------------------
    | The first time someone opens /admin, the owning Super Admin must
    | prove server access by entering this token (from .env) before they
    | can claim a real password — WordPress install.php semantics without
    | the "open to the whole internet" footgun. Set a long random value:
    |
    |   php artisan tinker --execute="echo bin2hex(random_bytes(20));"
    |
    | Leaving it empty disables the bootstrap endpoint entirely.
    */
    'admin_setup_token' => env('ADMIN_SETUP_TOKEN'),
];
