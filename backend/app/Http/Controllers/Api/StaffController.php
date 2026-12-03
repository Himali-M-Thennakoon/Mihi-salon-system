<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use Illuminate\Http\Request;

class StaffController extends Controller
{
    // 1. Staff කෙනෙක්ට assign වුණු appointments බලන්න (FR-5.1)
    public function mySchedule(Request $request)
    {
        $date = $request->query('date', now()->toDateString());

        $appointments = Appointment::with(['client:id,name,phone', 'services'])
            ->where('staff_id', $request->user()->id)
            ->where('appointment_date', $date)
            ->whereIn('status', ['confirmed', 'completed'])
            ->orderBy('start_time')
            ->get();

        return response()->json($appointments);
    }

    // 2. Service එක ඉවර වුණාම "Completed" විදියට mark කරන්න (FR-5.2)
    public function markCompleted(Request $request, $id)
    {
        $appointment = Appointment::where('id', $id)
            ->where('staff_id', $request->user()->id) // තමන්ට assign වුණු එකක්ද බලනවා
            ->firstOrFail();

        if ($appointment->status !== 'confirmed') {
            return response()->json(['message' => 'Only confirmed appointments can be marked as completed.'], 400);
        }

        $appointment->update(['status' => 'completed']);

        return response()->json([
            'message' => 'Service marked as completed! Sent to Cashier billing queue.',
            'appointment' => $appointment,
        ]);
    }
}