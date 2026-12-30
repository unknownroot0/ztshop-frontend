<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Demo Banner type — announcement / hero / promo slots. */
class Banner extends Model
{
    protected $fillable = ['slot', 'title', 'subtitle', 'image', 'link', 'active'];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
        ];
    }
}
