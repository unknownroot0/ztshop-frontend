<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Demo Review type. */
class Review extends Model
{
    protected $fillable = ['product_id', 'name', 'rating', 'title', 'body', 'verified'];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'verified' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
