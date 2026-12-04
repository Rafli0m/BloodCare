<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Pendonor extends Model
{
    use HasFactory;

    protected $table = 'pendonor';

    protected $fillable = [
        'user_id',
        'nik',
        'alamat',
        'tanggal_lahir',
        'jenis_kelamin',
        'golongan_darah_id',
        'berat_badan',
        'riwayat_penyakit',
        'tanggal_donor_terakhir',
        'status_donor',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_lahir' => 'date',
            'tanggal_donor_terakhir' => 'date',
            'berat_badan' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function golonganDarah(): BelongsTo
    {
        return $this->belongsTo(GolonganDarah::class);
    }

    public function donorDarah(): HasMany
    {
        return $this->hasMany(DonorDarah::class);
    }
}
