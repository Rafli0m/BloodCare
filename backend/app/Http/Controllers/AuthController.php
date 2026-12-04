<?php

namespace App\Http\Controllers;

use App\Models\GolonganDarah;
use App\Models\LogAktivitas;
use App\Models\Pendonor;
use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        if (! $request->user()) {
            return response()->json([
                'authenticated' => false,
                'user' => null,
            ]);
        }

        return response()->json([
            'authenticated' => true,
            'user' => $this->userPayload($request->user()),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'password' => ['required', 'string', 'max:128'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
        ];

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'Email atau kata sandi tidak sesuai.',
            ]);
        }

        $request->session()->regenerate();

        $user = $request->user();
        if ($user) {
            LogAktivitas::query()->create([
                'user_id' => $user->id,
                'aktivitas' => "Login berhasil untuk akun {$user->email}.",
                'waktu' => now(),
            ]);
        }

        return response()->json([
            'message' => 'Login berhasil.',
            'user' => $this->userPayload($user),
        ]);
    }

    public function register(Request $request): JsonResponse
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
            'password_confirmation' => ['sometimes', 'same:password'],
            'no_hp' => ['required', 'string', 'min:8', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'nik' => ['required', 'string', 'regex:/^\d{16}$/', 'unique:pendonor,nik'],
            'alamat' => ['required', 'string', 'max:500'],
            'tanggal_lahir' => ['required', 'date', 'before:today'],
            'jenis_kelamin' => ['required', 'in:L,P'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'berat_badan' => ['required', 'numeric', 'min:30', 'max:300'],
            'riwayat_penyakit' => ['nullable', 'string', 'max:1000'],
        ], [
            'nik.regex' => 'NIK harus terdiri dari tepat 16 digit angka.',
            'no_hp.regex' => 'Format nomor handphone tidak valid.',
            'password.min' => 'Kata sandi minimal harus terdiri dari 8 karakter.',
            'password_confirmation.same' => 'Konfirmasi kata sandi tidak cocok.',
            'tanggal_lahir.before' => 'Tanggal lahir harus sebelum hari ini.',
        ]);

        $role = Role::query()->where('name', 'pendonor')->firstOrFail();
        $bloodType = GolonganDarah::query()->findOrFail($validated['golongan_darah_id']);

        [$user, $donor] = DB::transaction(function () use ($validated, $role, $bloodType) {
            $user = User::query()->create([
                'name' => trim($validated['name']),
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'pendonor',
                'no_hp' => $validated['no_hp'],
            ]);

            $user->roles()->attach($role->id);

            $donor = Pendonor::query()->create([
                'user_id' => $user->id,
                'nik' => $validated['nik'],
                'alamat' => trim($validated['alamat']),
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'golongan_darah_id' => $bloodType->id,
                'berat_badan' => $validated['berat_badan'],
                'riwayat_penyakit' => $validated['riwayat_penyakit'] ?? null,
                'status_donor' => 'menunggu_verifikasi',
            ]);

            LogAktivitas::query()->create([
                'user_id' => $user->id,
                'aktivitas' => "Mendaftar sebagai pendonor {$user->email}.",
                'waktu' => now(),
            ]);

            return [$user, $donor];
        });

        event(new Registered($user));

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Registrasi pendonor berhasil.',
            'user' => $this->userPayload($user->fresh()),
            'donor' => [
                'id' => $donor->id,
                'status_donor' => $donor->status_donor,
                'golongan' => $bloodType->label(),
            ],
        ], 201);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string', 'current_password'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed', 'different:current_password'],
        ], [
            'current_password.current_password' => 'Kata sandi saat ini tidak sesuai.',
            'password.min' => 'Kata sandi baru minimal harus terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
            'password.different' => 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
        ]);

        $user = $request->user();
        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        $this->revokeOtherDatabaseSessions($user->id, $request->session()->getId());
        $request->session()->regenerate();

        LogAktivitas::query()->create([
            'user_id' => $user->id,
            'aktivitas' => "Mengubah kata sandi akun {$user->email}.",
            'waktu' => now(),
        ]);

        return response()->json([
            'message' => 'Kata sandi berhasil diperbarui. Sesi perangkat lain telah dikeluarkan demi keamanan.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            LogAktivitas::query()->create([
                'user_id' => $user->id,
                'aktivitas' => "Logout dari sistem untuk akun {$user->email}.",
                'waktu' => now(),
            ]);
        }

        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function verifyEmail(EmailVerificationRequest $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            $request->fulfill();

            LogAktivitas::query()->create([
                'user_id' => $user->id,
                'aktivitas' => "Memverifikasi email akun {$user->email}.",
                'waktu' => now(),
            ]);
        }

        $roleSlug = $user->primaryRoleSlug();

        return redirect($roleSlug ? "/roles/{$roleSlug}?verified=1" : '/?verified=1');
    }

    public function sendVerificationNotification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email akun Anda sudah terverifikasi.']);
        }

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Tautan verifikasi email telah dikirim ke alamat email Anda.',
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        Password::sendResetLink($validated);

        return response()->json([
            'message' => 'Jika email terdaftar, tautan reset kata sandi telah dikirim ke email Anda.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email', 'max:150'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ], [
            'password.min' => 'Kata sandi baru minimal harus terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        $status = Password::reset(
            $validated,
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                $this->revokeAllDatabaseSessions($user->id);

                event(new PasswordReset($user));

                LogAktivitas::query()->create([
                    'user_id' => $user->id,
                    'aktivitas' => "Mereset kata sandi akun {$user->email}.",
                    'waktu' => now(),
                ]);
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json([
            'message' => 'Kata sandi berhasil diperbarui. Silakan login dengan kata sandi baru Anda.',
        ]);
    }

    private function revokeAllDatabaseSessions(int $userId): void
    {
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $userId)
                ->delete();
        }
    }

    private function revokeOtherDatabaseSessions(int $userId, string $currentSessionId): void
    {
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $userId)
                ->where('id', '!=', $currentSessionId)
                ->delete();
        }
    }

    private function userPayload(User $user): array
    {
        $user->load(['roles.permissions', 'fasilitasKesehatan', 'pendonor.golonganDarah']);
        $primaryRole = $user->primaryRoleName();
        $primaryRoleSlug = $user->primaryRoleSlug();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'email_verified' => $user->hasVerifiedEmail(),
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
            'no_hp' => $user->no_hp,
            'legacy_role' => $user->role,
            'primary_role' => $primaryRole,
            'primary_role_slug' => $primaryRoleSlug,
            'role_url' => $primaryRoleSlug ? "/roles/{$primaryRoleSlug}" : null,
            'roles' => $user->roles->map(fn ($role) => [
                'name' => $role->name,
                'label' => $role->label,
                'permissions' => $role->permissions->pluck('name')->values(),
            ])->values(),
            'fasilitas_kesehatan' => $user->fasilitasKesehatan->map(fn ($facility) => [
                'id' => $facility->id,
                'nama_faskes' => $facility->nama_faskes,
                'jenis_faskes' => $facility->jenis_faskes,
                'jabatan' => $facility->pivot->jabatan,
            ])->values(),
            'pendonor' => $user->pendonor ? [
                'id' => $user->pendonor->id,
                'nik' => $user->pendonor->nik,
                'alamat' => $user->pendonor->alamat,
                'tanggal_lahir' => $user->pendonor->tanggal_lahir?->toDateString(),
                'jenis_kelamin' => $user->pendonor->jenis_kelamin,
                'golongan_darah_id' => $user->pendonor->golongan_darah_id,
                'golongan' => $user->pendonor->golonganDarah?->label(),
                'berat_badan' => (float) $user->pendonor->berat_badan,
                'riwayat_penyakit' => $user->pendonor->riwayat_penyakit,
                'status_donor' => $user->pendonor->status_donor,
                'tanggal_donor_terakhir' => $user->pendonor->tanggal_donor_terakhir?->toDateString(),
            ] : null,
        ];
    }
}
