<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Storefront review writes (Phase 4) — the product-page form persists to the
 * database so hydrated reviews stay honest (the demo Review shape in and
 * out, id = 'r' + pk). Same-origin session endpoints.
 */
class ReviewController extends Controller
{
    /** POST /api/reviews */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'productId' => 'required|string|max:120',
            'name' => 'required|string|max:60',
            'rating' => 'required|integer|min:1|max:5',
            'title' => 'nullable|string|max:160',
            'body' => 'nullable|string|max:4000',
        ]);

        $productId = Product::query()->where('slug', $data['productId'])->value('id');
        if (!$productId) {
            return response()->json(['ok' => false, 'error' => 'Product not found.'], 404);
        }

        $review = Review::query()->create([
            'product_id' => $productId,
            'name' => $data['name'],
            'rating' => $data['rating'],
            'title' => $data['title'] ?? null,
            'body' => $data['body'] ?? null,
            'verified' => false,
        ]);

        return response()->json(['ok' => true, 'review' => ShopSerializer::review($review->load('product'))], 201);
    }

    /** DELETE /api/reviews/{id} — accepts 'r12' (demo id) or '12'. */
    public function destroy(string $id): JsonResponse
    {
        $pk = (int) preg_replace('/\D/', '', $id);
        if ($pk <= 0) {
            return response()->json(['ok' => false, 'error' => 'Review not found.'], 404);
        }
        $review = Review::query()->find($pk);
        if (!$review) {
            return response()->json(['ok' => false, 'error' => 'Review not found.'], 404);
        }
        $review->delete();

        return response()->json(['ok' => true]);
    }
}
