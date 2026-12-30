<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ShippingZone;
use App\Services\CartRules;
use App\Support\Pricing;
use App\Support\RulesContext;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Order placement (Phase 4) — the authoritative checkout gate:
 * the ported §25.4 rules engine validates the cart against DATABASE limits,
 * products and purchase history before an order row is written. A tampered
 * client cannot bypass quantity / value / per-product caps.
 */
class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = Order::query()->with(['items.product'])->orderByDesc('id')->limit(100)->get();
        if ($request->user()) {
            $orders = Order::query()->with(['items.product'])->where('user_id', $request->user()->id)
                ->orderByDesc('id')->get();
        }

        return response()->json(['ok' => true, 'orders' => $orders->map(fn ($o) => ShopSerializer::order($o))->all()]);
    }

    public function show(string $number): JsonResponse
    {
        $order = Order::query()->with(['items.product'])->where('number', $number)->first();
        if (!$order) {
            return response()->json(['ok' => false, 'error' => 'Order not found.'], 404);
        }

        return response()->json(['ok' => true, 'order' => ShopSerializer::order($order)]);
    }

    /** POST /api/orders — server-enforced checkout. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => 'required|email',
            'items' => 'required|array|min:1',
            'items.*.productId' => 'required|string',
            'items.*.size' => 'nullable|string|max:8',
            'items.*.version' => 'nullable|string|in:fan,player',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.customName' => 'nullable|string|max:20',
            'items.*.customNumber' => 'nullable|string|max:4',
            'address' => 'required|array',
            'address.name' => 'required|string|max:80',
            'address.phone' => 'required|string|max:20',
            'address.line1' => 'required|string|max:200',
            'address.area' => 'required|string|max:80',
            'address.city' => 'required|string|max:80',
            'address.postcode' => 'nullable|string|max:12',
            'payment' => 'required|string|max:24',
            'coupon' => 'nullable|string|max:24',
            'notes' => 'nullable|string|max:500',
            'zone' => 'nullable|string|max:80',
        ]);

        $settings = Pricing::settings();
        $lines = $this->normalizeLines($data['items']);
        $productIds = array_column($lines, 'productId');
        $missing = array_filter($productIds, fn ($slug) => !Product::query()->where('slug', $slug)->exists());
        if ($missing) {
            return response()->json(['ok' => false, 'error' => 'Some products are no longer available.', 'violations' => []], 422);
        }

        /* ---- §25.4 authoritative validation (database limits & history) ---- */
        $ctx = RulesContext::build($request->user(), $lines);
        $verdict = CartRules::validateCart($ctx);
        if (!$verdict['ok']) {
            return response()->json(['ok' => false, 'error' => $verdict['violations'][0]['message'], 'violations' => $verdict['violations']], 422);
        }

        /* ---- pricing parity with the demo checkout (utils.ts + Checkout.tsx) ---- */
        $products = $ctx['products'];
        $subtotal = 0;
        foreach ($lines as $l) {
            $p = $products[$l['productId']];
            $subtotal += Pricing::lineTotal($p, $l['size'], $l['version'], $l['qty'], $l['customName'] ?? null, $l['customNumber'] ?? null, $settings);
        }

        /* ---- coupon (re-validated server-side, demo message parity) ---- */
        $coupon = null;
        $discount = 0;
        if (!empty($data['coupon'])) {
            $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [mb_strtoupper(trim($data['coupon']))])->first();
            if (!$coupon || !$coupon->active) {
                return response()->json(['ok' => false, 'error' => 'Invalid or expired code.', 'violations' => []], 422);
            }
            if ($subtotal < (int) $coupon->min_order) {
                return response()->json(['ok' => false, 'error' => sprintf('Minimum order ৳%s required.', number_format((int) $coupon->min_order)), 'violations' => []], 422);
            }
            $discount = $coupon->kind === 'percent'
                ? (int) round($subtotal * $coupon->value / 100)
                : ($coupon->kind === 'fixed' ? (int) $coupon->value : 0);
        }

        /* ---- shipping: chosen zone fee (demo Checkout.tsx parity) ---- */
        $zoneModel = $data['zone'] ? ShippingZone::query()->where('zone', $data['zone'])->where('active', true)->first() : null;
        $shipping = $coupon && $coupon->kind === 'shipping'
            ? 0
            : (int) ($zoneModel?->fee ?? config('shop.shipping.dhaka'));
        $total = max(0, $subtotal - $discount) + $shipping;

        /* ---- persist: order + items + stock + coupon use ---- */
        $order = DB::transaction(function () use ($data, $lines, $products, $settings, $subtotal, $discount, $shipping, $total, $coupon, $zoneModel, $request) {
            $number = $this->nextOrderNumber();
            $order = Order::create([
                'number' => $number,
                'user_id' => $request->user()?->id,
                'email' => $data['email'],
                'status' => 'Pending',
                'subtotal' => $subtotal,
                'discount' => $discount,
                'shipping' => $shipping,
                'total' => $total,
                'coupon' => $coupon?->code,
                'address' => [
                    'name' => $data['address']['name'],
                    'phone' => $data['address']['phone'],
                    'line1' => $data['address']['line1'],
                    'area' => $data['address']['area'],
                    'city' => $data['address']['city'],
                    'postcode' => $data['address']['postcode'] ?? '',
                ],
                'payment' => $this->paymentLabel($data['payment']),
                'timeline' => [['status' => 'Placed', 'ts' => now()->toISOString()]],
                'notes' => $data['notes'] ?? null,
                'zone' => $zoneModel?->zone ?? ($data['zone'] ?? null),
                'invoice_no' => 'ZT-INV-' . preg_replace('/\D/', '', $number),
            ]);

            foreach ($lines as $l) {
                $p = $products[$l['productId']];
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $this->productIdBySlug($l['productId']),
                    'name' => $p['name'],
                    'team' => $p['team'],
                    'size' => $l['size'],
                    'version' => $l['version'] ?? 'fan',
                    'qty' => $l['qty'],
                    'unit_price' => Pricing::lineTotal($p, $l['size'], $l['version'], 1, $l['customName'] ?? null, $l['customNumber'] ?? null, $settings),
                    'custom_name' => $l['customName'] ?? null,
                    'custom_number' => $l['customNumber'] ?? null,
                ]);
                // stock decrement (demo parity — placeOrder decrements too)
                Product::query()->where('slug', $l['productId'])
                    ->where('stock', '>', 0)
                    ->decrement('stock', min($l['qty'], 65535));
            }

            if ($coupon) {
                $coupon->increment('uses');
            }

            return $order->load(['items.product']);
        });

        return response()->json(['ok' => true, 'order' => ShopSerializer::order($order)], 201);
    }

    private function normalizeLines(array $items): array
    {
        $out = [];
        foreach ($items as $i) {
            $line = [
                'productId' => (string) $i['productId'],
                'size' => $i['size'] ?? null,
                'version' => in_array($i['version'] ?? 'fan', ['fan', 'player'], true) ? $i['version'] : 'fan',
                'qty' => max(1, (int) $i['qty']),
            ];
            if (!empty($i['customName'])) {
                $line['customName'] = mb_substr((string) $i['customName'], 0, 20);
            }
            if (!empty($i['customNumber'])) {
                $line['customNumber'] = mb_substr((string) $i['customNumber'], 0, 4);
            }
            $out[] = $line;
        }
        return $out;
    }

    private function productIdBySlug(string $slug): ?int
    {
        return Product::query()->where('slug', $slug)->value('id');
    }

    /** Demo id sequence parity: ZT-10432 onwards (store.tsx nextOrderId). */
    private function nextOrderNumber(): string
    {
        $max = (int) Order::query()->selectRaw('COALESCE(MAX(CAST(SUBSTR(number, 4) AS INTEGER)), 10431) as m')->value('m');
        do {
            $max += 1;
            $number = 'ZT-' . $max;
        } while (Order::query()->where('number', $number)->exists());

        return $number;
    }

    private function paymentLabel(string $payment): string
    {
        return match ($payment) {
            'cod' => 'Cash on Delivery',
            'bkash' => 'bKash',
            'nagad' => 'Nagad',
            'card' => 'Card (Demo)',
            default => $payment,
        };
    }
}
