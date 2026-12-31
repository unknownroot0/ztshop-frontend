<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Support\ShopSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin coupon CRUD over the API (Phase 4) — replaces localStorage coupon
 * writes. Identity = code (unique, case-insensitive); demo Coupon shape in
 * and out (serializer id = 'c' + pk). Same-origin session endpoints — the
 * real auth+role guard lands with the auth phase.
 */
class AdminCouponController extends Controller
{
    /** POST /api/admin/coupons */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $code = mb_strtoupper(trim($data['code']));
        if (Coupon::query()->whereRaw('UPPER(code) = ?', [$code])->exists()) {
            return response()->json(['ok' => false, 'error' => 'A coupon with this code already exists.'], 422);
        }

        $coupon = Coupon::query()->create($this->columns($data, $code));

        return response()->json(['ok' => true, 'coupon' => ShopSerializer::coupon($coupon)], 201);
    }

    /** PATCH /api/admin/coupons/{code} */
    public function update(Request $request, string $code): JsonResponse
    {
        $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [mb_strtoupper(trim($code))])->first();
        if (!$coupon) {
            return response()->json(['ok' => false, 'error' => 'Coupon not found.'], 404);
        }

        $data = $this->validated($request);
        $newCode = mb_strtoupper(trim($data['code']));
        $duplicate = Coupon::query()->whereRaw('UPPER(code) = ?', [$newCode])->where('id', '!=', $coupon->id)->exists();
        if ($duplicate) {
            return response()->json(['ok' => false, 'error' => 'A coupon with this code already exists.'], 422);
        }

        $coupon->update($this->columns($data, $newCode));

        return response()->json(['ok' => true, 'coupon' => ShopSerializer::coupon($coupon->refresh())]);
    }

    /** DELETE /api/admin/coupons/{code} */
    public function destroy(string $code): JsonResponse
    {
        $coupon = Coupon::query()->whereRaw('UPPER(code) = ?', [mb_strtoupper(trim($code))])->first();
        if (!$coupon) {
            return response()->json(['ok' => false, 'error' => 'Coupon not found.'], 404);
        }
        $coupon->delete();

        return response()->json(['ok' => true]);
    }

    private function columns(array $data, string $code): array
    {
        return [
            'code' => $code,
            'kind' => $data['kind'],
            // a free-shipping coupon carries no value — canonical zero
            'value' => $data['kind'] === 'shipping' ? 0 : (int) $data['value'],
            'min_order' => (int) $data['minOrder'],
            'active' => (bool) $data['active'],
        ];
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'code' => 'required|string|max:24',
            'kind' => 'required|string|in:percent,fixed,shipping',
            'value' => 'required|integer|min:0|max:100000',
            'minOrder' => 'required|integer|min:0|max:10000000',
            'active' => 'required|boolean',
        ]);
        if ($data['kind'] !== 'shipping' && (int) $data['value'] <= 0) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'value' => 'Value must be greater than zero.',
            ]);
        }

        return $data;
    }
}
