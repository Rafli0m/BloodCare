<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FasilitasKesehatan extends Model
{
    use HasFactory;

    protected $table = 'fasilitas_kesehatan';

    protected $fillable = [
        'nama_faskes',
        'jenis_faskes',
        'alamat',
        'latitude',
        'longitude',
        'no_telepon',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }

    public function stokDarah(): HasMany
    {
        return $this->hasMany(StokDarah::class);
    }

    public function kantongDarah(): HasMany
    {
        return $this->hasMany(KantongDarah::class);
    }

    public function permintaanDarah(): HasMany
    {
        return $this->hasMany(PermintaanDarah::class);
    }

    public function donorDarah(): HasMany
    {
        return $this->hasMany(DonorDarah::class);
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'fasilitas_kesehatan_user')
            ->withPivot('jabatan')
            ->withTimestamps();
    }
}
