<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<\App\Models\User>
 */
class UserFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'email_verified_at' => now(),
            /* Phase 5 de-demo — every seeded account gets a random password that
               is never displayed or published; real access is created through
               the admin setup / invite flow instead of known demo credentials. */
            'password' => Hash::make(Str::random(24)),
            'role' => 'customer',
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * An admin account for the RBAC demo (see config/roles.php).
     *
     * password_set_at stays NULL: seeded staff have unusable random passwords,
     * so the console is locked until the owning Super Admin completes the
     * first-run setup (ADMIN_SETUP_TOKEN) and then issues real passwords to
     * the rest of the team from Admin Users.
     */
    public function admin(string $adminRole = 'super_admin'): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'admin',
            'admin_role' => $adminRole,
            'admin_status' => 'active',
            'password_set_at' => null,
        ]);
    }
}
