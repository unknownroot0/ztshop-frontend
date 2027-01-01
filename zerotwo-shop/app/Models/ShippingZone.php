<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Demo ShipZone type — editable shipping zone (Phase 3). */
class ShippingZone extends Model
{
    protected $fillable = ['zone', 'areas', 'fee', 'time', 'courier', 'active'];

    protected function casts(): array
    {
        return [
            'fee' => 'integer',
            'active' => 'boolean',
        ];
    }
}
