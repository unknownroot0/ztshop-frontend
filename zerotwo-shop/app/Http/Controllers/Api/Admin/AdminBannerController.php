<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin banner CRUD over the API (Phase 4) — replaces localStorage banner
 * writes on the Banners tab. Slots: announcement | hero | promo; the image
 * column holds a URL or uploaded data URL (demo parity). Same-origin session
 * endpoints — the real auth+role guard lands with the auth phase.
 */
class AdminBannerController extends Controller
{
    /** POST /api/admin/banners */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slot' => 'required|string|in:announcement,hero,promo',
            'title' => 'required|string|max:160',
            'subtitle' => 'nullable|string|max:300',
            'image' => 'nullable|string|max:2000000',
            'link' => 'nullable|string|max:200',
            'active' => 'required|boolean',
        ]);

        $banner = Banner::query()->create($data);

        return response()->json(['ok' => true, 'banner' => ShopSerializer::banner($banner)], 201);
    }

    /** PATCH /api/admin/banners/{id} */
    public function update(Request $request, int $id): JsonResponse
    {
        $banner = Banner::query()->find($id);
        if (!$banner) {
            return response()->json(['ok' => false, 'error' => 'Banner not found.'], 404);
        }

        $data = $request->validate([
            'slot' => 'required|string|in:announcement,hero,promo',
            'title' => 'required|string|max:160',
            'subtitle' => 'nullable|string|max:300',
            'image' => 'nullable|string|max:2000000',
            'link' => 'nullable|string|max:200',
            'active' => 'required|boolean',
        ]);

        $banner->update($data);

        return response()->json(['ok' => true, 'banner' => ShopSerializer::banner($banner->refresh())]);
    }

    /** DELETE /api/admin/banners/{id} */
    public function destroy(int $id): JsonResponse
    {
        $banner = Banner::query()->find($id);
        if (!$banner) {
            return response()->json(['ok' => false, 'error' => 'Banner not found.'], 404);
        }
        $banner->delete();

        return response()->json(['ok' => true]);
    }
}
