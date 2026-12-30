<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Demo Coupon type — percent / fixed / shipping. */
class Coupon extends Model
{
    protected $fillable = ['code', 'kind', 'value', 'min_order', 'active', 'uses'];

    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'min_order' => 'integer',
            'uses' => 'integer',
            'active' => 'boolean',
        ];
    }
}
