<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * §25.1 — global cart limits (singleton row). Serialized to the demo
 * PurchaseLimitsConfig shape by ShopSerializer so the storefront and the
 * server-side rules engine agree on the same override chain.
 */
class PurchaseLimit extends Model
{
    protected $fillable = [
        'enabled',
        'applies_to',
        'max_distinct_products',
        'max_total_units',
        'max_cart_value',
        'min_cart_qty',
        'guest_checkout_enabled',
        'guest_max_cart_value',
        'group_limits',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'guest_checkout_enabled' => 'boolean',
            'max_distinct_products' => 'integer',
            'max_total_units' => 'integer',
            'max_cart_value' => 'integer',
            'min_cart_qty' => 'integer',
            'guest_max_cart_value' => 'integer',
            'group_limits' => 'array',
        ];
    }

    /** The single active configuration row (created by the seeder). */
    public static function current(): self
    {
        return static::query()->firstOrFail();
    }
}
