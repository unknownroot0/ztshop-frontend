<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** §25.2 — per-product quantity restrictions (override global defaults). */
class ProductLimit extends Model
{
    protected $fillable = [
        'product_id',
        'min',
        'max_per_order',
        'max_per_customer',
        'allow_multiple',
        'enabled',
    ];

    protected function casts(): array
    {
        return [
            'min' => 'integer',
            'max_per_order' => 'integer',
            'max_per_customer' => 'integer',
            'allow_multiple' => 'boolean',
            'enabled' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
