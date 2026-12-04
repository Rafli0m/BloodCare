<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StokDarah extends Model
{
    use HasFactory;

    protected $table = 'stok_darah';

    protected $fillable = [
        'fasilitas_kesehatan_id',
        'golongan_darah_id',
        'jumlah_kantong',
        'lokasi_penyimpanan',
        'tanggal_update',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_update' => 'datetime',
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
