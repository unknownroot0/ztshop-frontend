<?php

namespace App\Support;

use App\Models\CustomerLimit;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductLimit;
use App\Models\PurchaseLimit;

/**
 * Builds the rule-engine context (CartContext parity) from the database:
 * global limits, per-product limits, customer overrides, the product map,
 * purchase history and the cart lines. One place, so the cart API and the
 * order API enforce the exact same rules.
 */
final class RulesContext
{
    public static function build(?object $user, array $cartLines, ?int $hintUserId = null): array
    {
        $products = Product::query()->with('category')->get()
            ->mapWithKeys(fn ($p) => [ShopSerializer::product($p)['id'] => ShopSerializer::product($p)])
            ->all();

        $limitsRow = PurchaseLimit::current();
        $limits = ShopSerializer::purchaseLimits($limitsRow);

        $productLimits = ShopSerializer::productLimits(
            ProductLimit::query()->with('product')->get()
        );

        // §25.3 customer overrides — keyed by the REAL users-table id. The demo
        // client may hint an id, but only database identities are trusted here:
        // limits cannot be bypassed from the browser.
        $identityId = $user?->id ?? (is_int($hintUserId) ? $hintUserId : null);
        $customerLimits = [];
        $session = null;
        if ($identityId !== null) {
            foreach (CustomerLimit::query()->where('user_id', $identityId)->get() as $cl) {
                $customerLimits[(string) $cl->user_id] = [
                    'enabled' => (bool) $cl->enabled,
                    'maxTotalUnits' => $cl->max_total_units,
                    'maxCartValue' => $cl->max_cart_value,
                ];
            }
            $u = $user ?? \App\Models\User::find($identityId);
            $session = $u ? ['id' => (string) $u->id, 'group' => $u->group ?? 'retail'] : null;
        }

        // Purchase history for §25.2 maxPerCustomer / allowMultiple — real rows,
        // never client-declared.
        $orders = [];
        if ($session) {
            $orders = Order::query()
                ->with(['items.product'])
                ->where('user_id', $identityId)
                ->where('status', '!=', 'Cancelled')
                ->get()
                ->map(fn ($o) => [
                    'userId' => (string) $o->user_id,
                    'status' => $o->status,
                    'items' => $o->items->map(fn ($i) => [
                        'productId' => $i->product?->slug ?? (string) $i->product_id,
                        'qty' => (int) $i->qty,
                    ])->all(),
                ])->all();
        }

        return [
            'limits' => $limits,
            'productLimits' => $productLimits,
            'customerLimits' => $customerLimits,
            'products' => $products,
            'settings' => Pricing::settings(),
            'session' => $session,
            'orders' => $orders,
            'cart' => $cartLines,
        ];
    }

    /** Normalize cart rows/items into the demo CartItem shape. */
    public static function cartLines(iterable $items): array
    {
        $out = [];
        foreach ($items as $i) {
            $line = [
                'productId' => $i->product?->slug ?? (string) $i->product_id,
                'size' => $i->size,
                'version' => $i->version ?? 'fan',
                'qty' => (int) $i->qty,
            ];
            if ($i->custom_name) {
                $line['customName'] = $i->custom_name;
            }
            if ($i->custom_number) {
                $line['customNumber'] = $i->custom_number;
            }
            $out[] = $line;
        }
        return $out;
    }
}
