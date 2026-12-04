<?php

use App\Http\Controllers\Api\BloodCareController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::get('/dashboard', [BloodCareController::class, 'dashboard']);
Route::get('/references', [BloodCareController::class, 'references']);
Route::get('/access-matrix', [BloodCareController::class, 'accessMatrix']);
Route::get('/stok-darah/search', [BloodCareController::class, 'searchStocks']);
Route::get('/pendonor/search', [BloodCareController::class, 'searchDonors']);
Route::get('/fasilitas-kesehatan/publik', [BloodCareController::class, 'publicFacilities']);
Route::get('/kebutuhan-darah', [BloodCareController::class, 'publicEmergencyNeeds']);
Route::get('/info-donor', [BloodCareController::class, 'publicDonorInfo']);

Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/role-dashboard', [BloodCareController::class, 'roleDashboard']);
    Route::patch('/account/password', [AuthController::class, 'changePassword'])
        ->middleware('throttle:password-change');

    Route::post('/permintaan-darah/darurat', [BloodCareController::class, 'storeEmergencyRequest'])
        ->middleware('permission:create_blood_requests');

    Route::patch('/permintaan-darah/{permintaanDarah}', [BloodCareController::class, 'updateBloodRequest'])
        ->middleware('permission:create_blood_requests');

    Route::patch('/permintaan-darah/{permintaanDarah}/cancel', [BloodCareController::class, 'cancelBloodRequest'])
        ->middleware('permission:create_blood_requests');

    Route::post('/users', [BloodCareController::class, 'storeUser'])
        ->middleware('permission:manage_users');

    Route::patch('/users/{user}', [BloodCareController::class, 'updateUser'])
        ->middleware('permission:manage_users');

    Route::delete('/users/{user}', [BloodCareController::class, 'destroyUser'])
        ->middleware('permission:manage_users');

    Route::post('/fasilitas-kesehatan', [BloodCareController::class, 'storeFacility'])
        ->middleware('permission:manage_facilities');

    Route::patch('/fasilitas-kesehatan/{fasilitasKesehatan}', [BloodCareController::class, 'updateFacility'])
        ->middleware('permission:manage_facilities');

    Route::delete('/fasilitas-kesehatan/{fasilitasKesehatan}', [BloodCareController::class, 'destroyFacility'])
        ->middleware('permission:manage_facilities');

    Route::post('/golongan-darah', [BloodCareController::class, 'storeBloodType'])
        ->middleware('permission:manage_roles');

    Route::patch('/golongan-darah/{golonganDarah}', [BloodCareController::class, 'updateBloodType'])
        ->middleware('permission:manage_roles');

    Route::delete('/golongan-darah/{golonganDarah}', [BloodCareController::class, 'destroyBloodType'])
        ->middleware('permission:manage_roles');

    Route::post('/stok-darah', [BloodCareController::class, 'upsertStock'])
        ->middleware('permission:manage_blood_stock');

    Route::patch('/stok-darah/{stokDarah}', [BloodCareController::class, 'updateStock'])
        ->middleware('permission:manage_blood_stock');

    Route::delete('/stok-darah/{stokDarah}', [BloodCareController::class, 'destroyStock'])
        ->middleware('permission:manage_blood_stock');

    Route::post('/kantong-darah', [BloodCareController::class, 'storeBloodBag'])
        ->middleware('permission:manage_blood_bags');

    Route::patch('/kantong-darah/{kantongDarah}', [BloodCareController::class, 'updateBloodBag'])
        ->middleware('permission:manage_blood_bags');

    Route::delete('/kantong-darah/{kantongDarah}', [BloodCareController::class, 'destroyBloodBag'])
        ->middleware('permission:manage_blood_bags');

    Route::post('/pendonor', [BloodCareController::class, 'storeDonor'])
        ->middleware('permission:manage_donors');

    Route::post('/donor-darah', [BloodCareController::class, 'storeDonationRecord'])
        ->middleware('permission:manage_donors');

    Route::patch('/pendonor/{pendonor}', [BloodCareController::class, 'updateDonor'])
        ->middleware('permission:manage_donors');

    Route::patch('/pendonor/me/profile', [BloodCareController::class, 'updateOwnDonorProfile'])
        ->middleware('permission:view_own_donor_history');

    Route::patch('/pendonor/me/status', [BloodCareController::class, 'updateDonorStatus'])
        ->middleware('permission:view_own_donor_history');

    Route::patch('/notifikasi/read-all', [BloodCareController::class, 'markAllNotificationsRead']);
    Route::patch('/notifikasi/{notifikasi}/read', [BloodCareController::class, 'markNotificationRead']);

    Route::patch('/permintaan-darah/{permintaanDarah}/status', [BloodCareController::class, 'updateRequestStatus'])
        ->middleware('permission:process_blood_requests');

    Route::post('/notifikasi/matching-donors', [BloodCareController::class, 'notifyMatchingDonors'])
        ->middleware(['permission:send_notifications', 'throttle:notify-donors']);
});
