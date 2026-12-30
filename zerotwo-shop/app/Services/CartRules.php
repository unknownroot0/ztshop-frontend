<?php

namespace App\Services;

use App\Support\Pricing;

/**
 * Cart validation engine — server-side port of resources/js/lib/cartRules.ts
 * (plan §25.4, Phase 4). Resolution order per §25.6:
 *
 *   1. Global limits (§25.1) are the default configuration.
 *   2. Product-specific limits (§25.2) override the global quantity settings.
 *   3. Customer-specific overrides (§25.3) beat group and global caps.
 *   4. Cart limits are enforced before checkout.
 *   5. Changing limits never deletes cart items — validateCart() reports the
 *      violations so the storefront can show warnings instead.
 *
 * Inputs are plain arrays in the demo client shapes (see ShopSerializer):
 * violation codes and messages are byte-identical to the TS engine.
 */
final class CartRules
{
    public const VIOLATION_CODES = [
        'guest_blocked', 'guest_value',
        'max_distinct', 'max_units', 'max_value', 'min_qty',
        'product_min', 'product_max', 'product_customer_cap', 'product_once',
    ];

    /** Total units of each product across the whole cart (all size/version lines). */
    public static function cartStats(array $cart, array $products, array $settings): array
    {
        $perProduct = [];
        $units = 0;
        $value = 0;
        $ids = [];
        foreach ($cart as $c) {
            $p = $products[$c['productId']] ?? null;
            if (!$p) {
                continue;
            }
            $units += (int) $c['qty'];
            $ids[$c['productId']] = true;
            $perProduct[$c['productId']] = ($perProduct[$c['productId']] ?? 0) + (int) $c['qty'];
            $value += Pricing::lineTotal($p, $c['size'] ?? null, $c['version'] ?? 'fan', (int) $c['qty'],
                $c['customName'] ?? null, $c['customNumber'] ?? null, $settings);
        }
        return ['units' => $units, 'distinct' => count($ids), 'value' => $value, 'perProduct' => $perProduct];
    }

    /** Units of a product this customer already ordered (non-cancelled) — §25.2. */
    public static function purchasedUnitsFor(string $productId, ?array $session, array $orders): int
    {
        if (!$session) {
            return 0;
        }
        $sum = 0;
        foreach ($orders as $o) {
            if (($o['userId'] ?? null) !== $session['id'] || ($o['status'] ?? '') === 'Cancelled') {
                continue;
            }
            foreach ($o['items'] ?? [] as $i) {
                if (($i['productId'] ?? null) === $productId) {
                    $sum += (int) $i['qty'];
                }
            }
        }
        return $sum;
    }

    /** Whether the global limits apply to the current shopper (§25.1 appliesTo). */
    public static function globalLimitsApply(?array $session, array $limits): bool
    {
        if (!$limits['enabled']) {
            return false;
        }
        if ($limits['appliesTo'] === 'both') {
            return true;
        }
        if ($limits['appliesTo'] === 'guests') {
            return $session === null;
        }
        return $session !== null;
    }

    /**
     * Cart-wide caps after the full override chain:
     * global → group caps (§25.3) → customer overrides (§25.3).
     * A null cap inherits the previous level; a set cap replaces it.
     */
    public static function effectiveCartCaps(array $ctx): array
    {
        $limits = $ctx['limits'];
        $session = $ctx['session'];
        $customerLimits = $ctx['customerLimits'];
        $apply = self::globalLimitsApply($session, $limits);
        $base = [
            'maxDistinctProducts' => $apply ? $limits['maxDistinctProducts'] : null,
            'maxTotalUnits' => $apply ? $limits['maxTotalUnits'] : null,
            'maxCartValue' => $apply ? $limits['maxCartValue'] : null,
            'minCartQty' => $apply ? $limits['minCartQty'] : null,
        ];
        if ($session) {
            $group = $session['group'] ?? 'retail';
            $gl = $limits['groupLimits'][$group] ?? null;
            if ($gl) {
                if ($gl['maxTotalUnits'] !== null) {
                    $base['maxTotalUnits'] = $gl['maxTotalUnits'];
                }
                if ($gl['maxCartValue'] !== null) {
                    $base['maxCartValue'] = $gl['maxCartValue'];
                }
            }
            $o = $customerLimits[$session['id']] ?? null;
            if ($o && $o['enabled']) {
                if ($o['maxTotalUnits'] !== null) {
                    $base['maxTotalUnits'] = $o['maxTotalUnits'];
                }
                if ($o['maxCartValue'] !== null) {
                    $base['maxCartValue'] = $o['maxCartValue'];
                }
            }
        }
        return $base;
    }

    /** Enabled product-specific rule for a product, or null when global defaults apply. */
    public static function productRuleFor(string $productId, array $ctx): ?array
    {
        $pl = $ctx['productLimits'][$productId] ?? null;

        return ($pl && $pl['enabled']) ? $pl : null;
    }

    /**
     * How many more units of $p may be added to the cart right now.
     * null = unlimited. Considers product rules (§25.2), customer caps (§25.3),
     * cart-wide caps (§25.1) and stock.
     */
    public static function maxAddableForProduct(array $p, array $ctx): ?int
    {
        $cart = $ctx['cart'];
        $session = $ctx['session'];
        $orders = $ctx['orders'];
        $stats = self::cartStats($cart, $ctx['products'], $ctx['settings']);
        $caps = self::effectiveCartCaps($ctx);
        $pl = self::productRuleFor($p['id'], $ctx);
        $inCart = $stats['perProduct'][$p['id']] ?? 0;
        $candidates = [];

        /* Phase 5: an out-of-stock product can never be added — 0, not unlimited. */
        if ((int) $p['stock'] <= 0) {
            return 0;
        }
        $candidates[] = (int) $p['stock'] - $inCart;
        if ($caps['maxTotalUnits'] !== null) {
            $candidates[] = $caps['maxTotalUnits'] - $stats['units'];
        }
        if ($pl) {
            if ($pl['maxPerOrder'] !== null) {
                $candidates[] = $pl['maxPerOrder'] - $inCart;
            }
            if ($pl['maxPerCustomer'] !== null) {
                $purchased = self::purchasedUnitsFor($p['id'], $session, $orders);
                $candidates[] = $pl['maxPerCustomer'] - $purchased - $inCart;
            }
            if (!$pl['allowMultiple'] && self::purchasedUnitsFor($p['id'], $session, $orders) > 0) {
                return 0;
            }
        }
        if (!$candidates) {
            return null;
        }
        $finite = array_values(array_filter($candidates, 'is_finite'));
        if (!$finite) {
            return null;
        }
        return max(0, min($finite));
    }

    /** Validate the whole cart. All violations block checkout (§25.4). */
    public static function validateCart(array $ctx): array
    {
        $cart = $ctx['cart'];
        $products = $ctx['products'];
        $settings = $ctx['settings'];
        $session = $ctx['session'];
        $limits = $ctx['limits'];
        $violations = [];
        if (count($cart) === 0) {
            return ['ok' => true, 'violations' => $violations];
        }

        $stats = self::cartStats($cart, $products, $settings);
        $caps = self::effectiveCartCaps($ctx);

        /* guest restrictions (§25.3 / §25.1) */
        if (!$session) {
            if (!$limits['guestCheckoutEnabled']) {
                $violations[] = [
                    'code' => 'guest_blocked', 'blocking' => true,
                    'message' => 'Guest checkout is currently disabled by the store. Please sign in or create an account to place your order.',
                ];
            } elseif ($limits['guestMaxCartValue'] !== null && $stats['value'] > $limits['guestMaxCartValue']) {
                $violations[] = [
                    'code' => 'guest_value', 'blocking' => true, 'maxAllowed' => $limits['guestMaxCartValue'],
                    'message' => sprintf(
                        'Guest orders are limited to ৳%s. Your cart totals ৳%s — sign in or remove some items.',
                        number_format($limits['guestMaxCartValue']),
                        number_format((int) round($stats['value']))
                    ),
                ];
            }
        }

        /* global cart limits (§25.1) */
        if ($caps['maxDistinctProducts'] !== null && $stats['distinct'] > $caps['maxDistinctProducts']) {
            $violations[] = [
                'code' => 'max_distinct', 'blocking' => true, 'maxAllowed' => $caps['maxDistinctProducts'],
                'message' => "Cart limit: maximum {$caps['maxDistinctProducts']} different products allowed — your cart has {$stats['distinct']}. Remove some items to continue.",
            ];
        }
        if ($caps['maxTotalUnits'] !== null && $stats['units'] > $caps['maxTotalUnits']) {
            $violations[] = [
                'code' => 'max_units', 'blocking' => true, 'maxAllowed' => $caps['maxTotalUnits'],
                'message' => "Cart limit: maximum {$caps['maxTotalUnits']} total units allowed — your cart has {$stats['units']}.",
            ];
        }
        if ($caps['maxCartValue'] !== null && $stats['value'] > $caps['maxCartValue']) {
            $violations[] = [
                'code' => 'max_value', 'blocking' => true, 'maxAllowed' => $caps['maxCartValue'],
                'message' => sprintf(
                    'Cart limit: maximum cart value ৳%s — your cart totals ৳%s.',
                    number_format($caps['maxCartValue']),
                    number_format((int) round($stats['value']))
                ),
            ];
        }
        if ($caps['minCartQty'] !== null && $stats['units'] < $caps['minCartQty']) {
            $violations[] = [
                'code' => 'min_qty', 'blocking' => true, 'maxAllowed' => $caps['minCartQty'],
                'message' => "Minimum {$caps['minCartQty']} total units required before checkout — add " . ($caps['minCartQty'] - $stats['units']) . ' more.',
            ];
        }

        /* product-specific rules (§25.2) — plan-format messages */
        foreach ($cart as $c) {
            $p = $products[$c['productId']] ?? null;
            if (!$p) {
                continue;
            }
            $pl = self::productRuleFor($p['id'], $ctx);
            if (!$pl) {
                continue;
            }
            $qty = $stats['perProduct'][$p['id']] ?? 0;
            if ($pl['min'] > $qty) {
                $violations[] = [
                    'code' => 'product_min', 'blocking' => true, 'productId' => $p['id'], 'maxAllowed' => $pl['min'],
                    'message' => "Minimum {$pl['min']} units required for {$p['name']}. You have {$qty} in the cart.",
                ];
            }
            if ($pl['maxPerOrder'] !== null && $qty > $pl['maxPerOrder']) {
                $violations[] = [
                    'code' => 'product_max', 'blocking' => true, 'productId' => $p['id'], 'maxAllowed' => $pl['maxPerOrder'],
                    'message' => "Maximum {$pl['maxPerOrder']} units allowed for {$p['name']}. You have already added {$qty}.",
                ];
            }
            if ($pl['maxPerCustomer'] !== null) {
                $purchased = self::purchasedUnitsFor($p['id'], $session, $ctx['orders']);
                if ($purchased + $qty > $pl['maxPerCustomer']) {
                    $violations[] = [
                        'code' => 'product_customer_cap', 'blocking' => true, 'productId' => $p['id'], 'maxAllowed' => $pl['maxPerCustomer'],
                        'message' => "You can purchase at most {$pl['maxPerCustomer']} units of {$p['name']} in total — you already ordered {$purchased} and have {$qty} in the cart.",
                    ];
                }
            }
            if (!$pl['allowMultiple'] && self::purchasedUnitsFor($p['id'], $session, $ctx['orders']) > 0) {
                $violations[] = [
                    'code' => 'product_once', 'blocking' => true, 'productId' => $p['id'], 'maxAllowed' => 1,
                    'message' => "{$p['name']} is limited to one purchase per customer — you already ordered it. Remove it from the cart to continue.",
                ];
            }
        }

        return ['ok' => count($violations) === 0, 'violations' => $violations];
    }

    /** The largest qty a stepper may offer for one cart line (1 … max). */
    public static function maxQtyForLine(array $item, array $ctx): ?int
    {
        $p = $ctx['products'][$item['productId']] ?? null;
        if (!$p) {
            return null;
        }
        return self::maxAddableForProduct($p, $ctx);
    }
}
