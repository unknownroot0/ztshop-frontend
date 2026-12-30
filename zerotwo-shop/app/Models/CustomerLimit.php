<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** §25.3 — per-customer overrides on top of group/global limits. */
class CustomerLimit extends Model
{
    protected $fillable = [
        'user_id',
        'enabled',
        'max_total_units',
        'max_cart_value',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'max_total_units' => 'integer',
            'max_cart_value' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
