<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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
use App\Notifications\DonorNeedMailNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BloodCareController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $stockByBloodType = GolonganDarah::query()
            ->with(['stokDarah.fasilitasKesehatan'])
            ->orderByRaw("CASE golongan WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'AB' THEN 3 ELSE 4 END")
            ->orderBy('rhesus', 'desc')
            ->get()
            ->map(fn (GolonganDarah $type) => [
                'id' => $type->id,
                'label' => $type->label(),
                'total_kantong' => (int) $type->stokDarah->sum('jumlah_kantong'),
                'breakdown' => $type->stokDarah->filter(fn ($s) => $s->jumlah_kantong > 0)->map(fn ($s) => [
                    'faskes' => $s->fasilitasKesehatan->nama_faskes,
                    'jumlah_kantong' => (int) $s->jumlah_kantong,
                    'lokasi_penyimpanan' => $s->lokasi_penyimpanan,
                ])->values(),
            ]);

        $requestsByStatus = PermintaanDarah::query()
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $lowStocks = StokDarah::query()
            ->with(['fasilitasKesehatan', 'golonganDarah'])
            ->where('jumlah_kantong', '<=', 5)
            ->orderBy('jumlah_kantong')
            ->limit(8)
            ->get()
            ->map(fn (StokDarah $stock) => [
                'id' => $stock->id,
                'golongan' => $stock->golonganDarah->label(),
                'jumlah_kantong' => (int) $stock->jumlah_kantong,
                'faskes' => $stock->fasilitasKesehatan->nama_faskes,
                'jenis_faskes' => $stock->fasilitasKesehatan->jenis_faskes,
            ]);

        $recentRequests = PermintaanDarah::query()
            ->with(['fasilitasKesehatan', 'golonganDarah'])
            ->latest('tanggal_permintaan')
            ->limit(6)
            ->get()
            ->map(fn (PermintaanDarah $request) => $this->publicRequestPayload($request));

        return response()->json([
            'summary' => [
                'total_stok' => (int) StokDarah::query()->sum('jumlah_kantong'),
                'stok_menipis' => StokDarah::query()->where('jumlah_kantong', '<=', 5)->count(),
                'kantong_kedaluwarsa' => KantongDarah::query()->where('status', 'expired')->count(),
                'kantong_segera_kedaluwarsa' => KantongDarah::query()
                    ->where('status', 'tersedia')
                    ->whereBetween('tanggal_kedaluwarsa', [now(), now()->addDays(10)])
                    ->count(),
                'permintaan_aktif' => PermintaanDarah::query()->whereIn('status', ['menunggu', 'diproses', 'diterima'])->count(),
                'donor_aktif' => Pendonor::query()->where('status_donor', 'tersedia')->count(),
                'fasilitas' => FasilitasKesehatan::query()->count(),
            ],
            'stock_by_blood_type' => $stockByBloodType,
            'requests_by_status' => $requestsByStatus,
            'low_stocks' => $lowStocks,
            'recent_requests' => $recentRequests,
        ]);
    }

    public function roleDashboard(Request $request): JsonResponse
    {
        $user = $request->user()->load(['roles.permissions', 'fasilitasKesehatan', 'pendonor.golonganDarah']);
        $role = $user->primaryRoleName();
        $facilityIds = $user->fasilitasKesehatan->pluck('id');
        $isSuperAdmin = $user->hasPermission('manage_roles');
        $canManageBloodBags = $user->hasPermission('manage_blood_bags');
        $perPage = min(max((int) $request->integer('per_page', 15), 1), 100);

        $stockQuery = StokDarah::query()->with(['fasilitasKesehatan', 'golonganDarah']);
        if (! $isSuperAdmin) {
            if ($facilityIds->isNotEmpty() && $user->hasPermission('manage_blood_stock')) {
                $stockQuery->whereIn('fasilitas_kesehatan_id', $facilityIds);
            } else {
                $stockQuery->whereRaw('1 = 0');
            }
        }
        $stockSummaryQuery = $stockQuery->clone();
        if ($search = trim((string) $request->query('stocks_search', ''))) {
            $escaped = $this->escapeLike($search);
            $stockQuery->where(function ($q) use ($escaped) {
                $q->where('lokasi_penyimpanan', 'like', "%{$escaped}%")
                    ->orWhereHas('fasilitasKesehatan', fn ($fq) => $fq->where('nama_faskes', 'like', "%{$escaped}%"))
                    ->orWhereHas('golonganDarah', fn ($gq) => $gq->where('golongan', 'like', "%{$escaped}%"));
            });
        }

        $requestQuery = PermintaanDarah::query()->with(['fasilitasKesehatan', 'golonganDarah'])->latest('tanggal_permintaan');
        if (! $isSuperAdmin && ! $user->hasPermission('process_blood_requests')) {
            if ($facilityIds->isNotEmpty()) {
                $requestQuery->whereIn('fasilitas_kesehatan_id', $facilityIds);
            } else {
                $requestQuery->whereRaw('1 = 0');
            }
        }
        $requestSummaryQuery = $requestQuery->clone();
        if ($search = trim((string) $request->query('requests_search', ''))) {
            $escaped = $this->escapeLike($search);
            $requestQuery->where(function ($q) use ($escaped) {
                $q->where('nama_pasien', 'like', "%{$escaped}%")
                    ->orWhere('nomor_rekam_medis', 'like', "%{$escaped}%")
                    ->orWhere('diagnosa', 'like', "%{$escaped}%")
                    ->orWhereHas('fasilitasKesehatan', fn ($fq) => $fq->where('nama_faskes', 'like', "%{$escaped}%"));
            });
        }

        $canManageDonors = $isSuperAdmin || $user->hasPermission('manage_donors');
        $donorQuery = Pendonor::query()->with(['user', 'golonganDarah'])->latest();
        if (! $canManageDonors) {
            $user->pendonor
                ? $donorQuery->where('user_id', $user->id)
                : $donorQuery->whereRaw('1 = 0');
        }
        if ($search = trim((string) $request->query('donors_search', ''))) {
            $escaped = $this->escapeLike($search);
            $donorQuery->where(function ($q) use ($escaped) {
                $q->where('nik', 'like', "%{$escaped}%")
                    ->orWhere('alamat', 'like', "%{$escaped}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$escaped}%")->orWhere('email', 'like', "%{$escaped}%"));
            });
        }

        $bloodBagQuery = KantongDarah::query()
            ->with(['fasilitasKesehatan', 'golonganDarah'])
            ->latest('tanggal_donor');
        if (! $isSuperAdmin) {
            if ($facilityIds->isNotEmpty() && $canManageBloodBags) {
                $bloodBagQuery->whereIn('fasilitas_kesehatan_id', $facilityIds);
            } else {
                $bloodBagQuery->whereRaw('1 = 0');
            }
        }
        $bloodBagSummaryQuery = $bloodBagQuery->clone();
        if ($search = trim((string) $request->query('blood_bags_search', ''))) {
            $escaped = $this->escapeLike($search);
            $bloodBagQuery->where(function ($q) use ($escaped) {
                $q->where('kode_kantong', 'like', "%{$escaped}%")
                    ->orWhere('lokasi_penyimpanan', 'like', "%{$escaped}%");
            });
        }

        $stocksPage = $stockQuery->paginate($perPage, ['*'], 'stocks_page');
        $requestsPage = $requestQuery->paginate($perPage, ['*'], 'requests_page');
        $donorsPage = $donorQuery->paginate($perPage, ['*'], 'donors_page');
        $bloodBagsPage = $bloodBagQuery->paginate($perPage, ['*'], 'blood_bags_page');

        $usersPage = null;
        if ($isSuperAdmin) {
            $usersQuery = User::query()->with(['roles', 'fasilitasKesehatan'])->latest();
            if ($search = trim((string) $request->query('users_search', ''))) {
                $escaped = $this->escapeLike($search);
                $usersQuery->where(fn ($q) => $q->where('name', 'like', "%{$escaped}%")->orWhere('email', 'like', "%{$escaped}%"));
            }
            $usersPage = $usersQuery->paginate($perPage, ['*'], 'users_page');
        }

        $logsPage = null;
        if ($isSuperAdmin) {
            $logsQuery = LogAktivitas::query()->with('user')->latest('waktu');
            if ($search = trim((string) $request->query('logs_search', ''))) {
                $escaped = $this->escapeLike($search);
                $logsQuery->where(function ($q) use ($escaped) {
                    $q->where('aktivitas', 'like', "%{$escaped}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$escaped}%"));
                });
            }
            $logsPage = $logsQuery->paginate($perPage, ['*'], 'logs_page');
        }

        $notificationsPage = Notifikasi::query()
            ->where('user_id', $user->id)
            ->latest()
            ->paginate($perPage, ['*'], 'notifications_page');

        $unreadNotificationsCount = Notifikasi::query()
            ->where('user_id', $user->id)
            ->where('status_baca', 'belum')
            ->count();

        $donorHistoryPage = $user->pendonor
            ? $user->pendonor->donorDarah()->with('fasilitasKesehatan')->latest('tanggal_donor')->paginate($perPage, ['*'], 'donor_history_page')
            : null;

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'email_verified' => $user->hasVerifiedEmail(),
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'no_hp' => $user->no_hp,
                'role' => $role,
                'role_slug' => $user->primaryRoleSlug(),
                'permissions' => $user->roles->flatMap->permissions->pluck('name')->unique()->values(),
                'fasilitas_kesehatan' => $user->fasilitasKesehatan->map(fn (FasilitasKesehatan $facility) => [
                    'id' => $facility->id,
                    'nama_faskes' => $facility->nama_faskes,
                    'jenis_faskes' => $facility->jenis_faskes,
                    'alamat' => $facility->alamat,
                    'latitude' => $facility->latitude,
                    'longitude' => $facility->longitude,
                    'no_telepon' => $facility->no_telepon,
                    'jabatan' => $facility->pivot->jabatan,
                ])->values(),
                'pendonor' => $user->pendonor ? $this->donorPayload($user->pendonor) : null,
            ],
            'summary' => [
                'total_stok' => (int) $stockSummaryQuery->clone()->sum('jumlah_kantong'),
                'permintaan_aktif' => $requestSummaryQuery->clone()->whereIn('status', ['menunggu', 'diproses', 'diterima'])->count(),
                'permintaan_menunggu' => $requestSummaryQuery->clone()->where('status', 'menunggu')->count(),
                'stok_menipis' => $stockSummaryQuery->clone()->where('jumlah_kantong', '<=', 5)->count(),
                'kantong_tersedia' => $bloodBagSummaryQuery->clone()->where('status', 'tersedia')->count(),
                'kantong_kedaluwarsa' => $bloodBagSummaryQuery->clone()->where('status', 'expired')->count(),
                'donor_aktif' => Pendonor::query()->where('status_donor', 'tersedia')->count(),
                'unread_notifications' => $unreadNotificationsCount,
                'total_users' => $isSuperAdmin ? User::query()->count() : null,
                'total_facilities' => FasilitasKesehatan::query()->count(),
                'total_donors' => $canManageDonors ? Pendonor::query()->count() : null,
            ],
            'stocks' => collect($stocksPage->items())->map(fn (StokDarah $stock) => $this->stockPayload($stock))->values(),
            'requests' => collect($requestsPage->items())->map(fn (PermintaanDarah $bloodRequest) => $this->requestPayload($bloodRequest))->values(),
            'donors' => collect($donorsPage->items())->map(fn (Pendonor $donor) => $this->donorPayload($donor))->values(),
            'blood_bags' => collect($bloodBagsPage->items())->map(fn (KantongDarah $bag) => $this->bloodBagPayload($bag))->values(),
            'users' => $usersPage
                ? collect($usersPage->items())->map(fn (User $item) => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'email' => $item->email,
                    'email_verified' => $item->hasVerifiedEmail(),
                    'no_hp' => $item->no_hp,
                    'role_ids' => $item->roles->pluck('id')->values(),
                    'primary_role' => $item->primaryRoleName(),
                    'roles' => $item->roles->pluck('label')->values(),
                    'fasilitas_ids' => $item->fasilitasKesehatan->pluck('id')->values(),
                    'fasilitas' => $item->fasilitasKesehatan->pluck('nama_faskes')->values(),
                    'jabatan' => $item->fasilitasKesehatan->first()?->pivot?->jabatan,
                ])->values()
                : [],
            'facilities' => FasilitasKesehatan::query()->orderBy('nama_faskes')->get(),
            'blood_types' => $isSuperAdmin
                ? GolonganDarah::query()
                    ->orderByRaw("CASE golongan WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'AB' THEN 3 ELSE 4 END")
                    ->orderBy('rhesus', 'desc')
                    ->get()
                    ->map(fn (GolonganDarah $type) => [
                        'id' => $type->id,
                        'golongan' => $type->golongan,
                        'rhesus' => $type->rhesus,
                        'label' => $type->label(),
                    ])
                : [],
            'facility_types' => [
                ['value' => 'pmi', 'label' => 'PMI'],
                ['value' => 'rumah_sakit', 'label' => 'Rumah Sakit'],
                ['value' => 'puskesmas', 'label' => 'Puskesmas'],
                ['value' => 'klinik', 'label' => 'Klinik'],
            ],
            'reports' => $isSuperAdmin
                ? $this->systemReports()
                : match (true) {
                    $role === 'admin_pmi' && $user->hasPermission('view_reports') => $this->pmiReports($facilityIds),
                    $role === 'admin_faskes' && $user->hasPermission('view_reports') => $this->faskesReports($facilityIds),
                    default => [],
                },
            'activity_logs' => $logsPage
                ? collect($logsPage->items())->map(fn (LogAktivitas $log) => [
                    'id' => $log->id,
                    'user' => $log->user?->name ?? 'Sistem',
                    'aktivitas' => $log->aktivitas,
                    'waktu' => $log->waktu?->toIso8601String(),
                ])->values()
                : [],
            'notifications' => collect($notificationsPage->items())->values(),
            'donor_history' => $donorHistoryPage
                ? collect($donorHistoryPage->items())->map(fn ($history) => [
                    'id' => $history->id,
                    'faskes' => $history->fasilitasKesehatan->nama_faskes,
                    'tanggal_donor' => $history->tanggal_donor?->toDateString(),
                    'jumlah_kantong' => (int) $history->jumlah_kantong,
                    'status' => $history->status,
                    'catatan' => $history->catatan,
                ])->values()
                : [],
            'pagination' => [
                'stocks' => $this->paginationMeta($stocksPage),
                'requests' => $this->paginationMeta($requestsPage),
                'donors' => $this->paginationMeta($donorsPage),
                'blood_bags' => $this->paginationMeta($bloodBagsPage),
                'users' => $usersPage ? $this->paginationMeta($usersPage) : null,
                'activity_logs' => $logsPage ? $this->paginationMeta($logsPage) : null,
                'notifications' => $this->paginationMeta($notificationsPage),
                'donor_history' => $donorHistoryPage ? $this->paginationMeta($donorHistoryPage) : null,
            ],
        ]);
    }

    public function searchStocks(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'golongan' => ['nullable', Rule::in(['A', 'B', 'AB', 'O'])],
            'rhesus' => ['nullable', Rule::in(['+', '-'])],
            'jumlah_kantong' => ['nullable', 'integer', 'min:1', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $minimumBags = (int) ($validated['jumlah_kantong'] ?? 1);

        $stocks = StokDarah::query()
            ->with(['fasilitasKesehatan', 'golonganDarah'])
            ->where('jumlah_kantong', '>=', $minimumBags)
            ->when($validated['golongan'] ?? null, fn ($query, string $bloodType) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('golongan', $bloodType)))
            ->when($validated['rhesus'] ?? null, fn ($query, string $rhesus) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('rhesus', $rhesus)))
            ->get()
            ->map(function (StokDarah $stock) use ($validated) {
                $facility = $stock->fasilitasKesehatan;
                $distance = null;

                if (isset($validated['latitude'], $validated['longitude'], $facility->latitude, $facility->longitude)) {
                    $distance = $this->distanceInKilometers(
                        (float) $validated['latitude'],
                        (float) $validated['longitude'],
                        (float) $facility->latitude,
                        (float) $facility->longitude,
                    );
                }

                return [
                    'id' => $stock->id,
                    'golongan' => $stock->golonganDarah->label(),
                    'jumlah_kantong' => (int) $stock->jumlah_kantong,
                    'lokasi_penyimpanan' => $stock->lokasi_penyimpanan,
                    'tanggal_update' => $stock->tanggal_update?->toIso8601String(),
                    'jarak_km' => $distance,
                    'faskes' => [
                        'id' => $facility->id,
                        'nama_faskes' => $facility->nama_faskes,
                        'jenis_faskes' => $facility->jenis_faskes,
                        'alamat' => $facility->alamat,
                        'latitude' => $facility->latitude,
                        'longitude' => $facility->longitude,
                        'no_telepon' => $facility->no_telepon,
                    ],
                ];
            })
            ->sortBy(fn (array $stock) => $stock['jarak_km'] ?? 999999)
            ->values();

        return response()->json(['data' => $stocks]);
    }

    public function searchDonors(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'golongan' => ['nullable', Rule::in(['A', 'B', 'AB', 'O'])],
            'rhesus' => ['nullable', Rule::in(['+', '-'])],
            'lokasi' => ['nullable', 'string', 'max:100'],
            'status_donor' => ['nullable', Rule::in(['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])],
        ]);

        $canQueryAllStatuses = $request->user()?->hasPermission('manage_donors') ?? false;
        $statusFilter = $canQueryAllStatuses ? ($validated['status_donor'] ?? 'tersedia') : 'tersedia';
        $location = isset($validated['lokasi']) ? trim($validated['lokasi']) : null;

        $donors = Pendonor::query()
            ->with(['user', 'golonganDarah'])
            ->when($validated['golongan'] ?? null, fn ($query, string $bloodType) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('golongan', $bloodType)))
            ->when($validated['rhesus'] ?? null, fn ($query, string $rhesus) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('rhesus', $rhesus)))
            ->when($location, fn ($query, string $loc) => $query->where('alamat', 'like', '%'.$this->escapeLike($loc).'%'))
            ->where('status_donor', $statusFilter)
            ->limit(25)
            ->get()
            ->map(fn (Pendonor $donor) => $this->publicDonorPayload($donor));

        return response()->json(['data' => $donors]);
    }

    public function storeEmergencyRequest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'nama_pasien' => ['required', 'string', 'max:150'],
            'nomor_rekam_medis' => ['nullable', 'string', 'max:100'],
            'ruang_perawatan' => ['nullable', 'string', 'max:100'],
            'diagnosa' => ['nullable', 'string', 'max:150'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'jumlah_kantong' => ['required', 'integer', 'min:1', 'max:100'],
            'tingkat_urgensi' => ['required', Rule::in(['rendah', 'sedang', 'darurat'])],
            'catatan' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        $bloodRequest = PermintaanDarah::query()->create([
            ...$validated,
            'status' => 'menunggu',
            'tanggal_permintaan' => now(),
        ]);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Membuat permintaan darah #{$bloodRequest->id} untuk {$validated['nama_pasien']}.",
            'waktu' => now(),
        ]);

        // OTOMATISASI NOTIFIKASI: Jika tingkat urgensi 'darurat', kirim notifikasi ke pendonor yang cocok di wilayah yang sama!
        if ($validated['tingkat_urgensi'] === 'darurat') {
            $bloodType = GolonganDarah::query()->find($validated['golongan_darah_id']);
            $facility = FasilitasKesehatan::query()->find($validated['fasilitas_kesehatan_id']);

            if ($bloodType && $facility) {
                $city = $this->extractCity($facility->alamat);

                // Cari pendonor yang cocok
                $donors = Pendonor::query()
                    ->with('user')
                    ->where('golongan_darah_id', $bloodType->id)
                    ->where('status_donor', 'tersedia')
                    ->when($city && $city !== '-', fn ($query) => $query->where('alamat', 'like', '%'.$this->escapeLike($city).'%'))
                    ->get();

                $autoNotifications = $donors->map(fn (Pendonor $donor) => [
                    'user_id' => $donor->user_id,
                    'judul' => 'BUTUH DONOR DARURAT: ' . $bloodType->label(),
                    'pesan' => "Dibutuhkan segera donor darah golongan {$bloodType->label()} untuk kebutuhan darurat pasien di {$facility->nama_faskes} ({$city}). Apakah Anda bersedia membantu?",
                    'status_baca' => 'belum',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if ($autoNotifications->isNotEmpty()) {
                    Notifikasi::query()->insert($autoNotifications->all());

                    $subject = 'Butuh Donor Darurat '.$bloodType->label();
                    $body = "Dibutuhkan segera donor darah golongan {$bloodType->label()} untuk kebutuhan darurat pasien di {$facility->nama_faskes} ({$city}).";
                    Notification::send(
                        $donors->pluck('user')->filter(),
                        new DonorNeedMailNotification($subject, $body, $facility->nama_faskes),
                    );
                }
            }
        }

        return response()->json([
            'message' => 'Permintaan darah berhasil dibuat.',
            'data' => $this->requestPayload($bloodRequest->load(['fasilitasKesehatan', 'golonganDarah'])),
        ], 201);
    }

    public function updateBloodRequest(Request $request, PermintaanDarah $permintaanDarah): JsonResponse
    {
        $validated = $request->validate([
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'nama_pasien' => ['required', 'string', 'max:150'],
            'nomor_rekam_medis' => ['nullable', 'string', 'max:100'],
            'ruang_perawatan' => ['nullable', 'string', 'max:100'],
            'diagnosa' => ['nullable', 'string', 'max:150'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'jumlah_kantong' => ['required', 'integer', 'min:1', 'max:100'],
            'tingkat_urgensi' => ['required', Rule::in(['rendah', 'sedang', 'darurat'])],
            'catatan' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->abortIfCannotUseFacility($request, $permintaanDarah->fasilitas_kesehatan_id);
        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        abort_unless(
            $permintaanDarah->status === 'menunggu',
            422,
            'Permintaan yang sudah diproses tidak bisa diedit oleh faskes.',
        );

        $permintaanDarah->update($validated);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Memperbarui data permintaan darah #{$permintaanDarah->id}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Permintaan darah berhasil diperbarui.',
            'data' => $this->requestPayload($permintaanDarah->refresh()->load(['fasilitasKesehatan', 'golonganDarah'])),
        ]);
    }

    public function cancelBloodRequest(Request $request, PermintaanDarah $permintaanDarah): JsonResponse
    {
        $validated = $request->validate([
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $this->abortIfCannotUseFacility($request, $permintaanDarah->fasilitas_kesehatan_id);

        abort_unless(
            $permintaanDarah->status === 'menunggu',
            422,
            'Hanya permintaan berstatus menunggu yang dapat dibatalkan.',
        );

        $permintaanDarah->update([
            'status' => 'ditolak',
            'catatan' => $validated['catatan'] ?? 'Dibatalkan oleh fasilitas kesehatan peminta.',
        ]);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Membatalkan permintaan darah #{$permintaanDarah->id}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Permintaan darah berhasil dibatalkan.',
            'data' => $this->requestPayload($permintaanDarah->refresh()->load(['fasilitasKesehatan', 'golonganDarah'])),
        ]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
            'no_hp' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'role_id' => ['required', 'exists:roles,id'],
            'fasilitas_kesehatan_id' => ['nullable', 'exists:fasilitas_kesehatan,id'],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ], [
            'password.min' => 'Kata sandi minimal harus terdiri dari 8 karakter.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
        ]);

        $role = Role::query()->findOrFail($validated['role_id']);
        abort_unless(
            in_array($role->name, ['super_admin', 'admin_pmi', 'admin_faskes', 'pendonor'], true),
            422,
            'Role tidak tersedia untuk akun baru.',
        );
        $facility = isset($validated['fasilitas_kesehatan_id'])
            ? FasilitasKesehatan::query()->findOrFail($validated['fasilitas_kesehatan_id'])
            : null;

        $this->abortIfInvalidUserFacility($role, $facility);

        $user = DB::transaction(function () use ($request, $validated, $role, $facility) {
            $user = User::query()->create([
                'name' => trim($validated['name']),
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => $this->legacyRoleForUserColumn($role->name),
                'no_hp' => $validated['no_hp'] ?? null,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $user->roles()->attach($role->id);

            if ($facility) {
                $user->fasilitasKesehatan()->attach($facility->id, [
                    'jabatan' => $validated['jabatan'] ?? $role->label,
                ]);
            }

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Membuat akun {$user->email}.",
                'waktu' => now(),
            ]);

            return $user->load(['roles', 'fasilitasKesehatan']);
        });

        return response()->json([
            'message' => 'User berhasil dibuat.',
            'data' => $this->userSummaryPayload($user),
        ], 201);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8', 'max:128'],
            'no_hp' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'role_id' => ['required', 'exists:roles,id'],
            'fasilitas_kesehatan_id' => ['nullable', 'exists:fasilitas_kesehatan,id'],
            'jabatan' => ['nullable', 'string', 'max:100'],
        ], [
            'password.min' => 'Kata sandi minimal harus terdiri dari 8 karakter.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
        ]);

        $role = Role::query()->findOrFail($validated['role_id']);
        abort_unless(
            in_array($role->name, ['super_admin', 'admin_pmi', 'admin_faskes', 'pendonor'], true),
            422,
            'Role tidak tersedia untuk akun ini.',
        );

        abort_if(
            $request->user()?->is($user) && $role->name !== 'super_admin',
            422,
            'Anda tidak dapat menurunkan role akun Super Admin yang sedang digunakan.',
        );

        if ($user->primaryRoleName() === 'super_admin' && $role->name !== 'super_admin') {
            $superAdminCount = User::query()
                ->whereHas('roles', fn ($q) => $q->where('name', 'super_admin'))
                ->count();
            abort_if($superAdminCount <= 1, 422, 'Sistem harus memiliki minimal satu akun Super Admin.');
        }

        $facility = isset($validated['fasilitas_kesehatan_id'])
            ? FasilitasKesehatan::query()->findOrFail($validated['fasilitas_kesehatan_id'])
            : null;

        $this->abortIfInvalidUserFacility($role, $facility);

        $updatedUser = DB::transaction(function () use ($request, $user, $validated, $role, $facility) {
            $payload = [
                'name' => trim($validated['name']),
                'email' => $validated['email'],
                'role' => $this->legacyRoleForUserColumn($role->name),
                'no_hp' => $validated['no_hp'] ?? null,
            ];

            $passwordChanged = ! empty($validated['password']);
            if ($passwordChanged) {
                $payload['password'] = Hash::make($validated['password']);
            }

            $user->update($payload);

            if ($passwordChanged) {
                $user->forceFill(['remember_token' => Str::random(60)])->save();
                $this->revokeUserDatabaseSessions($user->id, $request->user()?->is($user) ? $request->session()->getId() : null);
            }

            $user->roles()->sync([$role->id]);

            if ($facility) {
                $user->fasilitasKesehatan()->sync([
                    $facility->id => [
                        'jabatan' => $validated['jabatan'] ?? $role->label,
                    ],
                ]);
            } else {
                $user->fasilitasKesehatan()->detach();
            }

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Memperbarui akun {$user->email}.",
                'waktu' => now(),
            ]);

            return $user->refresh()->load(['roles', 'fasilitasKesehatan']);
        });

        return response()->json([
            'message' => 'User berhasil diperbarui.',
            'data' => $this->userSummaryPayload($updatedUser),
        ]);
    }

    public function destroyUser(Request $request, User $user): JsonResponse
    {
        abort_if($request->user()?->is($user), 422, 'Akun yang sedang dipakai tidak bisa dihapus.');

        if ($user->primaryRoleName() === 'super_admin') {
            $superAdminCount = User::query()
                ->whereHas('roles', fn ($q) => $q->where('name', 'super_admin'))
                ->count();
            abort_if($superAdminCount <= 1, 422, 'Sistem harus memiliki minimal satu akun Super Admin.');
        }

        DB::transaction(function () use ($request, $user) {
            $email = $user->email;
            $this->revokeUserDatabaseSessions($user->id);
            $user->roles()->detach();
            $user->fasilitasKesehatan()->detach();
            $user->delete();

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Menghapus akun {$email}.",
                'waktu' => now(),
            ]);
        });

        return response()->json(['message' => 'User berhasil dihapus.']);
    }

    public function storeFacility(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nama_faskes' => ['required', 'string', 'max:150'],
            'jenis_faskes' => ['required', Rule::in(['rumah_sakit', 'pmi', 'puskesmas', 'klinik'])],
            'alamat' => ['required', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'no_telepon' => ['nullable', 'string', 'max:30'],
        ]);

        $facility = FasilitasKesehatan::query()->create($validated);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Membuat fasilitas {$facility->nama_faskes}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Fasilitas kesehatan berhasil dibuat.',
            'data' => $facility,
        ], 201);
    }

    public function updateFacility(Request $request, FasilitasKesehatan $fasilitasKesehatan): JsonResponse
    {
        $validated = $request->validate([
            'nama_faskes' => ['required', 'string', 'max:150'],
            'jenis_faskes' => ['required', Rule::in(['rumah_sakit', 'pmi', 'puskesmas', 'klinik'])],
            'alamat' => ['required', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'no_telepon' => ['nullable', 'string', 'max:30'],
        ]);

        $fasilitasKesehatan->update($validated);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Memperbarui fasilitas {$fasilitasKesehatan->nama_faskes}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Fasilitas kesehatan berhasil diperbarui.',
            'data' => $fasilitasKesehatan->refresh(),
        ]);
    }

    public function destroyFacility(Request $request, FasilitasKesehatan $fasilitasKesehatan): JsonResponse
    {
        abort_if(
            $fasilitasKesehatan->stokDarah()->exists()
                || $fasilitasKesehatan->permintaanDarah()->exists()
                || $fasilitasKesehatan->kantongDarah()->exists()
                || $fasilitasKesehatan->donorDarah()->exists(),
            422,
            'Fasilitas yang sudah memiliki data operasional tidak bisa dihapus.',
        );

        $name = $fasilitasKesehatan->nama_faskes;
        $fasilitasKesehatan->users()->detach();
        $fasilitasKesehatan->delete();

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Menghapus fasilitas {$name}.",
            'waktu' => now(),
        ]);

        return response()->json(['message' => 'Fasilitas kesehatan berhasil dihapus.']);
    }

    public function storeBloodType(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'golongan' => ['required', Rule::in(['A', 'B', 'AB', 'O'])],
            'rhesus' => ['required', Rule::in(['+', '-'])],
        ]);

        abort_if(
            GolonganDarah::query()
                ->where('golongan', $validated['golongan'])
                ->where('rhesus', $validated['rhesus'])
                ->exists(),
            422,
            'Golongan darah sudah tersedia.',
        );

        $bloodType = GolonganDarah::query()->create($validated);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Menambahkan master golongan darah {$bloodType->label()}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Golongan darah berhasil ditambahkan.',
            'data' => $bloodType,
        ], 201);
    }

    public function updateBloodType(Request $request, GolonganDarah $golonganDarah): JsonResponse
    {
        $validated = $request->validate([
            'golongan' => ['required', Rule::in(['A', 'B', 'AB', 'O'])],
            'rhesus' => ['required', Rule::in(['+', '-'])],
        ]);

        abort_if(
            GolonganDarah::query()
                ->where('golongan', $validated['golongan'])
                ->where('rhesus', $validated['rhesus'])
                ->whereKeyNot($golonganDarah->id)
                ->exists(),
            422,
            'Golongan darah sudah tersedia.',
        );

        $golonganDarah->update($validated);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Memperbarui master golongan darah {$golonganDarah->label()}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Golongan darah berhasil diperbarui.',
            'data' => $golonganDarah->refresh(),
        ]);
    }

    public function destroyBloodType(Request $request, GolonganDarah $golonganDarah): JsonResponse
    {
        abort_if(
            $golonganDarah->stokDarah()->exists()
                || $golonganDarah->pendonor()->exists()
                || PermintaanDarah::query()->where('golongan_darah_id', $golonganDarah->id)->exists()
                || KantongDarah::query()->where('golongan_darah_id', $golonganDarah->id)->exists(),
            422,
            'Golongan darah yang sudah dipakai data operasional tidak bisa dihapus.',
        );

        $label = $golonganDarah->label();
        $golonganDarah->delete();

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Menghapus master golongan darah {$label}.",
            'waktu' => now(),
        ]);

        return response()->json(['message' => 'Golongan darah berhasil dihapus.']);
    }

    public function upsertStock(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'jumlah_kantong' => ['required', 'integer', 'min:0'],
            'lokasi_penyimpanan' => ['nullable', 'string', 'max:150'],
        ]);

        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        $stock = StokDarah::query()->updateOrCreate(
            [
                'fasilitas_kesehatan_id' => $validated['fasilitas_kesehatan_id'],
                'golongan_darah_id' => $validated['golongan_darah_id'],
            ],
            [
                'jumlah_kantong' => $validated['jumlah_kantong'],
                'lokasi_penyimpanan' => $validated['lokasi_penyimpanan'] ?? null,
                'tanggal_update' => now(),
            ],
        );

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Menyimpan stok darah #{$stock->id}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Stok darah berhasil disimpan.',
            'data' => $this->stockPayload($stock->load(['fasilitasKesehatan', 'golonganDarah'])),
        ]);
    }

    public function updateStock(Request $request, StokDarah $stokDarah): JsonResponse
    {
        $validated = $request->validate([
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'jumlah_kantong' => ['required', 'integer', 'min:0'],
            'lokasi_penyimpanan' => ['nullable', 'string', 'max:150'],
        ]);

        $this->abortIfCannotUseFacility($request, $stokDarah->fasilitas_kesehatan_id);
        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        abort_if(
            StokDarah::query()
                ->where('fasilitas_kesehatan_id', $validated['fasilitas_kesehatan_id'])
                ->where('golongan_darah_id', $validated['golongan_darah_id'])
                ->whereKeyNot($stokDarah->id)
                ->exists(),
            422,
            'Stok darah untuk faskes dan golongan ini sudah tersedia.',
        );

        $stokDarah->update([
            'fasilitas_kesehatan_id' => $validated['fasilitas_kesehatan_id'],
            'golongan_darah_id' => $validated['golongan_darah_id'],
            'jumlah_kantong' => $validated['jumlah_kantong'],
            'lokasi_penyimpanan' => $validated['lokasi_penyimpanan'] ?? null,
            'tanggal_update' => now(),
        ]);

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Memperbarui stok darah #{$stokDarah->id}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Stok darah berhasil diperbarui.',
            'data' => $this->stockPayload($stokDarah->refresh()->load(['fasilitasKesehatan', 'golonganDarah'])),
        ]);
    }

    public function destroyStock(Request $request, StokDarah $stokDarah): JsonResponse
    {
        $this->abortIfCannotUseFacility($request, $stokDarah->fasilitas_kesehatan_id);

        $stockId = $stokDarah->id;
        $stokDarah->delete();

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Menghapus stok darah #{$stockId}.",
            'waktu' => now(),
        ]);

        return response()->json(['message' => 'Stok darah berhasil dihapus.']);
    }

    public function storeBloodBag(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'kode_kantong' => ['required', 'string', 'max:100', 'unique:kantong_darah,kode_kantong'],
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'tanggal_donor' => ['required', 'date', 'before_or_equal:today'],
            'tanggal_kedaluwarsa' => ['required', 'date', 'after_or_equal:tanggal_donor'],
            'lokasi_penyimpanan' => ['nullable', 'string', 'max:150'],
            'status' => ['required', Rule::in(['tersedia', 'digunakan', 'expired'])],
        ]);

        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        $bag = DB::transaction(function () use ($request, $validated) {
            $bag = KantongDarah::query()->create($validated);

            if ($bag->status === 'tersedia') {
                $this->adjustStockFromBloodBag($bag->fasilitas_kesehatan_id, $bag->golongan_darah_id, 1);
            }

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Menambahkan kantong darah {$bag->kode_kantong}.",
                'waktu' => now(),
            ]);

            return $bag->load(['fasilitasKesehatan', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Kantong darah berhasil ditambahkan.',
            'data' => $this->bloodBagPayload($bag),
        ], 201);
    }

    public function updateBloodBag(Request $request, KantongDarah $kantongDarah): JsonResponse
    {
        $validated = $request->validate([
            'kode_kantong' => ['required', 'string', 'max:100', Rule::unique('kantong_darah', 'kode_kantong')->ignore($kantongDarah->id)],
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'tanggal_donor' => ['required', 'date', 'before_or_equal:today'],
            'tanggal_kedaluwarsa' => ['required', 'date', 'after_or_equal:tanggal_donor'],
            'lokasi_penyimpanan' => ['nullable', 'string', 'max:150'],
            'status' => ['required', Rule::in(['tersedia', 'digunakan', 'expired'])],
        ]);

        $this->abortIfCannotUseFacility($request, $kantongDarah->fasilitas_kesehatan_id);
        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        $bag = DB::transaction(function () use ($request, $kantongDarah, $validated) {
            $oldFacilityId = $kantongDarah->fasilitas_kesehatan_id;
            $oldBloodTypeId = $kantongDarah->golongan_darah_id;
            $oldStatus = $kantongDarah->status;

            $kantongDarah->update($validated);

            if ($oldStatus === 'tersedia') {
                $this->adjustStockFromBloodBag($oldFacilityId, $oldBloodTypeId, -1);
            }

            if ($kantongDarah->status === 'tersedia') {
                $this->adjustStockFromBloodBag($kantongDarah->fasilitas_kesehatan_id, $kantongDarah->golongan_darah_id, 1);
            }

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Memperbarui kantong darah {$kantongDarah->kode_kantong}.",
                'waktu' => now(),
            ]);

            return $kantongDarah->refresh()->load(['fasilitasKesehatan', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Kantong darah berhasil diperbarui.',
            'data' => $this->bloodBagPayload($bag),
        ]);
    }

    public function destroyBloodBag(Request $request, KantongDarah $kantongDarah): JsonResponse
    {
        $this->abortIfCannotUseFacility($request, $kantongDarah->fasilitas_kesehatan_id);

        DB::transaction(function () use ($request, $kantongDarah) {
            $code = $kantongDarah->kode_kantong;

            if ($kantongDarah->status === 'tersedia') {
                $this->adjustStockFromBloodBag($kantongDarah->fasilitas_kesehatan_id, $kantongDarah->golongan_darah_id, -1);
            }

            $kantongDarah->delete();

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Menghapus kantong darah {$code}.",
                'waktu' => now(),
            ]);
        });

        return response()->json(['message' => 'Kantong darah berhasil dihapus.']);
    }

    public function storeDonor(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'nik' => trim((string) $request->input('nik', '')),
            'no_hp' => trim((string) $request->input('no_hp', '')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
            'no_hp' => ['required', 'string', 'min:8', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'nik' => ['required', 'string', 'regex:/^\d{16}$/', 'unique:pendonor,nik'],
            'alamat' => ['required', 'string', 'max:500'],
            'tanggal_lahir' => ['required', 'date', 'before:today'],
            'jenis_kelamin' => ['required', Rule::in(['L', 'P'])],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'berat_badan' => ['required', 'numeric', 'min:30', 'max:300'],
            'riwayat_penyakit' => ['nullable', 'string', 'max:1000'],
            'status_donor' => ['required', Rule::in(['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])],
        ], [
            'password.min' => 'Kata sandi minimal harus terdiri dari 8 karakter.',
            'nik.regex' => 'NIK harus terdiri dari tepat 16 digit angka.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
            'tanggal_lahir.before' => 'Tanggal lahir harus sebelum hari ini.',
        ]);

        $role = Role::query()->where('name', 'pendonor')->firstOrFail();

        $donor = DB::transaction(function () use ($request, $validated, $role) {
            $user = User::query()->create([
                'name' => trim($validated['name']),
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'pendonor',
                'no_hp' => $validated['no_hp'],
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->roles()->attach($role->id);

            $donor = Pendonor::query()->create([
                'user_id' => $user->id,
                'nik' => $validated['nik'],
                'alamat' => trim($validated['alamat']),
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'golongan_darah_id' => $validated['golongan_darah_id'],
                'berat_badan' => $validated['berat_badan'],
                'riwayat_penyakit' => $validated['riwayat_penyakit'] ?? null,
                'status_donor' => $validated['status_donor'],
            ]);

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Mendaftarkan pendonor {$user->email}.",
                'waktu' => now(),
            ]);

            return $donor->load(['user', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Pendonor berhasil didaftarkan.',
            'data' => $this->donorPayload($donor),
        ], 201);
    }

    public function updateDonor(Request $request, Pendonor $pendonor): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'nik' => trim((string) $request->input('nik', '')),
            'no_hp' => trim((string) $request->input('no_hp', '')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($pendonor->user_id)],
            'no_hp' => ['required', 'string', 'min:8', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'nik' => ['required', 'string', 'regex:/^\d{16}$/', Rule::unique('pendonor', 'nik')->ignore($pendonor->id)],
            'alamat' => ['required', 'string', 'max:500'],
            'tanggal_lahir' => ['required', 'date', 'before:today'],
            'jenis_kelamin' => ['required', Rule::in(['L', 'P'])],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'berat_badan' => ['required', 'numeric', 'min:30', 'max:300'],
            'riwayat_penyakit' => ['nullable', 'string', 'max:1000'],
            'status_donor' => ['required', Rule::in(['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])],
        ], [
            'nik.regex' => 'NIK harus terdiri dari tepat 16 digit angka.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
            'tanggal_lahir.before' => 'Tanggal lahir harus sebelum hari ini.',
        ]);

        $donor = DB::transaction(function () use ($request, $pendonor, $validated) {
            $pendonor->user()->update([
                'name' => trim($validated['name']),
                'email' => $validated['email'],
                'no_hp' => $validated['no_hp'],
            ]);

            $pendonor->update([
                'nik' => $validated['nik'],
                'alamat' => trim($validated['alamat']),
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'golongan_darah_id' => $validated['golongan_darah_id'],
                'berat_badan' => $validated['berat_badan'],
                'riwayat_penyakit' => $validated['riwayat_penyakit'] ?? null,
                'status_donor' => $validated['status_donor'],
            ]);

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Memperbarui data pendonor {$validated['email']}.",
                'waktu' => now(),
            ]);

            return $pendonor->refresh()->load(['user', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Data pendonor berhasil diperbarui.',
            'data' => $this->donorPayload($donor),
        ]);
    }

    public function updateDonorStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status_donor' => ['required', Rule::in(['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])],
        ]);

        $donor = $request->user()->pendonor;
        abort_if(! $donor, 404, 'Data pendonor tidak ditemukan.');

        $donor->update($validated);

        return response()->json([
            'message' => 'Status donor berhasil diperbarui.',
            'data' => $this->donorPayload($donor->refresh()->load(['user', 'golonganDarah'])),
        ]);
    }

    public function updateOwnDonorProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $donor = $user->pendonor;

        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'nik' => trim((string) $request->input('nik', '')),
            'no_hp' => trim((string) $request->input('no_hp', '')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8', 'max:128'],
            'no_hp' => ['required', 'string', 'min:8', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'nik' => ['required', 'string', 'regex:/^\d{16}$/', Rule::unique('pendonor', 'nik')->ignore($donor?->id)],
            'alamat' => ['required', 'string', 'max:500'],
            'tanggal_lahir' => ['required', 'date', 'before:today'],
            'jenis_kelamin' => ['required', Rule::in(['L', 'P'])],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'berat_badan' => ['required', 'numeric', 'min:30', 'max:300'],
            'riwayat_penyakit' => ['nullable', 'string', 'max:1000'],
            'status_donor' => ['required', Rule::in(['tersedia', 'tidak_tersedia', 'menunggu_verifikasi', 'sedang_donor', 'tidak_layak_sementara'])],
        ], [
            'password.min' => 'Kata sandi minimal harus terdiri dari 8 karakter.',
            'nik.regex' => 'NIK harus terdiri dari tepat 16 digit angka.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
            'tanggal_lahir.before' => 'Tanggal lahir harus sebelum hari ini.',
        ]);

        $emailChanged = strtolower($validated['email']) !== strtolower($user->email);
        $passwordChanged = ! empty($validated['password']);

        $payload = [
            'name' => trim($validated['name']),
            'email' => $validated['email'],
            'no_hp' => $validated['no_hp'],
        ];

        if ($passwordChanged) {
            $payload['password'] = Hash::make($validated['password']);
        }

        $savedDonor = DB::transaction(function () use ($request, $user, $donor, $validated, $payload, $emailChanged, $passwordChanged) {
            $user->update($payload);

            if ($emailChanged) {
                $user->forceFill(['email_verified_at' => null])->save();
            }

            if ($passwordChanged) {
                $user->forceFill(['remember_token' => Str::random(60)])->save();
                $this->revokeUserDatabaseSessions($user->id, $request->session()->getId());
            }

            $donorAttributes = [
                'nik' => $validated['nik'],
                'alamat' => trim($validated['alamat']),
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'golongan_darah_id' => $validated['golongan_darah_id'],
                'berat_badan' => $validated['berat_badan'],
                'riwayat_penyakit' => $validated['riwayat_penyakit'] ?? null,
                'status_donor' => $validated['status_donor'],
            ];

            if ($donor) {
                $donor->update($donorAttributes);
            } else {
                $donor = Pendonor::query()->create([
                    'user_id' => $user->id,
                    ...$donorAttributes,
                ]);
            }

            LogAktivitas::query()->create([
                'user_id' => $user->id,
                'aktivitas' => "Memperbarui profil pendonor {$validated['email']}.",
                'waktu' => now(),
            ]);

            return $donor->refresh()->load(['user', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Profil pendonor berhasil diperbarui.',
            'data' => $this->donorPayload($savedDonor),
        ]);
    }

    public function notifyMatchingDonors(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'fasilitas_kesehatan_id' => ['nullable', 'exists:fasilitas_kesehatan,id'],
            'lokasi' => ['nullable', 'string', 'max:100'],
            'pesan' => ['nullable', 'string', 'max:500'],
        ]);

        if (! empty($validated['fasilitas_kesehatan_id'])) {
            $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);
        }

        $bloodType = GolonganDarah::query()->findOrFail($validated['golongan_darah_id']);

        // Find facility
        $facilityId = $validated['fasilitas_kesehatan_id'] ?? $request->user()->fasilitasKesehatan->first()?->id;
        $facility = $facilityId ? FasilitasKesehatan::query()->find($facilityId) : null;
        $facilityName = $facility ? $facility->nama_faskes : 'Fasilitas Kesehatan Terdekat';

        // Find donors with matching blood type and location
        $donorsQuery = Pendonor::query()
            ->with('user')
            ->where('golongan_darah_id', $bloodType->id)
            ->where('status_donor', 'tersedia');

        $location = isset($validated['lokasi']) ? trim($validated['lokasi']) : '';
        if ($location !== '') {
            $donorsQuery->where('alamat', 'like', '%'.$this->escapeLike($location).'%');
        }

        $donors = $donorsQuery->get();

        $notifications = $donors->map(fn (Pendonor $donor) => [
            'user_id' => $donor->user_id,
            'judul' => 'Kebutuhan Darah Mendadak '.$bloodType->label(),
            'pesan' => $validated['pesan'] ?? "Dibutuhkan segera donor darah golongan {$bloodType->label()} untuk kebutuhan darurat di {$facilityName}. Apakah Anda bersedia mendonor?",
            'status_baca' => 'belum',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if ($notifications->isNotEmpty()) {
            Notifikasi::query()->insert($notifications->all());

            $subject = 'Kebutuhan Darah Mendadak '.$bloodType->label();
            $body = $validated['pesan'] ?? "Dibutuhkan segera donor darah golongan {$bloodType->label()} untuk kebutuhan darurat di {$facilityName}.";
            Notification::send(
                $donors->pluck('user')->filter(),
                new DonorNeedMailNotification($subject, $body, $facilityName),
            );
        }

        LogAktivitas::query()->create([
            'user_id' => $request->user()?->id,
            'aktivitas' => "Mengirim siaran notifikasi donor {$bloodType->label()} ke {$notifications->count()} pendonor.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Notifikasi donor berhasil diproses dan dikirim.',
            'total_notifikasi' => $notifications->count(),
        ]);
    }

    public function storeDonationRecord(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'pendonor_id' => ['required', 'exists:pendonor,id'],
            'fasilitas_kesehatan_id' => ['required', 'exists:fasilitas_kesehatan,id'],
            'tanggal_donor' => ['required', 'date', 'before_or_equal:today'],
            'jumlah_kantong' => ['required', 'integer', 'min:1', 'max:10'],
            'status' => ['required', Rule::in(['berhasil', 'gagal'])],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $this->abortIfCannotUseFacility($request, (int) $validated['fasilitas_kesehatan_id']);

        $donation = DB::transaction(function () use ($request, $validated) {
            $donor = Pendonor::query()->with('user')->findOrFail($validated['pendonor_id']);
            $donation = DonorDarah::query()->create($validated);

            if ($validated['status'] === 'berhasil') {
                if (! $donor->tanggal_donor_terakhir || $validated['tanggal_donor'] >= $donor->tanggal_donor_terakhir->toDateString()) {
                    $donor->update(['tanggal_donor_terakhir' => $validated['tanggal_donor']]);
                }
            }

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Mencatat riwayat donor #{$donation->id} untuk {$donor->user->name} ({$validated['status']}).",
                'waktu' => now(),
            ]);

            return $donation->load(['pendonor.user', 'fasilitasKesehatan']);
        });

        return response()->json([
            'message' => 'Riwayat donor darah berhasil dicatat.',
            'data' => [
                'id' => $donation->id,
                'pendonor_id' => $donation->pendonor_id,
                'faskes' => $donation->fasilitasKesehatan->nama_faskes,
                'tanggal_donor' => $donation->tanggal_donor?->toDateString(),
                'jumlah_kantong' => (int) $donation->jumlah_kantong,
                'status' => $donation->status,
                'catatan' => $donation->catatan,
            ],
        ], 201);
    }

    public function markNotificationRead(Request $request, Notifikasi $notifikasi): JsonResponse
    {
        abort_unless($notifikasi->user_id === $request->user()?->id, 403, 'Notifikasi bukan milik akun ini.');

        $notifikasi->update(['status_baca' => 'dibaca']);

        return response()->json([
            'message' => 'Notifikasi ditandai sudah dibaca.',
            'data' => $notifikasi->refresh(),
        ]);
    }

    public function markAllNotificationsRead(Request $request): JsonResponse
    {
        $updated = Notifikasi::query()
            ->where('user_id', $request->user()?->id)
            ->where('status_baca', 'belum')
            ->update(['status_baca' => 'dibaca']);

        return response()->json([
            'message' => 'Semua notifikasi ditandai sudah dibaca.',
            'updated' => $updated,
        ]);
    }

    public function updateRequestStatus(Request $request, PermintaanDarah $permintaanDarah): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['menunggu', 'diproses', 'diterima', 'ditolak', 'selesai'])],
            'catatan' => ['nullable', 'string', 'max:1000'],
            'fulfillment_facility_id' => ['nullable', 'exists:fasilitas_kesehatan,id'],
            'kantong_darah_ids' => ['nullable', 'array'],
            'kantong_darah_ids.*' => ['integer', 'exists:kantong_darah,id'],
        ]);

        $bloodRequest = DB::transaction(function () use ($request, $permintaanDarah, $validated) {
            $bloodRequest = PermintaanDarah::query()
                ->with(['fasilitasKesehatan', 'golonganDarah'])
                ->lockForUpdate()
                ->findOrFail($permintaanDarah->id);
            $previousStatus = $bloodRequest->status;
            $usedBagCodes = [];

            abort_if(
                in_array($previousStatus, ['selesai', 'ditolak'], true) && $validated['status'] !== $previousStatus,
                422,
                'Permintaan yang sudah selesai atau ditolak tidak dapat diubah statusnya lagi.',
            );

            if ($validated['status'] === 'selesai' && $previousStatus !== 'selesai') {
                $sourceStock = $this->findFulfillmentStock(
                    $bloodRequest,
                    $request->user(),
                    isset($validated['fulfillment_facility_id']) ? (int) $validated['fulfillment_facility_id'] : null,
                );

                abort_if(
                    ! $sourceStock,
                    422,
                    'Stok fasilitas pemroses tidak cukup untuk menyelesaikan permintaan ini.',
                );

                $sourceStock->decrement('jumlah_kantong', $bloodRequest->jumlah_kantong);
                $sourceStock->forceFill(['tanggal_update' => now()])->save();

                $bagIds = $validated['kantong_darah_ids'] ?? [];
                if ($bagIds !== []) {
                    $bags = KantongDarah::query()
                        ->whereIn('id', $bagIds)
                        ->where('fasilitas_kesehatan_id', $sourceStock->fasilitas_kesehatan_id)
                        ->where('golongan_darah_id', $bloodRequest->golongan_darah_id)
                        ->where('status', 'tersedia')
                        ->lockForUpdate()
                        ->get();

                    abort_if(
                        $bags->count() !== count(array_unique($bagIds)),
                        422,
                        'Sebagian kantong darah yang dipilih tidak tersedia di fasilitas pemroses.',
                    );
                } else {
                    $bags = KantongDarah::query()
                        ->where('fasilitas_kesehatan_id', $sourceStock->fasilitas_kesehatan_id)
                        ->where('golongan_darah_id', $bloodRequest->golongan_darah_id)
                        ->where('status', 'tersedia')
                        ->orderBy('tanggal_kedaluwarsa')
                        ->limit($bloodRequest->jumlah_kantong)
                        ->lockForUpdate()
                        ->get();
                }

                if ($bags->isNotEmpty()) {
                    KantongDarah::query()->whereIn('id', $bags->pluck('id'))->update(['status' => 'digunakan']);
                    $usedBagCodes = $bags->pluck('kode_kantong')->all();
                }
            }

            $bloodRequest->update([
                'status' => $validated['status'],
                'catatan' => $validated['catatan'] ?? $bloodRequest->catatan,
            ]);

            $bagSuffix = $usedBagCodes !== [] ? ' (kantong FEFO: '.implode(', ', $usedBagCodes).')' : '';

            LogAktivitas::query()->create([
                'user_id' => $request->user()?->id,
                'aktivitas' => "Mengubah status permintaan darah #{$bloodRequest->id} menjadi {$validated['status']}{$bagSuffix}.",
                'waktu' => now(),
            ]);

            return $bloodRequest->refresh()->load(['fasilitasKesehatan', 'golonganDarah']);
        });

        return response()->json([
            'message' => 'Status permintaan darah berhasil diperbarui.',
            'data' => $this->requestPayload($bloodRequest),
        ]);
    }

    public function accessMatrix(): JsonResponse
    {
        $permissions = Permission::query()
            ->orderBy('group_name')
            ->orderBy('label')
            ->get()
            ->map(fn (Permission $permission) => [
                'id' => $permission->id,
                'name' => $permission->name,
                'label' => $permission->label,
                'group_name' => $permission->group_name,
            ]);

        $roles = Role::query()
            ->with('permissions')
            ->whereIn('name', ['super_admin', 'admin_pmi', 'admin_faskes', 'pendonor'])
            ->orderByRaw("CASE name
                WHEN 'super_admin' THEN 1
                WHEN 'admin_pmi' THEN 2
                WHEN 'admin_faskes' THEN 3
                WHEN 'pendonor' THEN 4
                ELSE 5
            END")
            ->get()
            ->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'label' => $role->label,
                'description' => $role->description,
                'permissions' => $role->permissions->pluck('name')->values(),
            ]);

        return response()->json([
            'roles' => $roles,
            'permissions' => $permissions,
        ]);
    }

    public function references(): JsonResponse
    {
        return response()->json([
            'golongan_darah' => GolonganDarah::query()->orderBy('golongan')->orderBy('rhesus', 'desc')->get(),
            'fasilitas_kesehatan' => FasilitasKesehatan::query()->orderBy('nama_faskes')->get(),
            'roles' => Role::query()
                ->whereIn('name', ['super_admin', 'admin_pmi', 'admin_faskes', 'pendonor'])
                ->orderByRaw("CASE name
                    WHEN 'super_admin' THEN 1
                    WHEN 'admin_pmi' THEN 2
                    WHEN 'admin_faskes' THEN 3
                    WHEN 'pendonor' THEN 4
                    ELSE 5
                END")
                ->get(),
        ]);
    }

    /**
     * Daftar fasilitas kesehatan (PMI, RS, Puskesmas, Klinik) untuk publik.
     * Termasuk informasi lokasi, kontak, dan jenis fasilitas.
     */
    public function publicFacilities(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'jenis_faskes' => ['nullable', Rule::in(['pmi', 'rumah_sakit', 'puskesmas', 'klinik'])],
            'search' => ['nullable', 'string', 'max:100'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $search = isset($validated['search']) ? trim($validated['search']) : null;

        $facilities = FasilitasKesehatan::query()
            ->when($validated['jenis_faskes'] ?? null, fn ($query, string $type) => $query->where('jenis_faskes', $type))
            ->when($search, fn ($query, string $term) => $query
                ->where(fn ($q) => $q
                    ->where('nama_faskes', 'like', '%'.$this->escapeLike($term).'%')
                    ->orWhere('alamat', 'like', '%'.$this->escapeLike($term).'%')))
            ->orderBy('nama_faskes')
            ->get()
            ->map(function (FasilitasKesehatan $facility) use ($validated) {
                $distance = null;

                if (isset($validated['latitude'], $validated['longitude'], $facility->latitude, $facility->longitude)) {
                    $distance = $this->distanceInKilometers(
                        (float) $validated['latitude'],
                        (float) $validated['longitude'],
                        (float) $facility->latitude,
                        (float) $facility->longitude,
                    );
                }

                return [
                    'id' => $facility->id,
                    'nama_faskes' => $facility->nama_faskes,
                    'jenis_faskes' => $facility->jenis_faskes,
                    'alamat' => $facility->alamat,
                    'latitude' => $facility->latitude,
                    'longitude' => $facility->longitude,
                    'no_telepon' => $facility->no_telepon,
                    'jarak_km' => $distance,
                ];
            })
            ->when(
                isset($validated['latitude'], $validated['longitude']),
                fn ($collection) => $collection->sortBy('jarak_km')->values()
            );

        return response()->json(['data' => $facilities]);
    }

    /**
     * Daftar kebutuhan darah darurat untuk publik.
     * Hanya menampilkan permintaan aktif (menunggu, diproses, diterima)
     * tanpa data pasien sensitif.
     */
    public function publicEmergencyNeeds(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'golongan' => ['nullable', Rule::in(['A', 'B', 'AB', 'O'])],
            'rhesus' => ['nullable', Rule::in(['+', '-'])],
            'tingkat_urgensi' => ['nullable', Rule::in(['rendah', 'sedang', 'darurat'])],
        ]);

        $requests = PermintaanDarah::query()
            ->with(['fasilitasKesehatan', 'golonganDarah'])
            ->whereIn('status', ['menunggu', 'diproses', 'diterima'])
            ->when($validated['golongan'] ?? null, fn ($query, string $bloodType) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('golongan', $bloodType)))
            ->when($validated['rhesus'] ?? null, fn ($query, string $rhesus) => $query
                ->whereHas('golonganDarah', fn ($typeQuery) => $typeQuery->where('rhesus', $rhesus)))
            ->when($validated['tingkat_urgensi'] ?? null, fn ($query, string $urgency) => $query
                ->where('tingkat_urgensi', $urgency))
            ->latest('tanggal_permintaan')
            ->limit(30)
            ->get()
            ->map(fn (PermintaanDarah $bloodRequest) => $this->publicRequestPayload($bloodRequest));

        return response()->json(['data' => $requests]);
    }

    /**
     * Informasi umum donor darah untuk publik.
     * Menampilkan statistik donor dan informasi edukasi.
     */
    public function publicDonorInfo(): JsonResponse
    {
        $donorStats = [
            'total_donor_aktif' => Pendonor::query()->where('status_donor', 'tersedia')->count(),
            'total_pendonor_terdaftar' => Pendonor::query()->count(),
            'donor_by_blood_type' => GolonganDarah::query()
                ->withCount(['pendonor as active_donors_count' => fn ($query) => $query->where('status_donor', 'tersedia')])
                ->orderByRaw("CASE golongan WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'AB' THEN 3 ELSE 4 END")
                ->orderBy('rhesus', 'desc')
                ->get()
                ->map(fn (GolonganDarah $type) => [
                    'label' => $type->label(),
                    'total' => (int) $type->active_donors_count,
                ]),
        ];

        $syaratDonor = [
            'Usia 17 - 65 tahun.',
            'Berat badan minimal 45 kg.',
            'Tekanan darah normal (sistole 100-170, diastole 70-100).',
            'Kadar hemoglobin minimal 12,5 g/dL.',
            'Tidak sedang menderita penyakit menular (Hepatitis B/C, HIV/AIDS, Sifilis).',
            'Tidak sedang mengonsumsi obat-obatan tertentu.',
            'Jarak donor terakhir minimal 56 hari (8 minggu).',
            'Tidak sedang hamil atau menyusui.',
            'Tidur minimal 5 jam sebelum donor.',
        ];

        return response()->json([
            'statistik' => $donorStats,
            'syarat_donor' => $syaratDonor,
        ]);
    }

    private function stockPayload(StokDarah $stock): array
    {
        return [
            'id' => $stock->id,
            'golongan' => $stock->golonganDarah->label(),
            'golongan_darah_id' => $stock->golongan_darah_id,
            'jumlah_kantong' => (int) $stock->jumlah_kantong,
            'lokasi_penyimpanan' => $stock->lokasi_penyimpanan,
            'tanggal_update' => $stock->tanggal_update?->toIso8601String(),
            'faskes' => [
                'id' => $stock->fasilitasKesehatan->id,
                'nama_faskes' => $stock->fasilitasKesehatan->nama_faskes,
                'jenis_faskes' => $stock->fasilitasKesehatan->jenis_faskes,
                'alamat' => $stock->fasilitasKesehatan->alamat,
                'no_telepon' => $stock->fasilitasKesehatan->no_telepon,
            ],
        ];
    }

    private function requestPayload(PermintaanDarah $bloodRequest): array
    {
        return [
            'id' => $bloodRequest->id,
            'nama_pasien' => $bloodRequest->nama_pasien,
            'nomor_rekam_medis' => $bloodRequest->nomor_rekam_medis,
            'ruang_perawatan' => $bloodRequest->ruang_perawatan,
            'diagnosa' => $bloodRequest->diagnosa,
            'golongan' => $bloodRequest->golonganDarah->label(),
            'golongan_darah_id' => $bloodRequest->golongan_darah_id,
            'jumlah_kantong' => (int) $bloodRequest->jumlah_kantong,
            'tingkat_urgensi' => $bloodRequest->tingkat_urgensi,
            'status' => $bloodRequest->status,
            'catatan' => $bloodRequest->catatan,
            'tanggal_permintaan' => $bloodRequest->tanggal_permintaan?->toIso8601String(),
            'faskes' => [
                'id' => $bloodRequest->fasilitasKesehatan->id,
                'nama_faskes' => $bloodRequest->fasilitasKesehatan->nama_faskes,
                'jenis_faskes' => $bloodRequest->fasilitasKesehatan->jenis_faskes,
            ],
        ];
    }

    private function donorPayload(Pendonor $donor): array
    {
        return [
            'id' => $donor->id,
            'nama' => $donor->user->name,
            'email' => $donor->user->email,
            'no_hp' => $donor->user->no_hp,
            'nik' => $donor->nik,
            'alamat' => $donor->alamat,
            'golongan' => $donor->golonganDarah->label(),
            'golongan_darah_id' => $donor->golongan_darah_id,
            'jenis_kelamin' => $donor->jenis_kelamin,
            'berat_badan' => (float) $donor->berat_badan,
            'riwayat_penyakit' => $donor->riwayat_penyakit,
            'tanggal_lahir' => $donor->tanggal_lahir?->toDateString(),
            'tanggal_donor_terakhir' => $donor->tanggal_donor_terakhir?->toDateString(),
            'status_donor' => $donor->status_donor,
        ];
    }

    /**
     * Payload pendonor untuk akses publik (tanpa login).
     * Menyembunyikan data sensitif: NIK, no HP, alamat lengkap, email, riwayat penyakit.
     */
    private function publicDonorPayload(Pendonor $donor): array
    {
        return [
            'id' => $donor->id,
            'nama' => $donor->user->name,
            'golongan' => $donor->golonganDarah->label(),
            'jenis_kelamin' => $donor->jenis_kelamin,
            'kota' => $this->extractCity($donor->alamat),
            'tanggal_donor_terakhir' => $donor->tanggal_donor_terakhir?->toDateString(),
            'status_donor' => $donor->status_donor,
        ];
    }

    /**
     * Payload permintaan darah untuk akses publik (tanpa login).
     * Menyembunyikan data pasien sensitif: nama lengkap pasien, nomor rekam medis,
     * ruang perawatan, diagnosa.
     */
    private function publicRequestPayload(PermintaanDarah $bloodRequest): array
    {
        return [
            'id' => $bloodRequest->id,
            'golongan' => $bloodRequest->golonganDarah->label(),
            'jumlah_kantong' => (int) $bloodRequest->jumlah_kantong,
            'tingkat_urgensi' => $bloodRequest->tingkat_urgensi,
            'status' => $bloodRequest->status,
            'tanggal_permintaan' => $bloodRequest->tanggal_permintaan?->toIso8601String(),
            'faskes' => [
                'id' => $bloodRequest->fasilitasKesehatan->id,
                'nama_faskes' => $bloodRequest->fasilitasKesehatan->nama_faskes,
                'jenis_faskes' => $bloodRequest->fasilitasKesehatan->jenis_faskes,
            ],
        ];
    }

    /**
     * Ambil nama kota/kabupaten dari alamat lengkap untuk tampilan publik.
     */
    private function extractCity(?string $address): string
    {
        if (! $address) {
            return '-';
        }

        $parts = array_values(array_filter(array_map('trim', explode(',', $address)), fn (string $part) => $part !== ''));

        if ($parts === []) {
            return '-';
        }

        // Ambil segmen paling akhir (kota/kabupaten pada format "Jalan/Kecamatan, Kota")
        return $parts[count($parts) - 1];
    }

    private function bloodBagPayload(KantongDarah $bag): array
    {
        return [
            'id' => $bag->id,
            'kode_kantong' => $bag->kode_kantong,
            'golongan' => $bag->golonganDarah->label(),
            'golongan_darah_id' => $bag->golongan_darah_id,
            'tanggal_donor' => $bag->tanggal_donor?->toDateString(),
            'tanggal_kedaluwarsa' => $bag->tanggal_kedaluwarsa?->toDateString(),
            'lokasi_penyimpanan' => $bag->lokasi_penyimpanan,
            'status' => $bag->status,
            'faskes' => [
                'id' => $bag->fasilitasKesehatan->id,
                'nama_faskes' => $bag->fasilitasKesehatan->nama_faskes,
                'jenis_faskes' => $bag->fasilitasKesehatan->jenis_faskes,
            ],
        ];
    }

    private function systemReports(): array
    {
        return [
            'users_by_role' => Role::query()
                ->withCount('users')
                ->whereIn('name', ['super_admin', 'admin_pmi', 'admin_faskes', 'pendonor'])
                ->orderByRaw("CASE name
                    WHEN 'super_admin' THEN 1
                    WHEN 'admin_pmi' THEN 2
                    WHEN 'admin_faskes' THEN 3
                    WHEN 'pendonor' THEN 4
                    ELSE 5
                END")
                ->get()
                ->map(fn (Role $role) => [
                    'label' => $role->label,
                    'total' => (int) $role->users_count,
                ]),
            'stock_by_facility' => FasilitasKesehatan::query()
                ->withSum('stokDarah as total_stok', 'jumlah_kantong')
                ->orderBy('nama_faskes')
                ->get()
                ->map(fn (FasilitasKesehatan $facility) => [
                    'nama_faskes' => $facility->nama_faskes,
                    'jenis_faskes' => $facility->jenis_faskes,
                    'total_stok' => (int) ($facility->total_stok ?? 0),
                ]),
            'requests_by_status' => PermintaanDarah::query()
                ->select('status', DB::raw('count(*) as total'))
                ->groupBy('status')
                ->orderBy('status')
                ->get()
                ->map(fn (PermintaanDarah $item) => [
                    'status' => $item->status,
                    'total' => (int) $item->total,
                ]),
            'donors_by_status' => Pendonor::query()
                ->select('status_donor', DB::raw('count(*) as total'))
                ->groupBy('status_donor')
                ->orderBy('status_donor')
                ->get()
                ->map(fn (Pendonor $item) => [
                    'status' => $item->status_donor,
                    'total' => (int) $item->total,
                ]),
        ];
    }

    private function pmiReports($facilityIds): array
    {
        return [
            'stock_by_blood_type' => StokDarah::query()
                ->with('golonganDarah')
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->get()
                ->groupBy(fn (StokDarah $stock) => $stock->golonganDarah->label())
                ->map(fn ($stocks, string $label) => [
                    'label' => $label,
                    'total' => (int) $stocks->sum('jumlah_kantong'),
                ])
                ->values(),
            'bag_by_status' => KantongDarah::query()
                ->select('status', DB::raw('count(*) as total'))
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->groupBy('status')
                ->orderBy('status')
                ->get()
                ->map(fn (KantongDarah $bag) => [
                    'status' => $bag->status,
                    'total' => (int) $bag->total,
                ]),
            'requests_by_status' => PermintaanDarah::query()
                ->select('status', DB::raw('count(*) as total'))
                ->groupBy('status')
                ->orderBy('status')
                ->get()
                ->map(fn (PermintaanDarah $item) => [
                    'status' => $item->status,
                    'total' => (int) $item->total,
                ]),
            'distribution_by_blood_type' => PermintaanDarah::query()
                ->with('golonganDarah')
                ->where('status', 'selesai')
                ->get()
                ->groupBy(fn (PermintaanDarah $bloodRequest) => $bloodRequest->golonganDarah->label())
                ->map(fn ($requests, string $label) => [
                    'label' => $label,
                    'total' => (int) $requests->sum('jumlah_kantong'),
                ])
                ->values(),
        ];
    }

    private function faskesReports($facilityIds): array
    {
        return [
            'local_stock_by_blood_type' => StokDarah::query()
                ->with('golonganDarah')
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->get()
                ->groupBy(fn (StokDarah $stock) => $stock->golonganDarah->label())
                ->map(fn ($stocks, string $label) => [
                    'label' => $label,
                    'total' => (int) $stocks->sum('jumlah_kantong'),
                ])
                ->values(),
            'requests_by_status' => PermintaanDarah::query()
                ->select('status', DB::raw('count(*) as total'))
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->groupBy('status')
                ->orderBy('status')
                ->get()
                ->map(fn (PermintaanDarah $item) => [
                    'status' => $item->status,
                    'total' => (int) $item->total,
                ]),
            'requests_by_urgency' => PermintaanDarah::query()
                ->select('tingkat_urgensi', DB::raw('count(*) as total'))
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->groupBy('tingkat_urgensi')
                ->orderBy('tingkat_urgensi')
                ->get()
                ->map(fn (PermintaanDarah $item) => [
                    'urgensi' => $item->tingkat_urgensi,
                    'total' => (int) $item->total,
                ]),
            'requested_bags_by_blood_type' => PermintaanDarah::query()
                ->with('golonganDarah')
                ->whereIn('fasilitas_kesehatan_id', $facilityIds)
                ->get()
                ->groupBy(fn (PermintaanDarah $bloodRequest) => $bloodRequest->golonganDarah->label())
                ->map(fn ($requests, string $label) => [
                    'label' => $label,
                    'total' => (int) $requests->sum('jumlah_kantong'),
                ])
                ->values(),
        ];
    }

    private function abortIfCannotUseFacility(Request $request, int $facilityId): void
    {
        $user = $request->user();

        if ($user->hasPermission('manage_roles')) {
            return;
        }

        abort_unless(
            $user->fasilitasKesehatan()->where('fasilitas_kesehatan.id', $facilityId)->exists(),
            403,
            'User tidak memiliki akses ke fasilitas kesehatan ini.',
        );
    }

    private function adjustStockFromBloodBag(int $facilityId, int $bloodTypeId, int $delta): void
    {
        $stock = StokDarah::query()
            ->where('fasilitas_kesehatan_id', $facilityId)
            ->where('golongan_darah_id', $bloodTypeId)
            ->lockForUpdate()
            ->first();

        if (! $stock) {
            if ($delta <= 0) {
                return;
            }

            StokDarah::query()->create([
                'fasilitas_kesehatan_id' => $facilityId,
                'golongan_darah_id' => $bloodTypeId,
                'jumlah_kantong' => $delta,
                'lokasi_penyimpanan' => null,
                'tanggal_update' => now(),
            ]);

            return;
        }

        $stock->forceFill([
            'jumlah_kantong' => max(0, $stock->jumlah_kantong + $delta),
            'tanggal_update' => now(),
        ])->save();
    }

    private function findFulfillmentStock(PermintaanDarah $bloodRequest, User $user, ?int $facilityId = null): ?StokDarah
    {
        $stockQuery = StokDarah::query()
            ->where('golongan_darah_id', $bloodRequest->golongan_darah_id)
            ->where('jumlah_kantong', '>=', $bloodRequest->jumlah_kantong)
            ->orderByDesc('jumlah_kantong')
            ->lockForUpdate();

        if ($facilityId) {
            if (! $user->hasPermission('manage_roles')) {
                abort_unless(
                    $user->fasilitasKesehatan()->where('fasilitas_kesehatan.id', $facilityId)->exists(),
                    403,
                    'User tidak memiliki akses ke fasilitas pemroses ini.',
                );
            }

            $stockQuery->where('fasilitas_kesehatan_id', $facilityId);

            return $stockQuery->first();
        }

        if (! $user->hasPermission('manage_roles')) {
            $facilityIds = $user->fasilitasKesehatan()->pluck('fasilitas_kesehatan.id');

            if ($facilityIds->isEmpty()) {
                return null;
            }

            $stockQuery->whereIn('fasilitas_kesehatan_id', $facilityIds);
        }

        return $stockQuery->first();
    }

    private function paginationMeta($paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }

    private function legacyRoleForUserColumn(string $role): string
    {
        return $role === 'admin_faskes' ? 'admin_rs' : $role;
    }

    private function abortIfInvalidUserFacility(Role $role, ?FasilitasKesehatan $facility): void
    {
        if ($role->name === 'admin_pmi') {
            abort_unless($facility?->jenis_faskes === 'pmi', 422, 'Admin PMI wajib ditautkan ke fasilitas PMI.');

            return;
        }

        if ($role->name === 'admin_faskes') {
            abort_unless(
                $facility && in_array($facility->jenis_faskes, ['rumah_sakit', 'puskesmas', 'klinik'], true),
                422,
                'Admin faskes wajib ditautkan ke rumah sakit, puskesmas, atau klinik.',
            );

            return;
        }

        abort_if($facility, 422, 'Role ini tidak memakai tautan fasilitas.');
    }

    private function userSummaryPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'email_verified' => $user->hasVerifiedEmail(),
            'no_hp' => $user->no_hp,
            'role_ids' => $user->roles->pluck('id')->values(),
            'primary_role' => $user->primaryRoleName(),
            'roles' => $user->roles->pluck('label')->values(),
            'fasilitas_ids' => $user->fasilitasKesehatan->pluck('id')->values(),
            'fasilitas' => $user->fasilitasKesehatan->pluck('nama_faskes')->values(),
            'jabatan' => $user->fasilitasKesehatan->first()?->pivot?->jabatan,
        ];
    }

    private function escapeLike(string $value): string
    {
        return addcslashes($value, '\\%_');
    }

    private function revokeUserDatabaseSessions(int $userId, ?string $exceptSessionId = null): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        $query = DB::table(config('session.table', 'sessions'))->where('user_id', $userId);
        if ($exceptSessionId) {
            $query->where('id', '!=', $exceptSessionId);
        }
        $query->delete();
    }

    private function distanceInKilometers(float $originLat, float $originLng, float $targetLat, float $targetLng): float
    {
        $earthRadius = 6371;
        $latDelta = deg2rad($targetLat - $originLat);
        $lngDelta = deg2rad($targetLng - $originLng);

        $a = sin($latDelta / 2) ** 2
            + cos(deg2rad($originLat)) * cos(deg2rad($targetLat)) * sin($lngDelta / 2) ** 2;

        return round($earthRadius * 2 * atan2(sqrt($a), sqrt(1 - $a)), 2);
    }
}
