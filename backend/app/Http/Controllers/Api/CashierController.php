<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Payment;
use App\Models\Service;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class CashierController extends Controller
{
    // 1. Walk-in Customer කෙනෙක්ට ඉක්මන් booking එකක් දාන්න (FR-6.1)
    public function createWalkIn(Request $request)
    {
        $request->validate([
            'client_name' => 'required|string|max:255',
            'client_phone' => 'required|string|max:20',
            'service_ids' => 'required|array|min:1',
            'service_ids.*' => 'exists:services,id',
            'staff_id' => 'required|exists:users,id',
        ]);

        // Phone number එකෙන් customer ඉන්නවද බලනවා, නැත්නම් අලුත් guest client කෙනෙක් හදනවා
        $client = User::firstOrCreate(
            ['phone' => $request->client_phone],
            [
                'name' => $request->client_name,
                'email' => 'walkin_' . Str::random(6) . '@mihisalon.local',
                'password' => Hash::make(Str::random(12)),
                'role' => 'client',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $services = Service::whereIn('id', $request->service_ids)->get();
        $totalDuration = $services->sum('duration_minutes');
        $startTime = now()->format('H:i:s');
        $endTime = now()->addMinutes($totalDuration)->format('H:i:s');

        $appointment = Appointment::create([
            'client_id' => $client->id,
            'staff_id' => $request->staff_id,
            'appointment_date' => now()->toDateString(),
            'start_time' => $startTime,
            'end_time' => $endTime,
            'status' => 'confirmed',
            'is_bridal' => $services->contains('is_bridal', true),
            'is_walk_in' => true,
        ]);

        foreach ($services as $service) {
            $appointment->services()->attach($service->id, [
                'price_at_booking' => $service->price,
            ]);
        }

        return response()->json([
            'message' => 'Walk-in appointment created!',
            'appointment' => $appointment->load('client', 'staff', 'services'),
        ], 201);
    }

    // 2. Bill කරන්න බලාගෙන ඉන්න (Completed) Appointments ටික ගන්න
    public function billingQueue()
    {
        $appointments = Appointment::with(['client:id,name,phone', 'staff:id,name', 'services', 'payments'])
            ->where('status', 'completed')
            ->whereDoesntHave('payments', function ($q) {
                $q->where('payment_type', 'final')->where('status', 'verified');
            })
            ->latest()
            ->get();

        return response()->json($appointments);
    }

    // 3. Invoice එක හදලා Final Payment එක record කරන්න (FR-6.2 & FR-6.3)
    public function generateBill(Request $request, $appointmentId)
    {
        $request->validate([
            'method' => 'required|in:cash,card,bank_transfer',
        ]);

        $appointment = Appointment::with(['services', 'payments', 'client'])->findOrFail($appointmentId);

        // මුළු Services ගාණ එකතු කරනවා
        $totalAmount = $appointment->services->sum('pivot.price_at_booking');

        // Verify වුණු Bridal Advance එකක් තියෙනවා නම් ඒක ගන්නවා
        $verifiedAdvance = $appointment->payments
            ->where('payment_type', 'advance')
            ->where('status', 'verified')
            ->sum('amount');

        // ගෙවන්න තියෙන ඉතිරි ගාණ (Balance)
        $balanceDue = max(0, $totalAmount - $verifiedAdvance);

        $payment = Payment::create([
            'appointment_id' => $appointment->id,
            'amount' => $balanceDue,
            'payment_type' => 'final',
            'method' => $request->method,
            'verified_by' => $request->user()->id,
            'status' => 'verified',
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'POS_BILL_GENERATED',
            'target_table' => 'payments',
            'target_id' => $payment->id,
            'details' => [
                'appointment_id' => $appointment->id,
                'total_amount' => $totalAmount,
                'advance_deducted' => $verifiedAdvance,
                'final_paid' => $balanceDue,
                'method' => $request->method,
            ],
        ]);

        // Receipt Data එක Frontend එකට යවනවා
        return response()->json([
            'message' => 'Payment recorded and receipt generated!',
            'receipt' => [
                'receipt_no' => 'MIHI-' . str_pad($payment->id, 5, '0', STR_PAD_LEFT),
                'date' => Carbon::now()->format('Y-m-d H:i'),
                'client_name' => $appointment->client->name,
                'services' => $appointment->services,
                'subtotal' => $totalAmount,
                'advance_paid' => $verifiedAdvance,
                'balance_paid' => $balanceDue,
                'payment_method' => strtoupper($request->method),
                'cashier' => $request->user()->name,
            ],
        ], 201);
    }
}