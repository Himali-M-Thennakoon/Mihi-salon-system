<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    // 1. Client: Bridal Advance Bank Slip Upload කරන්න (FR-4.2 & NFR-1.4 UUID Security)
    public function uploadAdvanceSlip(Request $request, $appointmentId)
    {
        $request->validate([
            'amount' => 'required|numeric|min:1',
            'slip' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120', // Max 5MB
        ]);

        $appointment = Appointment::where('id', $appointmentId)
            ->where('client_id', $request->user()->id)
            ->firstOrFail();

        // NFR-1.4: File එක UUID නමකින් rename කරලා private storage එකේ save කරනවා
        $file = $request->file('slip');
        $uuidName = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('payment_slips', $uuidName, 'local');

        $payment = Payment::create([
            'appointment_id' => $appointment->id,
            'amount' => $request->amount,
            'payment_type' => 'advance',
            'method' => 'bank_transfer',
            'slip_path' => $path,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Advance payment slip uploaded. Waiting for Cashier/Admin verification.',
            'payment' => $payment,
        ], 201);
    }

    // 2. Cashier / Admin: Pending Bridal Slips List එක බලන්න
    public function pendingSlips()
    {
        $payments = Payment::with(['appointment.client', 'appointment.services'])
            ->where('payment_type', 'advance')
            ->where('status', 'pending')
            ->latest()
            ->get();

        return response()->json($payments);
    }

    // 3. Cashier / Admin: Bridal Slip Verify හෝ Reject කරන්න (FR-4.3)
    public function verifySlip(Request $request, $paymentId)
    {
        $request->validate([
            'status' => 'required|in:verified,rejected',
            'rejection_reason' => 'required_if:status,rejected|nullable|string',
        ]);

        $payment = Payment::with('appointment')->findOrFail($paymentId);

        $payment->update([
            'status' => $request->status,
            'verified_by' => $request->user()->id,
            'rejection_reason' => $request->status === 'rejected' ? $request->rejection_reason : null,
        ]);

        // Verify කළොත් Bridal Appointment එක 'confirmed' වෙනවා
        if ($request->status === 'verified') {
            $payment->appointment->update(['status' => 'confirmed']);
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'ADVANCE_SLIP_' . strtoupper($request->status),
            'target_table' => 'payments',
            'target_id' => $payment->id,
            'details' => ['appointment_id' => $payment->appointment_id, 'amount' => $payment->amount],
        ]);

        return response()->json([
            'message' => 'Payment slip marked as ' . $request->status . '.',
            'payment' => $payment,
        ]);
    }
}