<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PermintaanDarah extends Model
{
    use HasFactory;

    protected $table = 'permintaan_darah';

    protected $fillable = [
        'fasilitas_kesehatan_id',
        'nama_pasien',
        'nomor_rekam_medis',
        'ruang_perawatan',
        'diagnosa',
        'golongan_darah_id',
        'jumlah_kantong',
        'tingkat_urgensi',
        'status',
        'tanggal_permintaan',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_permintaan' => 'datetime',
            'jumlah_kantong' => 'integer',
        ];
    }

    public function fasilitasKesehatan(): BelongsTo
    {
        return $this->belongsTo(FasilitasKesehatan::class);
    }

    public function golonganDarah(): BelongsTo
    {
        return $this->belongsTo(GolonganDarah::class);
    }
}
