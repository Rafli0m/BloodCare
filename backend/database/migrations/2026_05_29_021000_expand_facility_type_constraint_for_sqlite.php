<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('fasilitas_kesehatan') || DB::getDriverName() !== 'sqlite') {
            return;
        }

        $this->rebuildFacilityTable("'rumah_sakit', 'pmi', 'puskesmas', 'klinik'");
    }

    public function down(): void
    {
        if (! Schema::hasTable('fasilitas_kesehatan') || DB::getDriverName() !== 'sqlite') {
            return;
        }

        $this->rebuildFacilityTable("'rumah_sakit', 'pmi', 'puskesmas'");
    }

    private function rebuildFacilityTable(string $allowedTypes): void
    {
        DB::statement('PRAGMA foreign_keys=OFF');
        DB::statement("
            CREATE TABLE fasilitas_kesehatan_new (
                id integer primary key autoincrement not null,
                nama_faskes varchar not null,
                jenis_faskes varchar check (jenis_faskes in ({$allowedTypes})) not null,
                alamat text not null,
                latitude numeric,
                longitude numeric,
                no_telepon varchar,
                created_at datetime,
                updated_at datetime
            )
        ");
        DB::statement('
            INSERT INTO fasilitas_kesehatan_new (
                id, nama_faskes, jenis_faskes, alamat, latitude, longitude, no_telepon, created_at, updated_at
            )
            SELECT id, nama_faskes, jenis_faskes, alamat, latitude, longitude, no_telepon, created_at, updated_at
            FROM fasilitas_kesehatan
        ');
        DB::statement('DROP TABLE fasilitas_kesehatan');
        DB::statement('ALTER TABLE fasilitas_kesehatan_new RENAME TO fasilitas_kesehatan');
        DB::statement('PRAGMA foreign_keys=ON');
    }
};
