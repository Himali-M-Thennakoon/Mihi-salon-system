<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Holiday;
use App\Models\Service;
use App\Models\User;
use App\Models\WorkingHour;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AppointmentController extends Controller
{
    // 1. Available Time Slots Calculate කරන්න (FR-3.2)
    public function availableSlots(Request $request)
    {
        $request->validate([
            'date' => 'required|date|after_or_equal:today',
            'duration_minutes' => 'required|integer|min:5',
            'staff_id' => 'nullable|exists:users,id',
        ]);

        $date = Carbon::parse($request->date);

        // Holiday එකක්ද බලනවා
        if (Holiday::where('date', $date->toDateString())->exists()) {
            return response()->json(['slots' => [], 'message' => 'Salon is closed on this holiday.']);
        }

        // ඒ දවසේ Working Hours බලනවා
        $workingHour = WorkingHour::where('day_of_week', $date->dayOfWeek)->first();
        if (!$workingHour || $workingHour->is_closed) {
            return response()->json(['slots' => [], 'message' => 'Salon is closed on this day.']);
        }

        $openTime = Carbon::parse($date->toDateString() . ' ' . $workingHour->open_time);
        $closeTime = Carbon::parse($date->toDateString() . ' ' . $workingHour->close_time);
        $duration = (int) $request->duration_minutes;

        // දැනට තියෙන bookings ගන්නවා
        $bookedQuery = Appointment::where('appointment_date', $date->toDateString())
            ->whereNotIn('status', ['cancelled']);

        if ($request->staff_id) {
            $bookedQuery->where('staff_id', $request->staff_id);
        }
        $existingBookings = $bookedQuery->get();

        $slots = [];
        $current = $openTime->copy();

        while ($current->copy()->addMinutes($duration)->lte($closeTime)) {
            $slotStart = $current->format('H:i:s');
            $slotEnd = $current->copy()->addMinutes($duration)->format('H:i:s');

            // අද දවස නම් පහුවුණු වෙලාවල් අයින් කරනවා
            if ($date->isToday() && $current->lte(now())) {
                $current->addMinutes(30);
                continue;
            }

            // Staff කෙනෙක් තෝරලා නම් එයාගේ overlap බලනවා
            $isConflict = false;
            if ($request->staff_id) {
                foreach ($existingBookings as $booking) {
                    if ($slotStart < $booking->end_time && $slotEnd > $booking->start_time) {
                        $isConflict = true;
                        break;
                    }
                }
            }

            if (!$isConflict) {
                $slots[] = [
                    'start_time' => $current->format('H:i'),
                    'end_time' => $current->copy()->addMinutes($duration)->format('H:i'),
                ];
            }

            $current->addMinutes(30); // විනාඩි 30න් 30ට slots පෙන්නනවා
        }

        return response()->json(['slots' => $slots]);
    }

    // 2. Client Booking Create කරන්න (FR-3.1, FR-3.3 Concurrency Lock)
    public function store(Request $request)
    {
        $request->validate([
            'service_ids' => 'required|array|min:1',
            'service_ids.*' => 'exists:services,id',
            'appointment_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required|date_format:H:i',
            'staff_id' => 'nullable|exists:users,id',
            'notes' => 'nullable|string',
        ]);

        $services = Service::whereIn('id', $request->service_ids)->where('is_active', true)->get();
        $totalDuration = $services->sum('duration_minutes');
        $isBridal = $services->contains('is_bridal', true);

        $startTime = Carbon::parse($request->start_time)->format('H:i:s');
        $endTime = Carbon::parse($request->start_time)->addMinutes($totalDuration)->format('H:i:s');

        // Database Transaction + lockForUpdate() මගින් Double-Booking නවත්වනවා
        return DB::transaction(function () use ($request, $services, $startTime, $endTime, $isBridal) {
            $staffId = $request->staff_id;

            // Staff කෙනෙක් තෝරලා නැත්නම් available staff කෙනෙක් auto assign කරනවා
            if (!$staffId) {
                $staffMembers = User::where('role', 'staff')->where('status', 'active')->get();
                foreach ($staffMembers as $staff) {
                    $conflict = Appointment::where('appointment_date', $request->appointment_date)
                        ->where('staff_id', $staff->id)
                        ->whereNotIn('status', ['cancelled'])
                        ->where('start_time', '<', $endTime)
                        ->where('end_time', '>', $startTime)
                        ->lockForUpdate()
                        ->exists();

                    if (!$conflict) {
                        $staffId = $staff->id;
                        break;
                    }
                }
            } else {
                // තෝරපු staff කෙනාට ඒ වෙලාවේ වෙන booking එකක් තියෙනවද lock කරලා බලනවා
                $conflict = Appointment::where('appointment_date', $request->appointment_date)
                    ->where('staff_id', $staffId)
                    ->whereNotIn('status', ['cancelled'])
                    ->where('start_time', '<', $endTime)
                    ->where('end_time', '>', $startTime)
                    ->lockForUpdate()
                    ->exists();

                if ($conflict) {
                    return response()->json(['message' => 'Selected time slot is already booked. Please choose another.'], 409);
                }
            }

            if (!$staffId) {
                return response()->json(['message' => 'No staff members are available for this time slot.'], 409);
            }

            // Bridal නම් Advance ගෙවනකම් status එක 'pending_advance', නැත්නම් 'confirmed'
            $appointment = Appointment::create([
                'client_id' => $request->user()->id,
                'staff_id' => $staffId,
                'appointment_date' => $request->appointment_date,
                'start_time' => $startTime,
                'end_time' => $endTime,
                'status' => $isBridal ? 'pending_advance' : 'confirmed',
                'is_bridal' => $isBridal,
                'notes' => $request->notes,
            ]);

            foreach ($services as $service) {
                $appointment->services()->attach($service->id, [
                    'price_at_booking' => $service->price,
                ]);
            }

            return response()->json([
                'message' => $isBridal
                    ? 'Bridal booking created! Please upload your advance payment slip to confirm.'
                    : 'Appointment booked and confirmed successfully!',
                'appointment' => $appointment->load('services', 'staff'),
            ], 201);
        });
    }

    // 3. Client ගේ තමන්ගේ Bookings ටික බලන්න
    public function myAppointments(Request $request)
    {
        $appointments = Appointment::with(['services', 'staff', 'payments'])
            ->where('client_id', $request->user()->id)
            ->orderByDesc('appointment_date')
            ->get();

        return response()->json($appointments);
    }

    // 4. Client Booking Cancel කරන්න (පැය 24කට කලින් - FR-3.4)
    public function cancel(Request $request, $id)
    {
        $appointment = Appointment::where('id', $id)
            ->where('client_id', $request->user()->id) // IDOR protection
            ->firstOrFail();

        $appointmentDateTime = Carbon::parse($appointment->appointment_date . ' ' . $appointment->start_time);

        if (now()->diffInHours($appointmentDateTime, false) < 24) {
            return response()->json(['message' => 'Bookings can only be cancelled at least 24 hours in advance.'], 400);
        }

        $appointment->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Appointment cancelled successfully.']);
    }

    // 5. Public: Active Staff List එක ගන්න (Booking form එකට)
    public function staffList()
    {
        $staff = User::where('role', 'staff')->where('status', 'active')->select('id', 'name')->get();
        return response()->json($staff);
    }
}