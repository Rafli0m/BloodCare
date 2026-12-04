<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (! request()->boolean('portal') && auth()->check() && auth()->user()->primaryRoleSlug()) {
        return redirect('/roles/'.auth()->user()->primaryRoleSlug());
    }

    return view('app');
});

Route::get('/login', function () {
    return view('app');
})->name('login');

Route::get('/register', function () {
    if (auth()->check() && auth()->user()->primaryRoleSlug()) {
        return redirect('/roles/'.auth()->user()->primaryRoleSlug());
    }

    return view('app');
});

Route::get('/reset-password/{token}', function () {
    return view('app');
})->name('password.reset');

Route::get('/session', [AuthController::class, 'session']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-reset');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth');

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['auth', 'signed', 'throttle:verification'])
    ->name('verification.verify');

Route::post('/email/verification-notification', [AuthController::class, 'sendVerificationNotification'])
    ->middleware(['auth', 'throttle:verification'])
    ->name('verification.send');

Route::get('/roles/{role}', function () {
    return view('app');
})
    ->middleware(['auth', 'role.page'])
    ->where('role', 'super-admin|admin-pmi|admin-faskes|pendonor');
