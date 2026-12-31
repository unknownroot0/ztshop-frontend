<?php

namespace App\Support;

use App\Models\Product;
use App\Models\PurchaseLimit;
use App\Models\ProductLimit as ProductLimitModel;

/**
 * Serializes Eloquent rows into the demo client shapes (resources/js/lib/
 * types.ts) so the storefront can hydrate from the API without any shape
 * changes. Demo product identity = slug (data.ts seeds use slugs as ids).
 */
final class ShopSerializer
{
    public static function category($c): array
    {
        return [
            'slug' => $c->slug,
            'name' => $c->name,
            'kind' => $c->kind,
            'tagline' => $c->tagline,
        ];
    }

    public static function product(Product $p): array
    {
        $out = [
            'id' => $p->slug,
            'slug' => $p->slug,
            'name' => $p->name,
            'team' => $p->team,
            'category' => $p->category?->kind ?? 'club',
            'league' => $p->league ?? '',
            'type' => $p->type ?? 'item',
            'basePrice' => (int) $p->base_price,
            'isJersey' => (bool) $p->is_jersey,
            'kit' => $p->kit ?? ['primary' => '#111827', 'secondary' => '#f3f4f6', 'pattern' => 'plain'],
            'sizes' => $p->sizes ?? [],
            'rating' => (float) $p->rating,
            'reviews' => (int) $p->reviews_count,
            'stock' => (int) $p->stock,
            'desc' => $p->description ?? '',
        ];
        if ($p->badge) {
            $out['badge'] = $p->badge;
        }
        if ($p->featured) {
            $out['featured'] = true;
        }
        if ($p->trending) {
            $out['trending'] = true;
        }
        if ($p->season) {
            $out['season'] = $p->season;
        }
        if ((int) $p->discount_pct > 0) {
            $out['discountPct'] = (int) $p->discount_pct;
        }
        if ($p->size_stock) {
            $out['sizeStock'] = $p->size_stock;
        }
        if (!empty($p->images)) {
            $out['images'] = $p->images;
        }
        return $out;
    }

    /** §25.1 global limits → demo PurchaseLimitsConfig. */
    public static function purchaseLimits(PurchaseLimit $row): array
    {
        $groups = $row->group_limits ?? [];
        $base = ['maxTotalUnits' => null, 'maxCartValue' => null];
        return [
            'enabled' => (bool) $row->enabled,
            'appliesTo' => $row->applies_to,
            'maxDistinctProducts' => $row->max_distinct_products,
            'maxTotalUnits' => $row->max_total_units,
            'maxCartValue' => $row->max_cart_value,
            'minCartQty' => $row->min_cart_qty,
            'guestCheckoutEnabled' => (bool) $row->guest_checkout_enabled,
            'guestMaxCartValue' => $row->guest_max_cart_value,
            'groupLimits' => [
                'retail' => $groups['retail'] ?? $base,
                'wholesale' => $groups['wholesale'] ?? $base,
                'vip' => $groups['vip'] ?? $base,
            ],
        ];
    }

    /** §25.2 per-product limits → demo Record<slug, ProductLimit>. */
    public static function productLimits($rows): array
    {
        $out = [];
        foreach ($rows as $pl) {
            /** @var ProductLimitModel $pl */
            $out[$pl->product->slug ?? $pl->product_id] = [
                'min' => (int) $pl->min,
                'maxPerOrder' => $pl->max_per_order,
                'maxPerCustomer' => $pl->max_per_customer,
                'allowMultiple' => (bool) $pl->allow_multiple,
                'enabled' => (bool) $pl->enabled,
            ];
        }
        return $out;
    }

    /** Demo Coupon shape (id = code for the API phase). */
    public static function coupon($c): array
    {
        return [
            'id' => 'c' . $c->id,
            'code' => $c->code,
            'kind' => $c->kind,
            'value' => (int) $c->value,
            'minOrder' => (int) $c->min_order,
            'active' => (bool) $c->active,
            'uses' => (int) $c->uses,
        ];
    }

    /** Demo ShipZone shape (id = 'z' + pk). */
    public static function shipZone($z): array
    {
        return [
            'id' => 'z' . $z->id,
            'zone' => $z->zone,
            'areas' => $z->areas,
            'fee' => (int) $z->fee,
            'time' => $z->time ?? '',
            'courier' => $z->courier ?? '',
            'active' => (bool) $z->active,
        ];
    }

    /** Demo Banner shape (id = 'b' + pk). */
    public static function banner($b): array
    {
        $out = [
            'id' => 'b' . $b->id,
            'slot' => $b->slot,
            'title' => $b->title,
            'active' => (bool) $b->active,
        ];
        if ($b->subtitle) {
            $out['subtitle'] = $b->subtitle;
        }
        if ($b->image) {
            $out['image'] = $b->image;
        }
        if ($b->link) {
            $out['link'] = $b->link;
        }
        return $out;
    }

    /** Demo Review shape (id = 'r' + pk; date is Y-m-d like lib/data.ts seeds). */
    public static function review($r): array
    {
        $out = [
            'id' => 'r' . $r->id,
            'productId' => $r->product->slug ?? (string) $r->product_id,
            'name' => $r->name,
            'rating' => (int) $r->rating,
            'title' => $r->title ?? '',
            'body' => $r->body ?? '',
            'date' => $r->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'verified' => (bool) $r->verified,
        ];
        return $out;
    }

    /** Demo Order shape (id = order number, timeline preserved). */
    public static function order($o): array
    {
        $out = [
            'id' => $o->number,
            'userId' => $o->user_id ? (string) $o->user_id : null,
            'email' => $o->email,
            'items' => $o->items->map(fn ($i) => array_filter([
                'productId' => $i->product?->slug ?? (string) $i->product_id,
                'name' => $i->name,
                'team' => $i->team ?? '',
                'size' => $i->size,
                'version' => $i->version,
                'qty' => (int) $i->qty,
                'unit' => (int) $i->unit_price,
                'customName' => $i->custom_name,
                'customNumber' => $i->custom_number,
            ], fn ($v) => $v !== null))->values()->all(),
            'subtotal' => (int) $o->subtotal,
            'discount' => (int) $o->discount,
            'shipping' => (int) $o->shipping,
            'total' => (int) $o->total,
            'address' => $o->address,
            'payment' => $o->payment,
            'status' => $o->status,
            'timeline' => $o->timeline ?? [],
            'createdAt' => $o->created_at?->toISOString() ?? now()->toISOString(),
        ];
        if ($o->coupon) {
            $out['coupon'] = $o->coupon;
        }
        if ($o->user_id) {
            $out['userId'] = (string) $o->user_id;
        } else {
            unset($out['userId']);
        }
        $meta = $o->address['meta'] ?? null;
        if ($meta) {
            unset($out['address']['meta']);
        }
        foreach (['notes' => $o->notes, 'zone' => $o->zone, 'invoiceNo' => $o->invoice_no] as $k => $v) {
            if ($v) {
                $out[$k] = $v;
            }
        }
        return $out;
    }
}
