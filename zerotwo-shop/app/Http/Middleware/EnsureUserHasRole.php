<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Admin RBAC route guard, mirroring the demo permission matrix in
 * config/roles.php (which mirrors ROLE_PERMISSIONS in the React store).
 *
 * Usage once Laravel authentication is enabled:
 *
 *   Route::middleware(['auth', 'role'])->...            // any admin
 *   Route::middleware(['auth', 'role:super_admin,store_manager'])->...
 */
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user || $user->role !== 'admin') {
            abort(403, 'Admin access required.');
        }

        // Suspended staff keep their password but lose every section.
        if ($user->admin_status === 'suspended') {
            abort(403, 'This admin account has been suspended.');
        }

        if ($roles !== []) {
            $adminRole = $user->admin_role ?? 'super_admin';

            if (! in_array($adminRole, $roles, true)) {
                abort(403, 'Your admin role does not permit this section.');
            }
        }

        return $next($request);
    }
}
