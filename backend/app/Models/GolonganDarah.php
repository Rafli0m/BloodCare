<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GolonganDarah extends Model
{
    use HasFactory;

    protected $table = 'golongan_darah';

    protected $fillable = [
        'golongan',
        'rhesus',
    ];

    public function pendonor(): HasMany
    {
        return $this->hasMany(Pendonor::class);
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

    public function label(): string
    {
        return $this->golongan.$this->rhesus;
    }
}
