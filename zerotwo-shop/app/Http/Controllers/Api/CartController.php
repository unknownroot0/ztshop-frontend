<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Services\CartRules;
use App\Support\RulesContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Server-side cart (Phase 4). The storefront keeps its client-side checks as
 * instant feedback; this controller is the authoritative enforcement point —
 * add/update are clamped by the ported §25.4 rules engine against the
 * database limits, and /validate returns the server verdict for the cart UI.
 */
class CartController extends Controller
{
    public const COOKIE = 'zt_cart_token';

    public function show(Request $request): JsonResponse
    {
        [$cart, $token] = $this->resolve($request);
        $lines = RulesContext::cartLines($cart->items()->with('product')->get());

        return response()->json(['ok' => true, 'cart' => $lines, 'token' => $token])
            ->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    /** POST /api/cart/items — enforced add (AddResult parity with the demo store). */
    public function add(Request $request): JsonResponse
    {
        $data = $request->validate([
            'productId' => 'required|string',
            'size' => 'nullable|string|max:8',
            'version' => 'nullable|string|in:fan,player',
            'qty' => 'required|integer|min:1',
            'customName' => 'nullable|string|max:20',
            'customNumber' => 'nullable|string|max:4',
        ]);

        [$cart, $token] = $this->resolve($request);
        $product = \App\Models\Product::query()->where('slug', $data['productId'])->first();
        if (!$product) {
            return response()->json(['ok' => false, 'added' => 0, 'maxAddable' => 0, 'message' => 'Product not available.'], 422);
        }

        $items = $cart->items()->with('product')->get();
        $ctx = RulesContext::build($request->user(), RulesContext::cartLines($items));
        $p = $ctx['products'][$data['productId']] ?? null;
        if (!$p) {
            return response()->json(['ok' => false, 'added' => 0, 'maxAddable' => 0, 'message' => 'Product not available.'], 422);
        }

        $max = CartRules::maxAddableForProduct($p, $ctx);
        $qty = (int) $data['qty'];
        if ($max !== null && $qty > $max) {
            $qty = max(0, $max);
        }
        if ($qty === 0) {
            $pl = $ctx['productLimits'][$data['productId']] ?? null;
            $inCart = collect($ctx['cart'])->where('productId', $data['productId'])->sum('qty');
            $message = ($pl && $pl['enabled'] && !$pl['allowMultiple'])
                ? "{$p['name']} is limited to one purchase per customer — you already ordered it."
                : ((int) $p['stock'] <= 0
                    ? "{$p['name']} is out of stock."
                    : "Maximum " . ($max === 0 ? ($pl['maxPerOrder'] ?? 0) : $max) . " units allowed for {$p['name']}. You have already added {$inCart}.");
            return response()->json(['ok' => false, 'added' => 0, 'maxAddable' => $max ?? 0, 'message' => $message], 422);
        }

        // merge onto an existing identical line (demo line identity)
        $existing = $items->first(fn ($i) => $i->product_id === $product->id
            && $i->size === ($data['size'] ?? null)
            && ($i->version ?? 'fan') === ($data['version'] ?? 'fan')
            && $i->custom_name === ($data['customName'] ?? null)
            && $i->custom_number === ($data['customNumber'] ?? null));
        if ($existing) {
            $existing->qty = min(65535, $existing->qty + $qty);
            $existing->save();
        } else {
            CartItem::create([
                'cart_id' => $cart->id,
                'product_id' => $product->id,
                'size' => $data['size'] ?? null,
                'version' => $data['version'] ?? 'fan',
                'qty' => $qty,
                'custom_name' => $data['customName'] ?? null,
                'custom_number' => $data['customNumber'] ?? null,
            ]);
        }

        return response()->json(['ok' => true, 'added' => $qty, 'maxAddable' => $max])
            ->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    /** PATCH /api/cart/items/{id} — clamped by the rules engine. */
    public function update(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['qty' => 'required|integer|min:0']);
        [$cart, $token] = $this->resolve($request);
        $item = CartItem::query()->where('cart_id', $cart->id)->findOrFail($id);

        if ($data['qty'] === 0) {
            $item->delete();
            return response()->json(['ok' => true, 'qty' => 0])->cookie(self::COOKIE, $token, 60 * 24 * 30);
        }

        $ctx = RulesContext::build($request->user(), RulesContext::cartLines($cart->items()->with('product')->get()));
        $line = RulesContext::cartLines([$item])[0];
        $probe = $ctx;
        // remove the line itself from the probe cart, then measure head-room
        $probe['cart'] = array_values(array_filter($ctx['cart'], fn ($c) => $c !== $line));
        $p = $ctx['products'][$line['productId']] ?? null;
        $max = $p ? CartRules::maxAddableForProduct($p, $probe) : null;
        $qty = (int) $data['qty'];
        if ($max !== null && $qty > $max) {
            $qty = max(1, $max);
        }
        $item->qty = $qty;
        $item->save();

        return response()->json(['ok' => true, 'qty' => $qty, 'maxAddable' => $max])
            ->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    public function remove(Request $request, int $id): JsonResponse
    {
        [$cart, $token] = $this->resolve($request);
        CartItem::query()->where('cart_id', $cart->id)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['ok' => true])->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    public function clear(Request $request): JsonResponse
    {
        [$cart, $token] = $this->resolve($request);
        CartItem::query()->where('cart_id', $cart->id)->delete();

        return response()->json(['ok' => true])->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    /** POST /api/cart/validate — the authoritative §25.4 verdict for the cart UI. */
    public function validate(Request $request): JsonResponse
    {
        [$cart, $token] = $this->resolve($request);
        $payload = $request->input('cart');
        // The UI sends its live client cart for an immediate verdict; when
        // absent the server cart is validated. Either way the RULES, LIMITS,
        // PRODUCTS and PURCHASE HISTORY all come from the database.
        $lines = is_array($payload) && count($payload) > 0
            ? $this->sanitizeClientLines($payload)
            : RulesContext::cartLines($cart->items()->with('product')->get());
        $ctx = RulesContext::build($request->user(), $lines);
        $result = CartRules::validateCart($ctx);

        return response()->json($result + ['cart' => $lines])->cookie(self::COOKIE, $token, 60 * 24 * 30);
    }

    /** Client lines are hints only — products/limits/history come from the DB. */
    private function sanitizeClientLines(array $payload): array
    {
        $out = [];
        foreach ($payload as $c) {
            if (!is_array($c) || !isset($c['productId'])) {
                continue;
            }
            $line = [
                'productId' => (string) $c['productId'],
                'size' => isset($c['size']) ? (string) $c['size'] : null,
                'version' => in_array($c['version'] ?? 'fan', ['fan', 'player'], true) ? $c['version'] : 'fan',
                'qty' => max(1, (int) ($c['qty'] ?? 1)),
            ];
            if (!empty($c['customName'])) {
                $line['customName'] = mb_substr((string) $c['customName'], 0, 20);
            }
            if (!empty($c['customNumber'])) {
                $line['customNumber'] = mb_substr((string) $c['customNumber'], 0, 4);
            }
            $out[] = $line;
        }
        return $out;
    }

    /** @return array{0: Cart, 1: string} cart + the token to persist in the cookie */
    private function resolve(Request $request): array
    {
        $token = (string) $request->cookie(self::COOKIE, '');
        if (!preg_match('/^[a-f0-9]{40}$/', $token)) {
            $token = '';
        }
        $cart = Cart::resolveFor($token !== '' ? $token : null, $request->user()?->id);

        return [$cart, $cart->token];
    }
}
