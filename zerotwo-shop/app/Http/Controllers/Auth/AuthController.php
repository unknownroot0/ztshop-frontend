<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Server-side session auth for the admin console (hosting readiness).
 *
 * Flow:
 *   1. First run — every seeded staff account has password_set_at = NULL and
 *      an unusable random password, so the console is locked. The owning
 *      Super Admin unlocks it at /admin/setup by proving server access with
 *      ADMIN_SETUP_TOKEN from .env and claiming a real password.
 *   2. From Admin → Users, the Super Admin issues passwords to the other
 *      admins; with "must change at next sign-in" the teammate is forced
 *      through /admin/setup-password before they can do anything.
 *   3. Normal sign-in is POST /api/auth/login (Laravel session guard,
 *      CSRF-protected, rate limited); POST /api/auth/logout destroys it.
 */
class AuthController extends Controller
{
    /** Login attempts per IP+email pair within the decay window. */
    private const MAX_ATTEMPTS = 5;
    private const DECAY_SECONDS = 60;

    // ------------------------------------------------------------------
    // Sign in / out
    // ------------------------------------------------------------------

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $throttleKey = 'auth:'.sha1($request->ip().'|'.$email);

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'ok' => false,
                'error' => "Too many attempts — try again in {$seconds}s.",
            ], 429);
        }

        $user = User::where('email', $email)->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($throttleKey, self::DECAY_SECONDS);

            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if ($user->role === 'admin' && $user->admin_status === 'suspended') {
            return response()->json([
                'ok' => false,
                'error' => 'This admin account has been suspended. Contact a Super Admin.',
            ], 403);
        }

        RateLimiter::clear($throttleKey);
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'ok' => true,
            'mustSetPassword' => $user->role === 'admin' && $user->password_set_at === null,
            'user' => $this->userPayload($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------
    // First-run bootstrap — the Super Admin claims the console
    // ------------------------------------------------------------------

    public function bootstrap(Request $request): JsonResponse
    {
        // Only possible while NO staff member has claimed a password yet.
        if (User::where('role', 'admin')->whereNotNull('password_set_at')->exists()) {
            return response()->json([
                'ok' => false,
                'error' => 'Setup is already complete — sign in instead.',
            ], 409);
        }

        $configured = (string) config('shop.admin_setup_token');
        if ($configured === '') {
            return response()->json([
                'ok' => false,
                'error' => 'ADMIN_SETUP_TOKEN is not configured — set it in .env first.',
            ], 500);
        }

        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', Password::min(10)->letters()->numbers()],
        ]);

        $throttleKey = 'bootstrap:'.sha1($request->ip());
        if (RateLimiter::tooManyAttempts($throttleKey, 10)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            throw ValidationException::withMessages([
                'token' => ["Too many attempts — try again in {$seconds}s."],
            ]);
        }

        if (! hash_equals($configured, $data['token'])) {
            RateLimiter::hit($throttleKey, 300);

            throw ValidationException::withMessages([
                'token' => ['Setup token does not match ADMIN_SETUP_TOKEN.'],
            ]);
        }

        $email = strtolower(trim($data['email']));
        $superAdmin = User::where('email', $email)
            ->where('role', 'admin')
            ->where('admin_role', 'super_admin')
            ->first();

        if (! $superAdmin) {
            throw ValidationException::withMessages([
                'email' => ['No Super Admin account with this email — pick one of the listed emails.'],
            ]);
        }

        $superAdmin->forceFill([
            'password' => $data['password'], // hashed by the model cast
            'password_set_at' => now(),
        ])->save();

        RateLimiter::clear($throttleKey);
        Auth::login($superAdmin);
        $request->session()->regenerate();

        return response()->json([
            'ok' => true,
            'user' => $this->userPayload($superAdmin),
        ]);
    }

    /** Emails shown on the first-run screen (super admins only, safe: no secrets). */
    public function bootstrapEmails(Request $request): JsonResponse
    {
        if (User::where('role', 'admin')->whereNotNull('password_set_at')->exists()) {
            return response()->json(['ok' => true, 'emails' => [], 'complete' => true]);
        }

        return response()->json([
            'ok' => true,
            'complete' => false,
            'emails' => User::where('role', 'admin')
                ->where('admin_role', 'super_admin')
                ->orderBy('id')
                ->pluck('email'),
            'tokenConfigured' => (string) config('shop.admin_setup_token') !== '',
        ]);
    }

    // ------------------------------------------------------------------
    // Own password (forced setup + account password screen)
    // ------------------------------------------------------------------

    public function setOwnPassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $rules = ['password' => ['required', 'string', Password::min(10)->letters()->numbers()]];

        // Once a password has been claimed, changing it requires the current one.
        if ($user->password_set_at !== null) {
            $rules['current_password'] = ['required', 'current_password:web'];
        }

        $data = $request->validate($rules);

        $user->forceFill([
            'password' => $data['password'],
            'password_set_at' => now(),
        ])->save();

        // Refresh the session so the forced-setup gate clears cleanly.
        $request->session()->regenerate();

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------
    // Staff roster + Super Admin issuing passwords to other admins
    // ------------------------------------------------------------------

    public function staff(Request $request): JsonResponse
    {
        abort_unless($request->user()?->admin_role === 'super_admin', 403, 'Super Admin only.');

        return response()->json([
            'ok' => true,
            'staff' => User::where('role', 'admin')
                ->orderBy('id')
                ->get(['id', 'name', 'email', 'admin_role', 'admin_status', 'password_set_at'])
                ->map(fn (User $u) => $this->staffPayload($u)),
        ]);
    }

    public function setStaffPassword(Request $request, int $id): JsonResponse
    {
        abort_unless($request->user()?->admin_role === 'super_admin', 403, 'Super Admin only.');

        $data = $request->validate([
            'password' => ['required', 'string', Password::min(10)->letters()->numbers()],
            'must_change' => ['nullable', 'boolean'],
        ]);

        $target = User::where('role', 'admin')->find($id);
        if (! $target) {
            return response()->json(['ok' => false, 'error' => 'Admin account not found.'], 404);
        }

        if ((int) $target->id === (int) $request->user()->id) {
            return response()->json([
                'ok' => false,
                'error' => 'Use the account password form to change your own password.',
            ], 422);
        }

        $mustChange = (bool) ($data['must_change'] ?? false);

        $target->forceFill([
            'password' => $data['password'],                  // hashed by the model cast
            'password_set_at' => $mustChange ? null : now(),  // NULL = forced setup at next sign-in
        ])->save();

        // Any live session of that teammate must not outlive the reset.
        \Illuminate\Support\Facades\DB::table('sessions')->where('user_id', $target->id)->delete();

        return response()->json([
            'ok' => true,
            'staff' => $this->staffPayload($target->refresh()),
        ]);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'adminRole' => $user->admin_role,
            'adminStatus' => $user->admin_status,
            'mustSetPassword' => $user->role === 'admin' && $user->password_set_at === null,
        ];
    }

    private function staffPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'adminRole' => $user->admin_role,
            'adminStatus' => $user->admin_status,
            'passwordSet' => $user->password_set_at !== null,
        ];
    }
}
