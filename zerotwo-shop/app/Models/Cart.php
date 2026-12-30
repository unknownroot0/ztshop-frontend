<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Server-side cart (Phase 4). Identity: a random 40-char token stored in a
 * cookie for guests; when Laravel authentication is enabled the cart attaches
 * to the user and merges the guest token on login.
 */
class Cart extends Model
{
    protected $fillable = ['token', 'user_id'];

    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Resolve (or lazily create) the cart for a token + optional user. */
    public static function resolveFor(?string $token, ?int $userId): self
    {
        if ($userId) {
            $byUser = static::query()->where('user_id', $userId)->first();
            if ($byUser) {
                if ($token && $token !== $byUser->token) {
                    $guest = static::query()->where('token', $token)->first();
                    if ($guest && $guest->id !== $byUser->id) {
                        // merge guest items into the user cart, then drop it
                        CartItem::query()->where('cart_id', $guest->id)->update(['cart_id' => $byUser->id]);
                        $guest->delete();
                    }
                }
                return $byUser;
            }
        }
        $byToken = $token ? static::query()->where('token', $token)->first() : null;
        if ($byToken) {
            if ($userId) {
                $byToken->user_id = $userId;
                $byToken->save();
            }
            return $byToken;
        }
        return static::create([
            'token' => $token ?: bin2hex(random_bytes(20)),
            'user_id' => $userId,
        ]);
    }
}
