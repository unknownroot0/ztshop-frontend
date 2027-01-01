<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Forced first-run password gate for staff accounts.
 *
 * A `users.password_set_at` of NULL means the account has never had a real
 * password claimed: seeded staff (unusable random passwords) and accounts
 * reset by a Super Admin with "must change at next sign-in". Those users may
 * authenticate, but every further admin page / API call is redirected to the
 * forced setup screen until they set their own password.
 *
 * Wire order: ['auth', 'staff.ready', 'role'] — auth first (we need a user),
 * then this gate, then the RBAC matrix.
 */
class EnsureStaffReady
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::user();

        if ($user && $user->role === 'admin' && $user->password_set_at === null) {
            if ($request->expectsJson()) {
                return response()->json([
                    'ok' => false,
                    'error' => 'Password setup required before accessing the admin console.',
                    'mustSetPassword' => true,
                ], 409);
            }

            return redirect()->to('/admin/setup-password');
        }

        return $next($request);
    }
}
