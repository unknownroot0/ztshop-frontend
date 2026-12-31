<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Phase 5 de-demo — tells the SPA which IP the SERVER sees for the current
 * client. The storefront's login history and activity log used to generate
 * fake browser-side IPs; they now record this real value instead.
 */
class ClientInfoController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'ip' => $request->ip(),
            'ts' => now()->toIso8601String(),
        ]);
    }
}
