<?php

namespace Database\Seeders;

use App\Models\DonorDarah;
use App\Models\FasilitasKesehatan;
use App\Models\GolonganDarah;
use App\Models\KantongDarah;
use App\Models\LogAktivitas;
use App\Models\Notifikasi;
use App\Models\Pendonor;
use App\Models\Permission;
use App\Models\PermintaanDarah;
use App\Models\Role;
use App\Models\StokDarah;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $bloodTypes = collect([
            ['golongan' => 'A', 'rhesus' => '+'],
            ['golongan' => 'A', 'rhesus' => '-'],
            ['golongan' => 'B', 'rhesus' => '+'],
            ['golongan' => 'B', 'rhesus' => '-'],
            ['golongan' => 'AB', 'rhesus' => '+'],
            ['golongan' => 'AB', 'rhesus' => '-'],
            ['golongan' => 'O', 'rhesus' => '+'],
            ['golongan' => 'O', 'rhesus' => '-'],
        ])->mapWithKeys(function (array $type) {
            $record = GolonganDarah::query()->updateOrCreate($type);

            return [$type['golongan'].$type['rhesus'] => $record];
        });

        $pmi = FasilitasKesehatan::query()->updateOrCreate(['nama_faskes' => 'PMI Kota Semarang'], [
            'nama_faskes' => 'PMI Kota Semarang',
            'jenis_faskes' => 'pmi',
            'alamat' => 'Jl. Mgr. Sugiyopranoto No. 31, Semarang',
            'latitude' => -6.9878000,
            'longitude' => 110.4147000,
            'no_telepon' => '024-3541234',
        ]);

        $rsud = FasilitasKesehatan::query()->updateOrCreate(['nama_faskes' => 'RSUD Kota Semarang'], [
            'nama_faskes' => 'RSUD Kota Semarang',
            'jenis_faskes' => 'rumah_sakit',
            'alamat' => 'Jl. Fatmawati No. 1, Semarang',
            'latitude' => -7.0079000,
            'longitude' => 110.4592000,
            'no_telepon' => '024-6711500',
        ]);

        $puskesmas = FasilitasKesehatan::query()->updateOrCreate(['nama_faskes' => 'Puskesmas Candilama'], [
            'nama_faskes' => 'Puskesmas Candilama',
            'jenis_faskes' => 'puskesmas',
            'alamat' => 'Jl. Dr. Wahidin, Candisari, Semarang',
            'latitude' => -7.0072000,
            'longitude' => 110.4230000,
            'no_telepon' => '024-8312150',
        ]);

        $klinik = FasilitasKesehatan::query()->updateOrCreate(['nama_faskes' => 'Klinik Sehat Utama'], [
            'nama_faskes' => 'Klinik Sehat Utama',
            'jenis_faskes' => 'klinik',
            'alamat' => 'Jl. Majapahit No. 45, Semarang',
            'latitude' => -6.9975000,
            'longitude' => 110.4550000,
            'no_telepon' => '024-7650001',
        ]);

        $permissions = collect([
            ['name' => 'manage_users', 'label' => 'Kelola pengguna', 'group_name' => 'Administrasi'],
            ['name' => 'manage_roles', 'label' => 'Kelola role dan permission', 'group_name' => 'Administrasi'],
            ['name' => 'manage_facilities', 'label' => 'Kelola fasilitas kesehatan', 'group_name' => 'Administrasi'],
            ['name' => 'manage_donors', 'label' => 'Kelola pendonor', 'group_name' => 'Donor'],
            ['name' => 'manage_blood_stock', 'label' => 'Kelola stok darah', 'group_name' => 'Stok'],
            ['name' => 'manage_blood_bags', 'label' => 'Kelola kantong darah', 'group_name' => 'Stok'],
            ['name' => 'create_blood_requests', 'label' => 'Buat permintaan darah', 'group_name' => 'Permintaan'],
            ['name' => 'process_blood_requests', 'label' => 'Proses permintaan darah', 'group_name' => 'Permintaan'],
            ['name' => 'search_blood_stock', 'label' => 'Cari stok darah', 'group_name' => 'Pencarian'],
            ['name' => 'search_donors', 'label' => 'Cari pendonor', 'group_name' => 'Pencarian'],
            ['name' => 'send_notifications', 'label' => 'Kirim notifikasi donor', 'group_name' => 'Notifikasi'],
            ['name' => 'view_reports', 'label' => 'Lihat laporan', 'group_name' => 'Laporan'],
            ['name' => 'view_own_notifications', 'label' => 'Lihat notifikasi sendiri', 'group_name' => 'Akun'],
            ['name' => 'view_own_donor_history', 'label' => 'Lihat riwayat donor sendiri', 'group_name' => 'Akun'],
        ])->mapWithKeys(function (array $permission) {
            $record = Permission::query()->updateOrCreate(
                ['name' => $permission['name']],
                $permission,
            );

            return [$permission['name'] => $record];
        });

        $roleDefinitions = [
            'super_admin' => [
                'label' => 'Super Admin',
                'description' => 'Mengelola seluruh data, role, user, fasilitas, stok, donor, dan laporan.',
                'permissions' => $permissions->keys()->all(),
            ],
            'admin_pmi' => [
                'label' => 'Admin PMI',
                'description' => 'Mengelola stok darah PMI, kantong darah, pendonor, permintaan masuk, dan notifikasi donor.',
                'permissions' => [
                    'manage_donors',
                    'manage_blood_stock',
                    'manage_blood_bags',
                    'process_blood_requests',
                    'search_blood_stock',
                    'search_donors',
                    'send_notifications',
                    'view_reports',
                ],
            ],
            'admin_faskes' => [
                'label' => 'Admin Faskes',
                'description' => 'Mengelola stok lokal fasilitas kesehatan, membuat permintaan darah, dan mencari stok atau donor.',
                'permissions' => [
                    'manage_blood_stock',
                    'create_blood_requests',
                    'search_blood_stock',
                    'search_donors',
                    'view_reports',
                ],
            ],
            'pendonor' => [
                'label' => 'Pendonor',
                'description' => 'Melihat notifikasi kebutuhan darah dan riwayat donor pribadi.',
                'permissions' => [
                    'view_own_notifications',
                    'view_own_donor_history',
                ],
            ],
        ];

        $roles = collect($roleDefinitions)->mapWithKeys(function (array $definition, string $name) use ($permissions) {
            $role = Role::query()->updateOrCreate(
                ['name' => $name],
                [
                    'label' => $definition['label'],
                    'description' => $definition['description'],
                ],
            );

            $role->permissions()->sync(
                collect($definition['permissions'])->map(fn (string $permission) => $permissions[$permission]->id)->all()
            );

            return [$name => $role];
        });

        $users = collect([
            'super' => [
                'name' => 'Super Admin BloodCare',
                'email' => 'superadmin@bloodcare.test',
                'role' => 'super_admin',
                'no_hp' => '081100000001',
            ],
            'pmi' => [
                'name' => 'Admin PMI Semarang',
                'email' => 'admin.pmi@bloodcare.test',
                'role' => 'admin_pmi',
                'no_hp' => '081100000002',
            ],
            'rs' => [
                'name' => 'Admin Faskes RSUD Semarang',
                'email' => 'admin.rs@bloodcare.test',
                'role' => 'admin_rs',
                'no_hp' => '081100000003',
            ],
            'puskesmas' => [
                'name' => 'Admin Faskes Puskesmas Candilama',
                'email' => 'admin.puskesmas@bloodcare.test',
                'role' => 'admin_puskesmas',
                'no_hp' => '081100000004',
            ],
            'klinik' => [
                'name' => 'Admin Faskes Klinik Sehat Utama',
                'email' => 'admin.klinik@bloodcare.test',
                'role' => 'admin_rs',
                'no_hp' => '081100000005',
            ],
            'andi' => [
                'name' => 'Andi Pratama',
                'email' => 'andi@bloodcare.test',
                'role' => 'pendonor',
                'no_hp' => '081234567890',
            ],
            'siti' => [
                'name' => 'Siti Rahma',
                'email' => 'siti@bloodcare.test',
                'role' => 'pendonor',
                'no_hp' => '082234567890',
            ],
        ])->map(function (array $user) {
            $record = User::query()->updateOrCreate(
                ['email' => $user['email']],
                [
                    ...$user,
                    'password' => Hash::make('password'),
                ],
            );

            if (! $record->email_verified_at) {
                $record->forceFill(['email_verified_at' => now()])->save();
            }

            return $record;
        });

        $users['super']->roles()->syncWithoutDetaching([$roles['super_admin']->id]);
        $users['pmi']->roles()->syncWithoutDetaching([$roles['admin_pmi']->id]);
        $users['rs']->roles()->syncWithoutDetaching([$roles['admin_faskes']->id]);
        $users['puskesmas']->roles()->syncWithoutDetaching([$roles['admin_faskes']->id]);
        $users['klinik']->roles()->syncWithoutDetaching([$roles['admin_faskes']->id]);
        $users['andi']->roles()->syncWithoutDetaching([$roles['pendonor']->id]);
        $users['siti']->roles()->syncWithoutDetaching([$roles['pendonor']->id]);

        $pmi->users()->syncWithoutDetaching([$users['pmi']->id => ['jabatan' => 'Admin stok PMI']]);
        $rsud->users()->syncWithoutDetaching([
            $users['rs']->id => ['jabatan' => 'Admin bank darah RS'],
        ]);
        $puskesmas->users()->syncWithoutDetaching([$users['puskesmas']->id => ['jabatan' => 'Admin stok puskesmas']]);
        $klinik->users()->syncWithoutDetaching([$users['klinik']->id => ['jabatan' => 'Admin layanan klinik']]);

        User::query()
            ->whereIn('email', ['petugas@bloodcare.test', 'masyarakat@bloodcare.test'])
            ->get()
            ->each(function (User $user) {
                $user->roles()->detach();
                $user->fasilitasKesehatan()->detach();
                $user->delete();
            });

        Role::query()
            ->whereIn('name', ['admin_rs', 'admin_puskesmas', 'petugas_medis', 'masyarakat'])
            ->delete();

        $andi = Pendonor::query()->updateOrCreate(['nik' => '3374010101900001'], [
            'user_id' => $users['andi']->id,
            'alamat' => 'Tembalang, Semarang',
            'tanggal_lahir' => '1990-01-01',
            'jenis_kelamin' => 'L',
            'golongan_darah_id' => $bloodTypes['O+']->id,
            'berat_badan' => 72,
            'riwayat_penyakit' => null,
            'tanggal_donor_terakhir' => now()->subMonths(4)->toDateString(),
            'status_donor' => 'tersedia',
        ]);

        $siti = Pendonor::query()->updateOrCreate(['nik' => '3374021202920002'], [
            'user_id' => $users['siti']->id,
            'alamat' => 'Candisari, Semarang',
            'tanggal_lahir' => '1992-02-12',
            'jenis_kelamin' => 'P',
            'golongan_darah_id' => $bloodTypes['B+']->id,
            'berat_badan' => 58,
            'riwayat_penyakit' => 'Tidak ada',
            'tanggal_donor_terakhir' => now()->subMonths(5)->toDateString(),
            'status_donor' => 'tersedia',
        ]);

        collect([
            [$pmi, 'A+', 24, 'Cold room A1'],
            [$pmi, 'A-', 4, 'Cold room A2'],
            [$pmi, 'B+', 18, 'Cold room B1'],
            [$pmi, 'B-', 3, 'Cold room B2'],
            [$pmi, 'AB+', 7, 'Cold room AB'],
            [$pmi, 'O+', 31, 'Cold room O1'],
            [$pmi, 'O-', 5, 'Cold room O2'],
            [$rsud, 'A+', 8, 'Bank darah RSUD'],
            [$rsud, 'B+', 2, 'Bank darah RSUD'],
            [$rsud, 'O+', 6, 'Bank darah RSUD'],
            [$puskesmas, 'O+', 2, 'Lemari pendingin utama'],
            [$puskesmas, 'B+', 1, 'Lemari pendingin utama'],
            [$klinik, 'A+', 1, 'Lemari pendingin klinik'],
        ])->each(function (array $stock) use ($bloodTypes) {
            [$facility, $type, $quantity, $location] = $stock;

            StokDarah::query()->updateOrCreate([
                'fasilitas_kesehatan_id' => $facility->id,
                'golongan_darah_id' => $bloodTypes[$type]->id,
            ], [
                'jumlah_kantong' => $quantity,
                'lokasi_penyimpanan' => $location,
                'tanggal_update' => now(),
            ]);
        });

        collect([
            [
                'kode_kantong' => 'BC-PMI-OPO-0001',
                'golongan_darah_id' => $bloodTypes['O+']->id,
                'fasilitas_kesehatan_id' => $pmi->id,
                'tanggal_donor' => now()->subDays(12)->toDateString(),
                'tanggal_kedaluwarsa' => now()->addDays(23)->toDateString(),
                'lokasi_penyimpanan' => 'Cold room O1',
                'status' => 'tersedia',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_kantong' => 'BC-RSUD-BPO-0001',
                'golongan_darah_id' => $bloodTypes['B+']->id,
                'fasilitas_kesehatan_id' => $rsud->id,
                'tanggal_donor' => now()->subDays(27)->toDateString(),
                'tanggal_kedaluwarsa' => now()->addDays(8)->toDateString(),
                'lokasi_penyimpanan' => 'Bank darah RSUD',
                'status' => 'tersedia',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'kode_kantong' => 'BC-PKM-OPN-0001',
                'golongan_darah_id' => $bloodTypes['O-']->id,
                'fasilitas_kesehatan_id' => $puskesmas->id,
                'tanggal_donor' => now()->subDays(40)->toDateString(),
                'tanggal_kedaluwarsa' => now()->subDays(5)->toDateString(),
                'lokasi_penyimpanan' => 'Lemari pendingin utama',
                'status' => 'expired',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ])->each(fn (array $bag) => KantongDarah::query()->updateOrCreate(
            ['kode_kantong' => $bag['kode_kantong']],
            collect($bag)->except(['kode_kantong', 'created_at', 'updated_at'])->all(),
        ));

        PermintaanDarah::query()->updateOrCreate([
            'fasilitas_kesehatan_id' => $rsud->id,
            'nama_pasien' => 'Pasien Darurat 001',
            'golongan_darah_id' => $bloodTypes['B+']->id,
        ], [
            'fasilitas_kesehatan_id' => $rsud->id,
            'nama_pasien' => 'Pasien Darurat 001',
            'nomor_rekam_medis' => 'RM-RSUD-0001',
            'ruang_perawatan' => 'OK CITO',
            'diagnosa' => 'Perdarahan akut',
            'golongan_darah_id' => $bloodTypes['B+']->id,
            'jumlah_kantong' => 3,
            'tingkat_urgensi' => 'darurat',
            'status' => 'diproses',
            'tanggal_permintaan' => now()->subHours(2),
            'catatan' => 'Kebutuhan operasi CITO.',
        ]);

        PermintaanDarah::query()->updateOrCreate([
            'fasilitas_kesehatan_id' => $puskesmas->id,
            'nama_pasien' => 'Pasien Rawat Jalan 002',
            'golongan_darah_id' => $bloodTypes['O+']->id,
        ], [
            'fasilitas_kesehatan_id' => $puskesmas->id,
            'nama_pasien' => 'Pasien Rawat Jalan 002',
            'nomor_rekam_medis' => 'RM-PKM-0002',
            'ruang_perawatan' => 'UGD',
            'diagnosa' => 'Anemia berat',
            'golongan_darah_id' => $bloodTypes['O+']->id,
            'jumlah_kantong' => 2,
            'tingkat_urgensi' => 'sedang',
            'status' => 'menunggu',
            'tanggal_permintaan' => now()->subDay(),
            'catatan' => null,
        ]);

        DonorDarah::query()->updateOrCreate([
            'pendonor_id' => $andi->id,
            'fasilitas_kesehatan_id' => $pmi->id,
            'tanggal_donor' => now()->subMonths(4)->toDateString(),
        ], [
            'jumlah_kantong' => 1,
            'status' => 'berhasil',
            'catatan' => 'Donor rutin.',
        ]);

        DonorDarah::query()->updateOrCreate([
            'pendonor_id' => $siti->id,
            'fasilitas_kesehatan_id' => $rsud->id,
            'tanggal_donor' => now()->subMonths(5)->toDateString(),
        ], [
            'jumlah_kantong' => 1,
            'status' => 'berhasil',
            'catatan' => 'Donor pengganti keluarga pasien.',
        ]);

        Notifikasi::query()->updateOrCreate([
            'user_id' => $users['siti']->id,
            'judul' => 'Kebutuhan darah B+',
        ], [
            'pesan' => 'Dibutuhkan donor darah B+ di RSUD Kota Semarang. Apakah Anda bersedia menjadi pendonor?',
            'status_baca' => 'belum',
        ]);

        LogAktivitas::query()->firstOrCreate([
            'user_id' => $users['pmi']->id,
            'aktivitas' => 'Memperbarui stok darah awal BloodCare.',
        ], [
            'waktu' => now(),
        ]);
    }
}
