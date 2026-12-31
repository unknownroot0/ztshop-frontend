<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',          // customer | admin
        'group',         // §25.3 purchase segment: retail | wholesale | vip
        'admin_role',    // super_admin, store_manager, ... (see config/roles.php)
        'admin_status',  // active | suspended
        'password_set_at', // NULL = password not claimed yet → forced setup screen
        'addresses',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'password_set_at' => 'datetime',
            'addresses' => 'array',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * RBAC check against the matrix in config/roles.php (mirrors the demo's
     * ROLE_PERMISSIONS in resources/js/lib/data.ts).
     */
    public function hasSection(string $section): bool
    {
        if (! $this->isAdmin()) {
            return false;
        }

        $adminRole = $this->admin_role ?? 'super_admin';

        return in_array(
            $section,
            config("roles.roles.{$adminRole}.sections", []),
            true,
        );
    }
}
