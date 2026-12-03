<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CashierController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\StaffController;
use Illuminate\Support\Facades\Route;

// Public Auth Routes
Route::middleware('throttle:10,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/verify-otp', [AuthController::class, 'verifyOtp']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Public Salon Browsing Routes
Route::get('/services', [ServiceController::class, 'index']);
Route::get('/staff-list', [AppointmentController::class, 'staffList']);
Route::get('/available-slots', [AppointmentController::class, 'availableSlots']);

// Protected Routes (Login වුණු අයට විතරයි)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Client Routes
    Route::middleware('role:client')->group(function () {
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::get('/my-appointments', [AppointmentController::class, 'myAppointments']);
        Route::post('/appointments/{id}/cancel', [AppointmentController::class, 'cancel']);
        Route::post('/appointments/{id}/upload-slip', [PaymentController::class, 'uploadAdvanceSlip']);
    });

    // Staff Routes
    Route::middleware('role:staff')->group(function () {
        Route::get('/staff/schedule', [StaffController::class, 'mySchedule']);
        Route::post('/staff/appointments/{id}/complete', [StaffController::class, 'markCompleted']);
    });

    // Cashier & Admin Routes (Bridal Slip Verification + POS Billing)
    Route::middleware('role:cashier,admin')->group(function () {
        Route::get('/payments/pending-slips', [PaymentController::class, 'pendingSlips']);
        Route::post('/payments/{id}/verify', [PaymentController::class, 'verifySlip']);
        Route::post('/cashier/walk-in', [CashierController::class, 'createWalkIn']);
        Route::get('/cashier/billing-queue', [CashierController::class, 'billingQueue']);
        Route::post('/cashier/appointments/{id}/bill', [CashierController::class, 'generateBill']);
    });

    // Admin Only Routes
    Route::middleware('role:admin')->group(function () {
        Route::post('/services', [ServiceController::class, 'store']);
        Route::put('/services/{id}', [ServiceController::class, 'update']);
        Route::delete('/services/{id}', [ServiceController::class, 'destroy']);

        Route::get('/admin/users', [AdminController::class, 'staffAndCashiers']);
        Route::post('/admin/users', [AdminController::class, 'createUser']);
        Route::post('/admin/users/{id}/toggle-status', [AdminController::class, 'toggleUserStatus']);

        Route::get('/admin/holidays', [AdminController::class, 'getHolidays']);
        Route::post('/admin/holidays', [AdminController::class, 'addHoliday']);

        Route::get('/admin/analytics', [AdminController::class, 'analytics']);
        Route::get('/admin/audit-logs', [AdminController::class, 'auditLogs']);
    });
});