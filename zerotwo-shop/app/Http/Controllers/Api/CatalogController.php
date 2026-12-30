<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\ShippingZone;
use App\Support\Pricing;
use App\Support\RulesContext;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** GET /api/catalog — storefront read-side (Phase 4 hydration source). */
class CatalogController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = \App\Models\Category::query()->orderBy('sort')->get()
            ->map(fn ($c) => ShopSerializer::category($c))->all();

        $products = \App\Models\Product::query()->with('category')->orderBy('id')->get()
            ->map(fn ($p) => ShopSerializer::product($p))->all();

        return response()->json([
            'ok' => true,
            'categories' => $categories,
            'products' => $products,
            'productLimits' => ShopSerializer::productLimits(\App\Models\ProductLimit::query()->with('product')->get()),
            'limits' => ShopSerializer::purchaseLimits(\App\Models\PurchaseLimit::current()),
            'banners' => Banner::query()->where('active', true)->get()->map(fn ($b) => ShopSerializer::banner($b))->all(),
            'shipZones' => ShippingZone::query()->where('active', true)->orderBy('id')->get()
                ->map(fn ($z) => ShopSerializer::shipZone($z))->all(),
            'pricing' => Pricing::settings(),
            'currency' => config('shop.currency_symbol'),
        ]);
    }
}
