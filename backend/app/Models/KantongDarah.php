<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KantongDarah extends Model
{
    use HasFactory;

    protected $table = 'kantong_darah';

    protected $fillable = [
        'kode_kantong',
        'golongan_darah_id',
        'fasilitas_kesehatan_id',
        'tanggal_donor',
        'tanggal_kedaluwarsa',
        'lokasi_penyimpanan',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_donor' => 'date',
            'tanggal_kedaluwarsa' => 'date',
        ];
    }

    public function golonganDarah(): BelongsTo
    {
        return $this->belongsTo(GolonganDarah::class);
    }

    public function fasilitasKesehatan(): BelongsTo
    {
        return $this->belongsTo(FasilitasKesehatan::class);
    }
}
