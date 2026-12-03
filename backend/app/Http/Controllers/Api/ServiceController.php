<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Service;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    // 1. Public: Active Services ඔක්කොම ගන්න (Category filter එක්ක)
    public function index(Request $request)
    {
        $query = Service::where('is_active', true);

        if ($request->has('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        return response()->json($query->orderBy('category')->get());
    }

    // 2. Admin: අලුත් Service එකක් හදන්න
    public function store(Request $request)
    {
        $validated = $request->validate([
            'category' => 'required|string|max:100',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'duration_minutes' => 'required|integer|min:5',
            'is_bridal' => 'boolean',
        ]);

        $service = Service::create($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'SERVICE_CREATED',
            'target_table' => 'services',
            'target_id' => $service->id,
            'details' => $validated,
        ]);

        return response()->json([
            'message' => 'Service created successfully.',
            'service' => $service,
        ], 201);
    }

    // 3. Admin: Service එකක් Update කරන්න
    public function update(Request $request, $id)
    {
        $service = Service::findOrFail($id);

        $validated = $request->validate([
            'category' => 'sometimes|string|max:100',
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'price' => 'sometimes|numeric|min:0',
            'duration_minutes' => 'sometimes|integer|min:5',
            'is_bridal' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $oldPrice = $service->price;
        $service->update($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'SERVICE_UPDATED',
            'target_table' => 'services',
            'target_id' => $service->id,
            'details' => ['old_price' => $oldPrice, 'new_data' => $validated],
        ]);

        return response()->json([
            'message' => 'Service updated successfully.',
            'service' => $service,
        ]);
    }

    // 4. Admin: Service එකක් Archive (Deactivate) කරන්න
    public function destroy(Request $request, $id)
    {
        $service = Service::findOrFail($id);
        $service->update(['is_active' => false]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'SERVICE_ARCHIVED',
            'target_table' => 'services',
            'target_id' => $service->id,
        ]);

        return response()->json(['message' => 'Service archived successfully.']);
    }
}