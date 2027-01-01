<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One cart line — product + size + version + optional custom print. */
class CartItem extends Model
{
    protected $fillable = [
        'cart_id',
        'product_id',
        'size',
        'version',
        'qty',
        'custom_name',
        'custom_number',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
        ];
    }

    public function cart(): BelongsTo
    {
        return $this->belongsTo(Cart::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** Demo cart-line identity (same product/size/version/print = same line). */
    public function sameLineAs(?self $other): bool
    {
        if (!$other) {
            return false;
        }
        return $other->product_id === $this->product_id
            && $other->size === $this->size
            && $other->version === $this->version
            && $other->custom_name === $this->custom_name
            && $other->custom_number === $this->custom_number;
    }
}
