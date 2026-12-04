<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DonorDarah extends Model
{
    use HasFactory;

    protected $table = 'donor_darah';

    protected $fillable = [
        'pendonor_id',
        'fasilitas_kesehatan_id',
        'tanggal_donor',
        'jumlah_kantong',
        'status',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_donor' => 'date',
            'jumlah_kantong' => 'integer',
        ];
    }

    public function pendonor(): BelongsTo
    {
        return $this->belongsTo(Pendonor::class);
    }

    public function fasilitasKesehatan(): BelongsTo
    {
        return $this->belongsTo(FasilitasKesehatan::class);
    }
}
