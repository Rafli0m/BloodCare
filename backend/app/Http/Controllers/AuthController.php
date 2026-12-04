<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\GolonganDarah;
use App\Models\Pendonor;
use App\Models\Role;
use App\Models\LogAktivitas;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        if (! $request->user()) {
            return response()->json(['authenticated' => false], 401);
        }

        return response()->json([
            'authenticated' => true,
            'user' => $this->userPayload($request->user()),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'Email atau password tidak sesuai.',
            ]);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Login berhasil.',
            'user' => $this->userPayload($request->user()),
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'no_hp' => ['required', 'string', 'max:30'],
            'nik' => ['required', 'string', 'max:32', 'unique:pendonor,nik'],
            'alamat' => ['required', 'string'],
            'tanggal_lahir' => ['required', 'date'],
            'jenis_kelamin' => ['required', 'in:L,P'],
            'golongan_darah_id' => ['required', 'exists:golongan_darah,id'],
            'berat_badan' => ['required', 'numeric', 'min:30'],
            'riwayat_penyakit' => ['nullable', 'string'],
        ]);

        $role = Role::query()->where('name', 'pendonor')->firstOrFail();
        $bloodType = GolonganDarah::query()->findOrFail($validated['golongan_darah_id']);

        $user = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'pendonor',
            'no_hp' => $validated['no_hp'],
        ]);

        $user->roles()->attach($role->id);

        $donor = Pendonor::query()->create([
            'user_id' => $user->id,
            'nik' => $validated['nik'],
            'alamat' => $validated['alamat'],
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

    public function logout(Request $request): JsonResponse
    {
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
            'message' => 'Tautan verifikasi email telah dikirim (mode log/dummy mailer).',
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        Password::sendResetLink($validated);

        return response()->json([
            'message' => 'Jika email terdaftar, tautan reset password telah dikirim ke log/email dummy.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $status = Password::reset(
            $validated,
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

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
            'message' => 'Kata sandi berhasil diperbarui. Silakan login dengan password baru Anda.',
        ]);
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
