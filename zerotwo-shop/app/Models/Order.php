<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'number',
        'user_id',
        'email',
        'status',
        'subtotal',
        'discount',
        'shipping',
        'total',
        'coupon',
        'address',
        'payment',
        'timeline',
        'notes',
        'zone',
        'invoice_no',
        'manual',
    ];

    protected function casts(): array
    {
        return [
            'address' => 'array',
            'timeline' => 'array',
            'subtotal' => 'integer',
            'discount' => 'integer',
            'shipping' => 'integer',
            'total' => 'integer',
            'manual' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
