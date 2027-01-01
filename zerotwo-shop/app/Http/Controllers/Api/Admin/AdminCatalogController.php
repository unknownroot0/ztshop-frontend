<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductLimit;
use App\Support\CatalogPayload;
use App\Support\DemoCatalog;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Admin catalog CRUD over the API (Phase 4) — replaces the admin console's
 * localStorage product writes. Product identity = slug (demo id parity);
 * the demo "Restore catalog" action re-seeds from App\Support\DemoCatalog,
 * the same dataset a fresh install seeds. Same-origin session endpoints
 * (CSRF-protected) — the real auth+role guard lands with the auth phase,
 * mirroring the rest of the admin console.
 */
class AdminCatalogController extends Controller
{
    private const PATTERNS = ['plain', 'stripes', 'hoops', 'sash', 'half', 'center', 'gradient', 'shoulder'];
    private const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'OS'];
    private const BADGES = ['NEW', 'HOT', 'BESTSELLER', 'LIMITED'];

    /** POST /api/admin/products — create from the demo Product shape. */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $product = DB::transaction(function () use ($data) {
            return Product::query()->create($this->columns($data) + [
                'category_id' => $this->categoryId($data['category']),
                'slug' => $this->uniqueSlug($data['slug'] ?? null, $data['name']),
            ]);
        });

        return response()->json(['ok' => true, 'product' => ShopSerializer::product($product->load('category'))], 201);
    }

    /** PATCH /api/admin/products/{slug} — update, slug is the identity. */
    public function update(Request $request, string $slug): JsonResponse
    {
        $product = Product::query()->where('slug', $slug)->first();
        if (!$product) {
            return response()->json(['ok' => false, 'error' => 'Product not found.'], 404);
        }

        $data = $this->validated($request);
        DB::transaction(function () use ($product, $data) {
            $product->update($this->columns($data) + [
                'category_id' => $this->categoryId($data['category']),
            ]);
        });

        return response()->json(['ok' => true, 'product' => ShopSerializer::product($product->refresh()->load('category'))]);
    }

    /** DELETE /api/admin/products/{slug} — order history keeps its denormalized copy. */
    public function destroy(string $slug): JsonResponse
    {
        $product = Product::query()->where('slug', $slug)->first();
        if (!$product) {
            return response()->json(['ok' => false, 'error' => 'Product not found.'], 404);
        }
        $product->delete(); // order_items.product_id is nullOnDelete; limits/reviews/cart items cascade

        return response()->json(['ok' => true]);
    }

    /** POST /api/admin/catalog/rename-team — propagate a team rename to every product. */
    public function renameTeam(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => 'required|string|max:60',
            'to' => 'required|string|max:60',
        ]);
        $from = trim($data['from']);
        $to = trim($data['to']);
        if ($from === '' || $to === '') {
            return response()->json(['ok' => false, 'error' => 'Team names cannot be empty.'], 422);
        }
        $updated = $from === $to ? 0 : Product::query()->where('team', $from)->update(['team' => $to]);

        return response()->json(['ok' => true, 'updated' => $updated]);
    }

    /**
     * POST /api/admin/catalog/reset — restore the shipped demo catalog: every
     * editable column of every demo product is reset (all admin edits are
     * discarded, including uploaded galleries), non-demo products are removed
     * (order history keeps its denormalized copies) and the §25.2 plan limit
     * rows are restored. Returns the refreshed hydration payload.
     */
    public function resetDemo(): JsonResponse
    {
        $payload = DB::transaction(function () {
            foreach (DemoCatalog::categories() as $c) {
                Category::query()->updateOrCreate(['slug' => $c['slug']], Arr::except($c, 'slug'));
            }
            foreach (DemoCatalog::products() as $dp) {
                $kind = $dp['kind'];
                unset($dp['kind']);
                Product::query()->updateOrCreate(
                    ['slug' => $dp['slug']],
                    $dp + [
                        'category_id' => Category::query()->where('kind', $kind)->value('id'),
                        'images' => null,
                    ]
                );
            }
            foreach (DemoCatalog::productLimits() as $slug => $l) {
                $pid = Product::query()->where('slug', $slug)->value('id');
                if ($pid) {
                    ProductLimit::query()->updateOrCreate(['product_id' => $pid], $l + ['enabled' => true]);
                }
            }
            Product::query()->whereNotIn('slug', collect(DemoCatalog::products())->pluck('slug'))->delete();

            return CatalogPayload::build();
        });

        return response()->json(['ok' => true] + $payload);
    }

    /** Demo Product shape → products columns. */
    private function columns(array $data): array
    {
        return [
            'name' => $data['name'],
            'team' => $data['team'],
            'league' => $data['league'] ?? '',
            'type' => $data['type'] ?? '',
            'base_price' => (int) $data['basePrice'],
            'is_jersey' => (bool) ($data['isJersey'] ?? true),
            'badge' => $data['badge'] ?? null,
            'rating' => (float) ($data['rating'] ?? 4.5),
            'reviews_count' => (int) ($data['reviews'] ?? 0),
            'stock' => (int) ($data['stock'] ?? 0),
            'featured' => (bool) ($data['featured'] ?? false),
            'trending' => (bool) ($data['trending'] ?? false),
            'kit' => $data['kit'],
            'sizes' => $data['sizes'],
            'description' => $data['desc'] ?? null,
            'season' => $data['season'] ?? null,
            'discount_pct' => (int) ($data['discountPct'] ?? 0),
            'size_stock' => $data['sizeStock'] ?? null,
            'images' => $data['images'] ?? null,
        ];
    }

    /** Category exists check — demo kind strings are the client identity. */
    private function categoryId(string $kind): int
    {
        $id = Category::query()->where('kind', $kind)->value('id');
        if (!$id) {
            throw ValidationException::withMessages([
                'category' => "Unknown collection \"{$kind}\" — create it in the database first.",
            ]);
        }

        return (int) $id;
    }

    private function uniqueSlug(?string $wanted, string $name): string
    {
        $base = mb_substr($wanted && trim($wanted) !== '' ? trim($wanted) : (Str::slug($name) ?: 'product'), 0, 100);
        $slug = $base;
        $i = 2;
        while (Product::query()->where('slug', $slug)->exists()) {
            $slug = $base . '-' . $i++;
        }

        return $slug;
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'slug' => 'sometimes|nullable|string|max:120|regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
            'name' => 'required|string|max:120',
            'team' => 'required|string|max:60',
            'category' => 'required|string|max:20',
            'league' => 'nullable|string|max:40',
            'type' => 'nullable|string|max:40',
            'basePrice' => 'required|integer|min:1|max:999999',
            'isJersey' => 'sometimes|boolean',
            'kit' => 'required|array',
            'kit.primary' => 'required|string|max:9',
            'kit.secondary' => 'required|string|max:9',
            'kit.pattern' => 'required|string|in:' . implode(',', self::PATTERNS),
            'kit.numberColor' => 'sometimes|nullable|string|max:9',
            'sizes' => 'required|array|min:1',
            'sizes.*' => 'string|in:' . implode(',', self::SIZES),
            'badge' => 'nullable|string|in:' . implode(',', self::BADGES),
            'rating' => 'sometimes|numeric|min:0|max:5',
            'reviews' => 'sometimes|integer|min:0|max:1000000',
            'stock' => 'sometimes|integer|min:0|max:65535',
            'featured' => 'sometimes|boolean',
            'trending' => 'sometimes|boolean',
            'desc' => 'nullable|string|max:4000',
            'season' => 'nullable|string|max:16',
            'discountPct' => 'sometimes|nullable|integer|min:0|max:90',
            'sizeStock' => 'nullable|array|max:10',
            'sizeStock.*' => 'integer|min:0|max:65535',
            'images' => 'nullable|array|max:6',
            'images.*' => 'string|max:2000000',
        ]);
    }
}
