<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('permintaan_darah')) {
            Schema::table('permintaan_darah', function (Blueprint $table) {
                if (! Schema::hasColumn('permintaan_darah', 'nomor_rekam_medis')) {
                    $table->string('nomor_rekam_medis')->nullable()->after('nama_pasien');
                }

                if (! Schema::hasColumn('permintaan_darah', 'ruang_perawatan')) {
                    $table->string('ruang_perawatan')->nullable()->after('nomor_rekam_medis');
                }

                if (! Schema::hasColumn('permintaan_darah', 'diagnosa')) {
                    $table->string('diagnosa')->nullable()->after('ruang_perawatan');
                }
            });
        }

        if (Schema::hasTable('fasilitas_kesehatan') && DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE fasilitas_kesehatan MODIFY jenis_faskes ENUM('rumah_sakit', 'pmi', 'puskesmas', 'klinik') NOT NULL");
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('permintaan_darah')) {
            Schema::table('permintaan_darah', function (Blueprint $table) {
                if (Schema::hasColumn('permintaan_darah', 'diagnosa')) {
                    $table->dropColumn('diagnosa');
                }

                if (Schema::hasColumn('permintaan_darah', 'ruang_perawatan')) {
                    $table->dropColumn('ruang_perawatan');
                }

                if (Schema::hasColumn('permintaan_darah', 'nomor_rekam_medis')) {
                    $table->dropColumn('nomor_rekam_medis');
                }
            });
        }

        if (Schema::hasTable('fasilitas_kesehatan') && DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE fasilitas_kesehatan MODIFY jenis_faskes ENUM('rumah_sakit', 'pmi', 'puskesmas') NOT NULL");
        }
    }
};
