<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('golongan_darah', function (Blueprint $table) {
            $table->id();
            $table->enum('golongan', ['A', 'B', 'AB', 'O']);
            $table->enum('rhesus', ['+', '-']);
            $table->timestamps();

            $table->unique(['golongan', 'rhesus']);
        });

        Schema::create('fasilitas_kesehatan', function (Blueprint $table) {
            $table->id();
            $table->string('nama_faskes');
            $table->enum('jenis_faskes', ['rumah_sakit', 'pmi', 'puskesmas', 'klinik']);
            $table->text('alamat');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('no_telepon', 30)->nullable();
            $table->timestamps();
        });

        Schema::create('pendonor', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('nik', 32)->unique();
            $table->text('alamat');
            $table->date('tanggal_lahir');
            $table->enum('jenis_kelamin', ['L', 'P']);
            $table->foreignId('golongan_darah_id')->constrained('golongan_darah')->restrictOnDelete();
            $table->decimal('berat_badan', 5, 2);
            $table->text('riwayat_penyakit')->nullable();
            $table->date('tanggal_donor_terakhir')->nullable();
            $table->enum('status_donor', ['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])->default('tersedia');
            $table->timestamps();
        });

        Schema::create('stok_darah', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fasilitas_kesehatan_id')->constrained('fasilitas_kesehatan')->cascadeOnDelete();
            $table->foreignId('golongan_darah_id')->constrained('golongan_darah')->restrictOnDelete();
            $table->unsignedInteger('jumlah_kantong')->default(0);
            $table->string('lokasi_penyimpanan')->nullable();
            $table->timestamp('tanggal_update')->useCurrent();
            $table->timestamps();

            $table->unique(['fasilitas_kesehatan_id', 'golongan_darah_id']);
        });

        Schema::create('kantong_darah', function (Blueprint $table) {
            $table->id();
            $table->string('kode_kantong')->unique();
            $table->foreignId('golongan_darah_id')->constrained('golongan_darah')->restrictOnDelete();
            $table->foreignId('fasilitas_kesehatan_id')->constrained('fasilitas_kesehatan')->cascadeOnDelete();
            $table->date('tanggal_donor');
            $table->date('tanggal_kedaluwarsa');
            $table->string('lokasi_penyimpanan')->nullable();
            $table->enum('status', ['tersedia', 'digunakan', 'expired'])->default('tersedia');
            $table->timestamps();
        });

        Schema::create('permintaan_darah', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fasilitas_kesehatan_id')->constrained('fasilitas_kesehatan')->cascadeOnDelete();
            $table->string('nama_pasien');
            $table->string('nomor_rekam_medis')->nullable();
            $table->string('ruang_perawatan')->nullable();
            $table->string('diagnosa')->nullable();
            $table->foreignId('golongan_darah_id')->constrained('golongan_darah')->restrictOnDelete();
            $table->unsignedInteger('jumlah_kantong');
            $table->enum('tingkat_urgensi', ['rendah', 'sedang', 'darurat'])->default('sedang');
            $table->enum('status', ['menunggu', 'diproses', 'diterima', 'ditolak', 'selesai'])->default('menunggu');
            $table->timestamp('tanggal_permintaan')->useCurrent();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });

        Schema::create('donor_darah', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pendonor_id')->constrained('pendonor')->cascadeOnDelete();
            $table->foreignId('fasilitas_kesehatan_id')->constrained('fasilitas_kesehatan')->cascadeOnDelete();
            $table->date('tanggal_donor');
            $table->unsignedInteger('jumlah_kantong')->default(1);
            $table->enum('status', ['berhasil', 'gagal'])->default('berhasil');
            $table->text('catatan')->nullable();
            $table->timestamps();
        });

        Schema::create('notifikasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('judul');
            $table->text('pesan');
            $table->enum('status_baca', ['dibaca', 'belum'])->default('belum');
            $table->timestamps();
        });

        Schema::create('log_aktivitas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('aktivitas');
            $table->timestamp('waktu')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('log_aktivitas');
        Schema::dropIfExists('notifikasi');
        Schema::dropIfExists('donor_darah');
        Schema::dropIfExists('permintaan_darah');
        Schema::dropIfExists('kantong_darah');
        Schema::dropIfExists('stok_darah');
        Schema::dropIfExists('pendonor');
        Schema::dropIfExists('fasilitas_kesehatan');
        Schema::dropIfExists('golongan_darah');
    }
};
