<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\CatalogPayload;
use Illuminate\Http\JsonResponse;

/** GET /api/catalog — storefront hydration (Phase 4). */
class CatalogController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(CatalogPayload::build());
    }
}
