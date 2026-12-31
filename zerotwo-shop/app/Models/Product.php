<?php

namespace App\Models;

use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    protected $fillable = [
        'category_id',
        'slug',
        'name',
        'team',
        'league',
        'type',
        'base_price',
        'is_jersey',
        'badge',
        'rating',
        'reviews_count',
        'stock',
        'featured',
        'trending',
        'kit',
        'sizes',
        'description',
        'season',
        'discount_pct',
        'size_stock',
        'images',
    ];

    protected function casts(): array
    {
        return [
            'kit' => 'array',
            'sizes' => 'array',
            'size_stock' => 'array',
            'images' => 'array',
            'is_jersey' => 'boolean',
            'featured' => 'boolean',
            'trending' => 'boolean',
            'base_price' => 'integer',
            'stock' => 'integer',
            'reviews_count' => 'integer',
            'rating' => 'decimal:1',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
