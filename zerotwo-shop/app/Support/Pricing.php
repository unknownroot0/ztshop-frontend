<?php

namespace App\Support;

/**
 * Pricing engine — server-side parity with resources/js/lib/utils.ts
 * (preDiscountUnitPrice / applyDiscount / unitPrice / lineTotal).
 * config/shop.php is the pricing source of truth (Phase 4).
 */
final class Pricing
{
    /** Settings subset the engine needs, straight from config/shop.php. */
    public static function settings(): array
    {
        return [
            'surchargeXXL' => (int) config('shop.pricing.surcharge_xxl'),
            'surchargeXXXL' => (int) config('shop.pricing.surcharge_xxxl'),
            'playerUpcharge' => (int) config('shop.pricing.player_upcharge'),
            'customNameFee' => (int) config('shop.pricing.custom_name_fee'),
            'customNumberFee' => (int) config('shop.pricing.custom_number_fee'),
        ];
    }

    /** Unit price before any product-level sale discount. */
    public static function preDiscountUnitPrice(array $p, ?string $size, string $version, array $settings): int
    {
        $price = (int) $p['basePrice'];
        if (empty($p['isJersey'])) {
            return $price;
        }
        if ($size === 'XXL') {
            $price += $settings['surchargeXXL'];
        }
        if ($size === 'XXXL') {
            $price += $settings['surchargeXXXL'];
        }
        if ($version === 'player') {
            $price += $settings['playerUpcharge'];
        }
        return $price;
    }

    /** Apply the product-level sale discount (Discount management). */
    public static function applyDiscount(array $p, int $price): int
    {
        $pct = (int) ($p['discountPct'] ?? 0);

        return $pct > 0 ? (int) round($price * (1 - $pct / 100)) : $price;
    }

    /** Unit price with size surcharge + version upcharge − product sale discount. */
    public static function unitPrice(array $p, ?string $size, string $version, array $settings): int
    {
        return self::applyDiscount($p, self::preDiscountUnitPrice($p, $size, $version, $settings));
    }

    /** Line total: (unit + jersey print fees) × qty — utils.lineTotal parity. */
    public static function lineTotal(array $p, ?string $size, string $version, int $qty, ?string $customName, ?string $customNumber, array $settings): int
    {
        $unit = self::unitPrice($p, $size, $version, $settings);
        if (!empty($p['isJersey'])) {
            if ($customName !== null && $customName !== '') {
                $unit += $settings['customNameFee'];
            }
            if ($customNumber !== null && $customNumber !== '') {
                $unit += $settings['customNumberFee'];
            }
        }
        return $unit * $qty;
    }
}
