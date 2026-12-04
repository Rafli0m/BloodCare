<?php

namespace Tests\Feature;

use App\Models\FasilitasKesehatan;
use App\Models\GolonganDarah;
use App\Models\KantongDarah;
use App\Models\PermintaanDarah;
use App\Models\Role;
use App\Models\StokDarah;
use App\Models\User;
use App\Notifications\DonorNeedMailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class BloodCareApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_endpoint_returns_seeded_summary(): void
    {
        $this->seed();

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('summary.fasilitas', 4)
            ->assertJsonPath('summary.donor_aktif', 2)
            ->assertJsonStructure([
                'summary' => [
                    'total_stok',
                    'stok_menipis',
                    'kantong_kedaluwarsa',
                    'permintaan_aktif',
                    'donor_aktif',
                    'fasilitas',
                ],
                'stock_by_blood_type',
                'low_stocks',
                'recent_requests',
            ]);
    }

    public function test_stock_search_filters_by_blood_type_and_minimum_bags(): void
    {
        $this->seed();

        $response = $this->getJson('/api/stok-darah/search?golongan=B&rhesus=%2B&jumlah_kantong=3')
            ->assertOk()
            ->assertJsonFragment(['golongan' => 'B+']);

        $this->assertTrue(
            collect($response->json('data'))->every(
                fn (array $stock) => $stock['golongan'] === 'B+' && $stock['jumlah_kantong'] >= 3
            )
        );
    }

    public function test_emergency_blood_request_can_be_created(): void
    {
        $this->seed();

        $adminRs = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'rumah_sakit')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $this->actingAs($adminRs)->postJson('/api/permintaan-darah/darurat', [
            'fasilitas_kesehatan_id' => $facility->id,
            'nama_pasien' => 'Pasien Test Darurat',
            'golongan_darah_id' => $bloodType->id,
            'jumlah_kantong' => 2,
            'tingkat_urgensi' => 'darurat',
            'catatan' => 'Dibuat dari feature test.',
        ])
            ->assertCreated()
            ->assertJsonPath('message', 'Permintaan darah berhasil dibuat.')
            ->assertJsonPath('data.status', 'menunggu');

        $this->assertDatabaseHas('permintaan_darah', [
            'nama_pasien' => 'Pasien Test Darurat',
            'status' => 'menunggu',
        ]);
    }

    public function test_guest_cannot_create_emergency_blood_request(): void
    {
        $this->seed();

        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'rumah_sakit')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $this->postJson('/api/permintaan-darah/darurat', [
            'fasilitas_kesehatan_id' => $facility->id,
            'nama_pasien' => 'Pasien Test Darurat',
            'golongan_darah_id' => $bloodType->id,
            'jumlah_kantong' => 2,
            'tingkat_urgensi' => 'darurat',
        ])->assertUnauthorized();
    }

    public function test_public_donor_search_does_not_expose_phone_numbers(): void
    {
        $this->seed();

        $response = $this->getJson('/api/pendonor/search?golongan=O&rhesus=%2B')
            ->assertOk()
            ->assertJsonFragment(['nama' => 'Andi Pratama']);

        $this->assertArrayNotHasKey('no_hp', $response->json('data.0'));
    }

    public function test_access_matrix_lists_roles_and_permissions(): void
    {
        $this->seed();

        $this->getJson('/api/access-matrix')
            ->assertOk()
            ->assertJsonFragment(['name' => 'super_admin'])
            ->assertJsonFragment(['name' => 'admin_pmi'])
            ->assertJsonFragment(['name' => 'admin_faskes'])
            ->assertJsonFragment(['name' => 'pendonor'])
            ->assertJsonFragment(['name' => 'process_blood_requests']);
    }

    public function test_role_pages_render_from_web_routes(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();

        foreach ([
            'super-admin',
            'admin-pmi',
            'admin-faskes',
            'pendonor',
        ] as $role) {
            $this->actingAs($superAdmin)->get("/roles/{$role}")->assertOk();
        }
    }

    public function test_guest_role_page_redirects_to_login(): void
    {
        $this->get('/roles/admin-pmi')->assertRedirect('/login');
    }

    public function test_guest_can_register_as_pending_donor(): void
    {
        $this->seed();

        $bloodType = GolonganDarah::query()->where('golongan', 'AB')->where('rhesus', '+')->firstOrFail();

        $this->postJson('/register', [
            'name' => 'Donor Baru',
            'email' => 'donor.baru@bloodcare.test',
            'password' => 'password',
            'no_hp' => '081255550000',
            'nik' => '3374010101900999',
            'alamat' => 'Semarang',
            'tanggal_lahir' => '1994-04-10',
            'jenis_kelamin' => 'L',
            'golongan_darah_id' => $bloodType->id,
            'berat_badan' => 70,
            'riwayat_penyakit' => 'Tidak ada',
        ])
            ->assertCreated()
            ->assertJsonPath('message', 'Registrasi pendonor berhasil.')
            ->assertJsonPath('user.primary_role', 'pendonor')
            ->assertJsonPath('donor.status_donor', 'menunggu_verifikasi');

        $this->assertDatabaseHas('users', [
            'email' => 'donor.baru@bloodcare.test',
            'no_hp' => '081255550000',
        ]);
        $this->assertDatabaseHas('pendonor', [
            'nik' => '3374010101900999',
            'status_donor' => 'menunggu_verifikasi',
        ]);
    }

    public function test_login_returns_user_role_url(): void
    {
        $this->seed();

        $this->postJson('/login', [
            'email' => 'admin.rs@bloodcare.test',
            'password' => 'password',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Login berhasil.')
            ->assertJsonPath('user.primary_role', 'admin_faskes')
            ->assertJsonPath('user.role_url', '/roles/admin-faskes');
    }

    public function test_authenticated_user_is_redirected_to_own_role_page(): void
    {
        $this->seed();

        $adminRs = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();

        $this->actingAs($adminRs)
            ->get('/roles/admin-pmi')
            ->assertRedirect('/roles/admin-faskes');
    }

    public function test_authenticated_role_dashboard_returns_scoped_operational_data(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();

        $this->actingAs($adminPmi)
            ->getJson('/api/role-dashboard')
            ->assertOk()
            ->assertJsonPath('user.role', 'admin_pmi')
            ->assertJsonPath('user.fasilitas_kesehatan.0.nama_faskes', 'PMI Kota Semarang')
            ->assertJsonStructure([
                'stocks',
                'requests',
                'donors',
                'blood_bags',
                'reports' => [
                    'stock_by_blood_type',
                    'bag_by_status',
                    'requests_by_status',
                    'distribution_by_blood_type',
                ],
            ]);
    }

    public function test_pendonor_can_update_profile_and_status_with_extended_states(): void
    {
        $this->seed();

        $pendonor = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $this->actingAs($pendonor)
            ->patchJson('/api/pendonor/me/profile', [
                'name' => 'Andi Pratama Update',
                'email' => 'andi.update@bloodcare.test',
                'password' => 'password',
                'no_hp' => '081255551111',
                'nik' => '3374010101900001',
                'alamat' => 'Tembalang Baru, Semarang',
                'tanggal_lahir' => '1990-01-01',
                'jenis_kelamin' => 'L',
                'golongan_darah_id' => $bloodType->id,
                'berat_badan' => 73,
                'riwayat_penyakit' => 'Tidak ada',
                'status_donor' => 'sedang_donor',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Profil pendonor berhasil diperbarui.')
            ->assertJsonPath('data.status_donor', 'sedang_donor')
            ->assertJsonPath('data.email', 'andi.update@bloodcare.test');

        $this->actingAs($pendonor)
            ->patchJson('/api/pendonor/me/status', [
                'status_donor' => 'menunggu_verifikasi',
            ])
            ->assertOk()
            ->assertJsonPath('data.status_donor', 'menunggu_verifikasi');
    }

    public function test_super_admin_role_dashboard_returns_oversight_data(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();

        $this->actingAs($superAdmin)
            ->getJson('/api/role-dashboard')
            ->assertOk()
            ->assertJsonPath('user.role', 'super_admin')
            ->assertJsonStructure([
                'users',
                'facilities',
                'stocks',
                'requests',
                'blood_types',
                'facility_types',
                'reports' => [
                    'users_by_role',
                    'stock_by_facility',
                    'requests_by_status',
                    'donors_by_status',
                ],
                'activity_logs',
            ]);
    }

    public function test_super_admin_can_update_user_with_valid_admin_faskes_scope(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $adminFaskes = User::query()->where('email', 'admin.puskesmas@bloodcare.test')->firstOrFail();
        $role = Role::query()->where('name', 'admin_faskes')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'rumah_sakit')->firstOrFail();

        $this->actingAs($superAdmin)
            ->patchJson("/api/users/{$adminFaskes->id}", [
                'name' => 'Admin Faskes Update',
                'email' => 'admin.faskes.update@bloodcare.test',
                'no_hp' => '081299990000',
                'role_id' => $role->id,
                'fasilitas_kesehatan_id' => $facility->id,
                'jabatan' => 'Admin layanan faskes',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'User berhasil diperbarui.')
            ->assertJsonPath('data.email', 'admin.faskes.update@bloodcare.test');

        $this->assertDatabaseHas('users', [
            'id' => $adminFaskes->id,
            'email' => 'admin.faskes.update@bloodcare.test',
            'role' => 'admin_rs',
        ]);
        $this->assertDatabaseHas('fasilitas_kesehatan_user', [
            'user_id' => $adminFaskes->id,
            'fasilitas_kesehatan_id' => $facility->id,
            'jabatan' => 'Admin layanan faskes',
        ]);
    }

    public function test_super_admin_cannot_assign_admin_pmi_to_non_pmi_facility(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $role = Role::query()->where('name', 'admin_pmi')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'rumah_sakit')->firstOrFail();

        $this->actingAs($superAdmin)
            ->patchJson("/api/users/{$adminFaskes->id}", [
                'name' => $adminFaskes->name,
                'email' => $adminFaskes->email,
                'role_id' => $role->id,
                'fasilitas_kesehatan_id' => $facility->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Admin PMI wajib ditautkan ke fasilitas PMI.');
    }

    public function test_super_admin_can_update_facility_master_data(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'puskesmas')->firstOrFail();

        $this->actingAs($superAdmin)
            ->patchJson("/api/fasilitas-kesehatan/{$facility->id}", [
                'nama_faskes' => 'Puskesmas Candilama Baru',
                'jenis_faskes' => 'puskesmas',
                'alamat' => 'Jl. Candilama Baru No. 1',
                'latitude' => -7.004321,
                'longitude' => 110.429876,
                'no_telepon' => '024-7654321',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Fasilitas kesehatan berhasil diperbarui.')
            ->assertJsonPath('data.nama_faskes', 'Puskesmas Candilama Baru');

        $this->assertDatabaseHas('fasilitas_kesehatan', [
            'id' => $facility->id,
            'nama_faskes' => 'Puskesmas Candilama Baru',
            'no_telepon' => '024-7654321',
        ]);
    }

    public function test_super_admin_can_manage_unused_blood_type_master_data(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'AB')->where('rhesus', '-')->firstOrFail();

        $this->actingAs($superAdmin)
            ->deleteJson("/api/golongan-darah/{$bloodType->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Golongan darah berhasil dihapus.');

        $this->assertDatabaseMissing('golongan_darah', ['id' => $bloodType->id]);

        $this->actingAs($superAdmin)
            ->postJson('/api/golongan-darah', [
                'golongan' => 'AB',
                'rhesus' => '-',
            ])
            ->assertCreated()
            ->assertJsonPath('message', 'Golongan darah berhasil ditambahkan.');

        $this->assertDatabaseHas('golongan_darah', [
            'golongan' => 'AB',
            'rhesus' => '-',
        ]);
    }

    public function test_admin_pmi_can_update_own_facility_stock(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'A')->where('rhesus', '+')->firstOrFail();

        $this->actingAs($adminPmi)
            ->postJson('/api/stok-darah', [
                'fasilitas_kesehatan_id' => $facility->id,
                'golongan_darah_id' => $bloodType->id,
                'jumlah_kantong' => 40,
                'lokasi_penyimpanan' => 'Cold room baru',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Stok darah berhasil disimpan.')
            ->assertJsonPath('data.jumlah_kantong', 40);
    }

    public function test_admin_pmi_can_edit_and_delete_own_facility_stock(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $pmi = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $stock = StokDarah::query()->where('fasilitas_kesehatan_id', $pmi->id)->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson("/api/stok-darah/{$stock->id}", [
                'fasilitas_kesehatan_id' => $stock->fasilitas_kesehatan_id,
                'golongan_darah_id' => $stock->golongan_darah_id,
                'jumlah_kantong' => 17,
                'lokasi_penyimpanan' => 'Cold room audit',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Stok darah berhasil diperbarui.')
            ->assertJsonPath('data.jumlah_kantong', 17);

        $this->actingAs($adminPmi)
            ->deleteJson("/api/stok-darah/{$stock->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Stok darah berhasil dihapus.');

        $this->assertDatabaseMissing('stok_darah', ['id' => $stock->id]);
    }

    public function test_admin_pmi_can_manage_blood_bags_and_stock_delta(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $pmi = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'AB')->where('rhesus', '-')->firstOrFail();

        $this->assertDatabaseMissing('stok_darah', [
            'fasilitas_kesehatan_id' => $pmi->id,
            'golongan_darah_id' => $bloodType->id,
        ]);

        $response = $this->actingAs($adminPmi)
            ->postJson('/api/kantong-darah', [
                'kode_kantong' => 'BC-PMI-ABN-TEST',
                'fasilitas_kesehatan_id' => $pmi->id,
                'golongan_darah_id' => $bloodType->id,
                'tanggal_donor' => now()->toDateString(),
                'tanggal_kedaluwarsa' => now()->addDays(35)->toDateString(),
                'lokasi_penyimpanan' => 'Cold room test',
                'status' => 'tersedia',
            ])
            ->assertCreated()
            ->assertJsonPath('message', 'Kantong darah berhasil ditambahkan.');

        $bagId = $response->json('data.id');
        $this->assertDatabaseHas('stok_darah', [
            'fasilitas_kesehatan_id' => $pmi->id,
            'golongan_darah_id' => $bloodType->id,
            'jumlah_kantong' => 1,
        ]);

        $this->actingAs($adminPmi)
            ->patchJson("/api/kantong-darah/{$bagId}", [
                'kode_kantong' => 'BC-PMI-ABN-TEST',
                'fasilitas_kesehatan_id' => $pmi->id,
                'golongan_darah_id' => $bloodType->id,
                'tanggal_donor' => now()->toDateString(),
                'tanggal_kedaluwarsa' => now()->addDays(35)->toDateString(),
                'lokasi_penyimpanan' => 'Cold room test',
                'status' => 'digunakan',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Kantong darah berhasil diperbarui.')
            ->assertJsonPath('data.status', 'digunakan');

        $this->assertDatabaseHas('stok_darah', [
            'fasilitas_kesehatan_id' => $pmi->id,
            'golongan_darah_id' => $bloodType->id,
            'jumlah_kantong' => 0,
        ]);

        $this->actingAs($adminPmi)
            ->deleteJson("/api/kantong-darah/{$bagId}")
            ->assertOk()
            ->assertJsonPath('message', 'Kantong darah berhasil dihapus.');

        $this->assertDatabaseMissing('kantong_darah', ['id' => $bagId]);
    }

    public function test_admin_pmi_can_update_donor_data(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $donor = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail()->pendonor;
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '-')->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson("/api/pendonor/{$donor->id}", [
                'name' => 'Andi Donor Update',
                'email' => 'andi.update@bloodcare.test',
                'no_hp' => '081233334444',
                'nik' => $donor->nik,
                'alamat' => 'Jl. Donor Update No. 7',
                'tanggal_lahir' => $donor->tanggal_lahir->toDateString(),
                'jenis_kelamin' => 'L',
                'golongan_darah_id' => $bloodType->id,
                'berat_badan' => 71,
                'riwayat_penyakit' => 'Tidak ada',
                'status_donor' => 'tidak_tersedia',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Data pendonor berhasil diperbarui.')
            ->assertJsonPath('data.email', 'andi.update@bloodcare.test')
            ->assertJsonPath('data.status_donor', 'tidak_tersedia');

        $this->assertDatabaseHas('users', [
            'id' => $donor->user_id,
            'email' => 'andi.update@bloodcare.test',
            'no_hp' => '081233334444',
        ]);
        $this->assertDatabaseHas('pendonor', [
            'id' => $donor->id,
            'golongan_darah_id' => $bloodType->id,
            'status_donor' => 'tidak_tersedia',
        ]);
    }

    public function test_admin_faskes_dashboard_is_scoped_to_own_facility(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $facilityId = $adminFaskes->fasilitasKesehatan()->value('fasilitas_kesehatan.id');

        $response = $this->actingAs($adminFaskes)
            ->getJson('/api/role-dashboard')
            ->assertOk()
            ->assertJsonPath('user.role', 'admin_faskes')
            ->assertJsonPath('user.fasilitas_kesehatan.0.jenis_faskes', 'rumah_sakit')
            ->assertJsonStructure([
                'stocks',
                'requests',
                'reports' => [
                    'local_stock_by_blood_type',
                    'requests_by_status',
                    'requests_by_urgency',
                    'requested_bags_by_blood_type',
                ],
            ]);

        $this->assertTrue(
            collect($response->json('stocks'))->every(fn (array $stock) => $stock['faskes']['id'] === $facilityId)
        );
        $this->assertTrue(
            collect($response->json('requests'))->every(fn (array $request) => $request['faskes']['id'] === $facilityId)
        );
    }

    public function test_admin_faskes_can_create_and_update_own_pending_patient_request(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $facility = $adminFaskes->fasilitasKesehatan()->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $response = $this->actingAs($adminFaskes)
            ->postJson('/api/permintaan-darah/darurat', [
                'fasilitas_kesehatan_id' => $facility->id,
                'nama_pasien' => 'Pasien Faskes Test',
                'nomor_rekam_medis' => 'RM-FASKES-TEST',
                'ruang_perawatan' => 'ICU 2',
                'diagnosa' => 'Anemia berat',
                'golongan_darah_id' => $bloodType->id,
                'jumlah_kantong' => 2,
                'tingkat_urgensi' => 'darurat',
                'catatan' => 'Butuh transfusi cepat.',
            ])
            ->assertCreated()
            ->assertJsonPath('message', 'Permintaan darah berhasil dibuat.')
            ->assertJsonPath('data.nomor_rekam_medis', 'RM-FASKES-TEST')
            ->assertJsonPath('data.status', 'menunggu');

        $requestId = $response->json('data.id');

        $this->actingAs($adminFaskes)
            ->patchJson("/api/permintaan-darah/{$requestId}", [
                'fasilitas_kesehatan_id' => $facility->id,
                'nama_pasien' => 'Pasien Faskes Update',
                'nomor_rekam_medis' => 'RM-FASKES-UPDATE',
                'ruang_perawatan' => 'HCU',
                'diagnosa' => 'Perdarahan pasca operasi',
                'golongan_darah_id' => $bloodType->id,
                'jumlah_kantong' => 3,
                'tingkat_urgensi' => 'darurat',
                'catatan' => 'Update kebutuhan kantong.',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Permintaan darah berhasil diperbarui.')
            ->assertJsonPath('data.nama_pasien', 'Pasien Faskes Update')
            ->assertJsonPath('data.jumlah_kantong', 3);

        $this->assertDatabaseHas('permintaan_darah', [
            'id' => $requestId,
            'fasilitas_kesehatan_id' => $facility->id,
            'nomor_rekam_medis' => 'RM-FASKES-UPDATE',
            'jumlah_kantong' => 3,
        ]);
    }

    public function test_admin_faskes_cannot_update_other_facility_request(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $otherRequest = PermintaanDarah::query()
            ->whereHas('fasilitasKesehatan', fn ($query) => $query->where('jenis_faskes', 'puskesmas'))
            ->where('status', 'menunggu')
            ->firstOrFail();

        $this->actingAs($adminFaskes)
            ->patchJson("/api/permintaan-darah/{$otherRequest->id}", [
                'fasilitas_kesehatan_id' => $otherRequest->fasilitas_kesehatan_id,
                'nama_pasien' => $otherRequest->nama_pasien,
                'nomor_rekam_medis' => $otherRequest->nomor_rekam_medis,
                'ruang_perawatan' => $otherRequest->ruang_perawatan,
                'diagnosa' => $otherRequest->diagnosa,
                'golongan_darah_id' => $otherRequest->golongan_darah_id,
                'jumlah_kantong' => $otherRequest->jumlah_kantong,
                'tingkat_urgensi' => $otherRequest->tingkat_urgensi,
                'catatan' => $otherRequest->catatan,
            ])
            ->assertForbidden();
    }

    public function test_admin_faskes_cannot_update_other_facility_stock(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $facility = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $this->actingAs($adminFaskes)
            ->postJson('/api/stok-darah', [
                'fasilitas_kesehatan_id' => $facility->id,
                'golongan_darah_id' => $bloodType->id,
                'jumlah_kantong' => 9,
            ])
            ->assertForbidden();
    }

    public function test_user_with_permission_can_update_blood_request_status(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $bloodRequest = PermintaanDarah::query()->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson("/api/permintaan-darah/{$bloodRequest->id}/status", [
                'status' => 'diterima',
                'catatan' => 'Stok tersedia dari PMI.',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Status permintaan darah berhasil diperbarui.')
            ->assertJsonPath('data.status', 'diterima');
    }

    public function test_completing_blood_request_deducts_processor_facility_stock(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $bloodRequest = PermintaanDarah::query()
            ->where('nama_pasien', 'Pasien Darurat 001')
            ->firstOrFail();
        $pmi = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $stock = StokDarah::query()
            ->where('fasilitas_kesehatan_id', $pmi->id)
            ->where('golongan_darah_id', $bloodRequest->golongan_darah_id)
            ->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson("/api/permintaan-darah/{$bloodRequest->id}/status", [
                'status' => 'selesai',
                'catatan' => 'Permintaan dipenuhi dari stok PMI.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'selesai');

        $this->assertSame(
            $stock->jumlah_kantong - $bloodRequest->jumlah_kantong,
            $stock->refresh()->jumlah_kantong,
        );
    }

    public function test_user_without_permission_cannot_update_blood_request_status(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $bloodRequest = PermintaanDarah::query()->firstOrFail();

        $this->actingAs($adminFaskes)
            ->patchJson("/api/permintaan-darah/{$bloodRequest->id}/status", [
                'status' => 'diterima',
            ])
            ->assertForbidden();
    }

    public function test_admin_faskes_can_cancel_own_pending_blood_request(): void
    {
        $this->seed();

        $adminPuskesmas = User::query()->where('email', 'admin.puskesmas@bloodcare.test')->firstOrFail();
        $pendingRequest = PermintaanDarah::query()
            ->where('nama_pasien', 'Pasien Rawat Jalan 002')
            ->where('status', 'menunggu')
            ->firstOrFail();

        $this->actingAs($adminPuskesmas)
            ->patchJson("/api/permintaan-darah/{$pendingRequest->id}/cancel", [
                'catatan' => 'Kebutuhan dibatalkan pasien.',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Permintaan darah berhasil dibatalkan.')
            ->assertJsonPath('data.status', 'ditolak');

        $this->assertDatabaseHas('permintaan_darah', [
            'id' => $pendingRequest->id,
            'status' => 'ditolak',
        ]);
    }

    public function test_emergency_request_auto_notifies_matching_donors_in_same_city(): void
    {
        $this->seed();

        $adminRs = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $facility = $adminRs->fasilitasKesehatan()->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();
        $andi = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail();

        $this->actingAs($adminRs)
            ->postJson('/api/permintaan-darah/darurat', [
                'fasilitas_kesehatan_id' => $facility->id,
                'nama_pasien' => 'Pasien Darurat Kota',
                'golongan_darah_id' => $bloodType->id,
                'jumlah_kantong' => 1,
                'tingkat_urgensi' => 'darurat',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('notifikasi', [
            'user_id' => $andi->id,
            'judul' => 'BUTUH DONOR DARURAT: O+',
            'status_baca' => 'belum',
        ]);
    }

    public function test_admin_pmi_can_notify_matching_donors_and_record_donation(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $pmi = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();
        $andi = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail();

        $this->actingAs($adminPmi)
            ->postJson('/api/notifikasi/matching-donors', [
                'golongan_darah_id' => $bloodType->id,
                'lokasi' => 'Semarang',
                'pesan' => 'Butuh donor O+ segera di PMI Semarang.',
            ])
            ->assertOk()
            ->assertJsonPath('total_notifikasi', 1);

        $this->actingAs($adminPmi)
            ->postJson('/api/donor-darah', [
                'pendonor_id' => $andi->pendonor->id,
                'fasilitas_kesehatan_id' => $pmi->id,
                'tanggal_donor' => now()->toDateString(),
                'jumlah_kantong' => 1,
                'status' => 'berhasil',
                'catatan' => 'Donor sukarela di PMI.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'berhasil');

        $this->assertSame(now()->toDateString(), $andi->pendonor->fresh()->tanggal_donor_terakhir->toDateString());
    }

    public function test_pendonor_can_mark_notifications_read_and_create_missing_profile(): void
    {
        $this->seed();

        $siti = User::query()->where('email', 'siti@bloodcare.test')->firstOrFail();
        $notification = $siti->notifikasi()->firstOrFail();

        $this->actingAs($siti)
            ->patchJson("/api/notifikasi/{$notification->id}/read")
            ->assertOk()
            ->assertJsonPath('data.status_baca', 'dibaca');

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $donorRole = Role::query()->where('name', 'pendonor')->firstOrFail();
        $bloodType = GolonganDarah::query()->where('golongan', 'A')->where('rhesus', '+')->firstOrFail();

        $created = $this->actingAs($superAdmin)
            ->postJson('/api/users', [
                'name' => 'Donor Tanpa Profil',
                'email' => 'tanpa.profil@bloodcare.test',
                'password' => 'password',
                'no_hp' => '081277778888',
                'role_id' => $donorRole->id,
            ])
            ->assertCreated();

        $newUser = User::query()->findOrFail($created->json('data.id'));

        $this->actingAs($newUser)
            ->patchJson('/api/pendonor/me/profile', [
                'name' => 'Donor Dengan Profil',
                'email' => 'tanpa.profil@bloodcare.test',
                'no_hp' => '081277778888',
                'nik' => '3374010101990001',
                'alamat' => 'Semarang Barat, Semarang',
                'tanggal_lahir' => '1999-01-01',
                'jenis_kelamin' => 'P',
                'golongan_darah_id' => $bloodType->id,
                'berat_badan' => 55,
                'riwayat_penyakit' => 'Tidak ada',
                'status_donor' => 'menunggu_verifikasi',
            ])
            ->assertOk()
            ->assertJsonPath('data.golongan', 'A+');
    }

    public function test_public_endpoints_return_facilities_emergency_needs_and_donor_info(): void
    {
        $this->seed();

        $this->getJson('/api/fasilitas-kesehatan/publik?jenis_faskes=pmi')
            ->assertOk()
            ->assertJsonFragment(['nama_faskes' => 'PMI Kota Semarang']);

        $needs = $this->getJson('/api/kebutuhan-darah')
            ->assertOk()
            ->assertJsonFragment(['golongan' => 'B+']);

        $this->assertArrayNotHasKey('nama_pasien', $needs->json('data.0'));

        $this->getJson('/api/info-donor')
            ->assertOk()
            ->assertJsonStructure([
                'statistik' => ['total_donor_aktif', 'total_pendonor_terdaftar', 'donor_by_blood_type'],
                'syarat_donor',
            ]);
    }

    public function test_email_verification_and_password_reset_work_with_dummy_mailer(): void
    {
        $this->seed();

        $bloodType = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();

        $this->postJson('/register', [
            'name' => 'Pendonor Verifikasi',
            'email' => 'verifikasi@bloodcare.test',
            'password' => 'secret123',
            'no_hp' => '081299991111',
            'nik' => '3374010101980005',
            'alamat' => 'Banyumanik, Semarang',
            'tanggal_lahir' => '1998-05-05',
            'jenis_kelamin' => 'L',
            'golongan_darah_id' => $bloodType->id,
            'berat_badan' => 65,
        ])->assertCreated()->assertJsonPath('user.email_verified', false);

        $user = User::query()->where('email', 'verifikasi@bloodcare.test')->firstOrFail();
        $this->assertFalse($user->hasVerifiedEmail());

        $this->actingAs($user)
            ->postJson('/email/verification-notification')
            ->assertOk();

        $verifyUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(30),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())],
        );

        $this->actingAs($user)
            ->get($verifyUrl)
            ->assertRedirect('/roles/pendonor?verified=1');

        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        $this->postJson('/forgot-password', ['email' => $user->email])->assertOk();

        $token = Password::createToken($user);

        $this->postJson('/reset-password', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'newpass123',
            'password_confirmation' => 'newpass123',
        ])->assertOk();

        $this->assertTrue(Hash::check('newpass123', $user->fresh()->password));
    }

    public function test_completing_request_consumes_fefo_blood_bags_and_sends_dummy_mail(): void
    {
        $this->seed();
        Notification::fake();

        $adminRs = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();
        $rsFacility = $adminRs->fasilitasKesehatan()->firstOrFail();
        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $pmi = FasilitasKesehatan::query()->where('jenis_faskes', 'pmi')->firstOrFail();
        $bloodTypeOPlus = GolonganDarah::query()->where('golongan', 'O')->where('rhesus', '+')->firstOrFail();
        $andi = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail();

        $created = $this->actingAs($adminRs)
            ->postJson('/api/permintaan-darah/darurat', [
                'fasilitas_kesehatan_id' => $rsFacility->id,
                'nama_pasien' => 'Pasien FEFO Test',
                'golongan_darah_id' => $bloodTypeOPlus->id,
                'jumlah_kantong' => 1,
                'tingkat_urgensi' => 'darurat',
            ])
            ->assertCreated();

        Notification::assertSentTo($andi, DonorNeedMailNotification::class);

        $bag = KantongDarah::query()
            ->where('fasilitas_kesehatan_id', $pmi->id)
            ->where('golongan_darah_id', $bloodTypeOPlus->id)
            ->where('status', 'tersedia')
            ->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson('/api/permintaan-darah/'.$created->json('data.id').'/status', [
                'status' => 'selesai',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'selesai');

        $this->assertSame('digunakan', $bag->fresh()->status);
    }

    public function test_role_dashboard_supports_pagination_search_and_security_headers(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();

        $response = $this->actingAs($superAdmin)
            ->getJson('/api/role-dashboard?per_page=2&users_page=1&users_search=admin')
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertJsonStructure([
                'pagination' => [
                    'stocks' => ['current_page', 'last_page', 'per_page', 'total'],
                    'requests' => ['current_page', 'last_page', 'per_page', 'total'],
                    'users' => ['current_page', 'last_page', 'per_page', 'total'],
                ],
            ]);

        $this->assertLessThanOrEqual(2, count($response->json('users')));
        $this->assertSame(2, $response->json('pagination.users.per_page'));
    }

    public function test_login_endpoint_is_rate_limited(): void
    {
        $this->seed();

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/login', [
                'email' => 'rate.limit@bloodcare.test',
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->postJson('/login', [
            'email' => 'rate.limit@bloodcare.test',
            'password' => 'wrong-password',
        ])->assertTooManyRequests();
    }

    public function test_login_page_has_strict_security_headers_and_no_env_leak(): void
    {
        $response = $this->get('/login')
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Permitted-Cross-Domain-Policies', 'none')
            ->assertHeader('Cross-Origin-Opener-Policy', 'same-origin')
            ->assertDontSee('meta name="app-env"', false)
            ->assertDontSee('Password default', false);

        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
    }

    public function test_admin_faskes_role_dashboard_does_not_leak_donor_pii(): void
    {
        $this->seed();

        $adminFaskes = User::query()->where('email', 'admin.rs@bloodcare.test')->firstOrFail();

        $response = $this->actingAs($adminFaskes)
            ->getJson('/api/role-dashboard')
            ->assertOk();

        $this->assertSame([], $response->json('donors'));
        $this->assertNull($response->json('summary.total_users'));
        $this->assertNull($response->json('summary.total_donors'));
    }

    public function test_public_donor_search_cannot_enumerate_unavailable_donors(): void
    {
        $this->seed();

        $andi = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail()->pendonor;
        $andi->update(['status_donor' => 'tidak_layak_sementara']);

        $response = $this->getJson('/api/pendonor/search?status_donor=tidak_layak_sementara')
            ->assertOk();

        $this->assertTrue(
            collect($response->json('data'))->every(fn (array $donor) => $donor['status_donor'] === 'tersedia')
        );
    }

    public function test_completed_blood_request_cannot_be_reverted_or_double_deducted(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $bloodRequest = PermintaanDarah::query()->where('nama_pasien', 'Pasien Darurat 001')->firstOrFail();

        $this->actingAs($adminPmi)
            ->patchJson("/api/permintaan-darah/{$bloodRequest->id}/status", [
                'status' => 'selesai',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'selesai');

        $this->actingAs($adminPmi)
            ->patchJson("/api/permintaan-darah/{$bloodRequest->id}/status", [
                'status' => 'diproses',
            ])
            ->assertUnprocessable();
    }

    public function test_authenticated_user_can_change_password_securely(): void
    {
        $this->seed();

        $user = User::query()->where('email', 'andi@bloodcare.test')->firstOrFail();

        $this->actingAs($user)
            ->patchJson('/api/account/password', [
                'current_password' => 'wrong-pass',
                'password' => 'NewSecure123!',
                'password_confirmation' => 'NewSecure123!',
            ])
            ->assertUnprocessable();

        $this->actingAs($user)
            ->patchJson('/api/account/password', [
                'current_password' => 'password',
                'password' => 'short',
                'password_confirmation' => 'short',
            ])
            ->assertUnprocessable();

        $this->actingAs($user)
            ->patchJson('/api/account/password', [
                'current_password' => 'password',
                'password' => 'NewSecure123!',
                'password_confirmation' => 'NewSecure123!',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('NewSecure123!', $user->fresh()->password));
    }

    public function test_super_admin_cannot_demote_self_and_user_api_hides_password(): void
    {
        $this->seed();

        $superAdmin = User::query()->where('email', 'superadmin@bloodcare.test')->firstOrFail();
        $pendonorRole = Role::query()->where('name', 'pendonor')->firstOrFail();

        $this->actingAs($superAdmin)
            ->patchJson("/api/users/{$superAdmin->id}", [
                'name' => $superAdmin->name,
                'email' => $superAdmin->email,
                'role_id' => $pendonorRole->id,
            ])
            ->assertUnprocessable();

        $created = $this->actingAs($superAdmin)
            ->postJson('/api/users', [
                'name' => 'Akun Audit',
                'email' => 'audit@bloodcare.test',
                'password' => 'SecurePass99',
                'role_id' => $pendonorRole->id,
            ])
            ->assertCreated();

        $this->assertArrayNotHasKey('password', $created->json('data'));
        $this->assertArrayNotHasKey('remember_token', $created->json('data'));
    }

    public function test_registration_enforces_password_length_and_nik_format(): void
    {
        $this->seed();
        $bloodType = GolonganDarah::query()->firstOrFail();

        $this->postJson('/register', [
            'name' => 'Invalid Donor',
            'email' => 'invalid@bloodcare.test',
            'password' => '123456',
            'password_confirmation' => '123456',
            'no_hp' => '081234567890',
            'nik' => '12345',
            'alamat' => 'Semarang',
            'tanggal_lahir' => '1995-05-05',
            'jenis_kelamin' => 'L',
            'golongan_darah_id' => $bloodType->id,
            'berat_badan' => 60,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password', 'nik']);
    }

    public function test_admin_pmi_cannot_spoof_other_facility_in_donor_notification(): void
    {
        $this->seed();

        $adminPmi = User::query()->where('email', 'admin.pmi@bloodcare.test')->firstOrFail();
        $rsud = FasilitasKesehatan::query()->where('jenis_faskes', 'rumah_sakit')->firstOrFail();
        $bloodType = GolonganDarah::query()->firstOrFail();

        $this->actingAs($adminPmi)
            ->postJson('/api/notifikasi/matching-donors', [
                'golongan_darah_id' => $bloodType->id,
                'fasilitas_kesehatan_id' => $rsud->id,
                'pesan' => 'Test spoof',
            ])
            ->assertForbidden();
    }
}
