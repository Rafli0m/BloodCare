<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role', 'no_hp'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Explicit hidden attributes for defense in depth against serialization leaks.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    public const ROLE_SLUGS = [
        'super_admin' => 'super-admin',
        'admin_pmi' => 'admin-pmi',
        'admin_faskes' => 'admin-faskes',
        'pendonor' => 'pendonor',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function pendonor(): HasOne
    {
        return $this->hasOne(Pendonor::class);
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)->withTimestamps();
    }

    public function fasilitasKesehatan(): BelongsToMany
    {
        return $this->belongsToMany(FasilitasKesehatan::class, 'fasilitas_kesehatan_user')
            ->withPivot('jabatan')
            ->withTimestamps();
    }

    public function notifikasi(): HasMany
    {
        return $this->hasMany(Notifikasi::class);
    }

    public function logAktivitas(): HasMany
    {
        return $this->hasMany(LogAktivitas::class);
    }

    public function hasRole(string $role): bool
    {
        return $this->roles->contains('name', $role);
    }

    public function hasPermission(string $permission): bool
    {
        return $this->roles()
            ->whereHas('permissions', fn ($query) => $query->where('name', $permission))
            ->exists();
    }

    public function primaryRoleName(): ?string
    {
        return $this->roles()->orderBy('roles.id')->value('name');
    }

    public function primaryRoleSlug(): ?string
    {
        $role = $this->primaryRoleName();

        return $role ? self::ROLE_SLUGS[$role] ?? str_replace('_', '-', $role) : null;
    }
}
