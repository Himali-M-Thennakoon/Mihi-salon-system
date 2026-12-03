<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Holiday;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    // 1. Staff සහ Cashier accounts list එක බලන්න
    public function staffAndCashiers()
    {
        $users = User::whereIn('role', ['staff', 'cashier'])->latest()->get();
        return response()->json($users);
    }

    // 2. අලුත් Staff හෝ Cashier account එකක් හදන්න (FR-1.3)
    public function createUser(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:20|unique:users,phone',
            'password' => 'required|string|min:6',
            'role' => 'required|in:staff,cashier',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'USER_CREATED',
            'target_table' => 'users',
            'target_id' => $user->id,
            'details' => ['role' => $user->role, 'email' => $user->email],
        ]);

        return response()->json(['message' => 'Account created successfully.', 'user' => $user], 201);
    }

    // 3. Staff/Cashier account එකක් Activate හෝ Deactivate කරන්න
    public function toggleUserStatus(Request $request, $id)
    {
        $user = User::whereIn('role', ['staff', 'cashier'])->findOrFail($id);
        $user->update([
            'status' => $user->status === 'active' ? 'inactive' : 'active',
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'USER_STATUS_' . strtoupper($user->status),
            'target_table' => 'users',
            'target_id' => $user->id,
        ]);

        return response()->json(['message' => 'User status updated to ' . $user->status, 'user' => $user]);
    }

    // 4. Salon Holidays දාන්න සහ බලන්න
    public function getHolidays()
    {
        return response()->json(Holiday::orderBy('date')->get());
    }

    public function addHoliday(Request $request)
    {
        $validated = $request->validate([
            'date' => 'required|date|unique:holidays,date',
            'reason' => 'required|string|max:255',
        ]);

        $holiday = Holiday::create($validated);
        return response()->json(['message' => 'Holiday added.', 'holiday' => $holiday], 201);
    }

    // 5. Revenue & Analytics Reports (FR-7.1)
    public function analytics()
    {
        $todayRevenue = Payment::where('status', 'verified')
            ->whereDate('created_at', today())
            ->sum('amount');

        $monthlyRevenue = Payment::where('status', 'verified')
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('amount');

        $totalAppointments = Appointment::count();
        $completedAppointments = Appointment::where('status', 'completed')->count();

        $topServices = DB::table('appointment_services')
            ->join('services', 'appointment_services.service_id', '=', 'services.id')
            ->select('services.name', DB::raw('COUNT(*) as bookings_count'), DB::raw('SUM(appointment_services.price_at_booking) as total_earned'))
            ->groupBy('services.id', 'services.name')
            ->orderByDesc('bookings_count')
            ->limit(5)
            ->get();

        return response()->json([
            'today_revenue' => $todayRevenue,
            'monthly_revenue' => $monthlyRevenue,
            'total_appointments' => $totalAppointments,
            'completed_appointments' => $completedAppointments,
            'top_services' => $topServices,
        ]);
    }

    // 6. Security Audit Logs බලන්න (FR-7.2)
    public function auditLogs()
    {
        $logs = AuditLog::with('user:id,name,role')->latest('created_at')->limit(50)->get();
        return response()->json($logs);
    }
}