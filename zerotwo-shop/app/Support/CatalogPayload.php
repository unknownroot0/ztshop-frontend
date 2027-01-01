<?php

namespace App\Support;

use App\Models\Banner;
use App\Models\Coupon;
use App\Models\Review;
use App\Models\ShippingZone;

/**
 * The GET /api/catalog hydration payload (Phase 4). Shared by the catalog
 * endpoint and AdminCatalogController::resetDemo so a demo-catalog reset
 * returns the exact same shape the storefront boots from.
 */
final class CatalogPayload
{
    /** @return array<string, mixed> */
    public static function build(): array
    {
        return [
            'ok' => true,
            'categories' => \App\Models\Category::query()->orderBy('sort')->get()
                ->map(fn ($c) => ShopSerializer::category($c))->all(),
            'products' => \App\Models\Product::query()->with('category')->orderBy('id')->get()
                ->map(fn ($p) => ShopSerializer::product($p))->all(),
            'productLimits' => ShopSerializer::productLimits(\App\Models\ProductLimit::query()->with('product')->get()),
            'limits' => ShopSerializer::purchaseLimits(\App\Models\PurchaseLimit::current()),
            'coupons' => Coupon::query()->orderBy('id')->get()
                ->map(fn ($c) => ShopSerializer::coupon($c))->all(),
            'banners' => Banner::query()->orderBy('id')->get()
                ->map(fn ($b) => ShopSerializer::banner($b))->all(),
            'reviews' => Review::query()->with('product')->orderByDesc('id')->get()
                ->map(fn ($r) => ShopSerializer::review($r))->all(),
            'shipZones' => ShippingZone::query()->where('active', true)->orderBy('id')->get()
                ->map(fn ($z) => ShopSerializer::shipZone($z))->all(),
            'pricing' => Pricing::settings(),
            'currency' => config('shop.currency_symbol'),
        ];
    }
}
