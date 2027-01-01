<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * First-run admin password setup (hosting readiness).
 *
 * `password_set_at` is NULL until the account owner (or the owning Super
 * Admin, for other staff) claims a real password:
 *
 *   - seeded staff accounts ship with unusable random passwords and
 *     password_set_at = NULL — nobody can reach the console until the Super
 *     Admin completes the first-run setup (ADMIN_SETUP_TOKEN from .env);
 *   - after a Super Admin resets a teammate's password, the column flips
 *     back to NULL so that teammate must set their own password at next
 *     sign-in (forced, server-enforced — see EnsureStaffReady).
 *
 * Additive + nullable, so the zero-touch bootstrap applies it cleanly to
 * existing installs (those admins simply get the forced setup screen).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('password_set_at')->nullable()->after('password');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('password_set_at');
        });
    }
};
