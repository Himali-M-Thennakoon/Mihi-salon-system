"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiRequest } from "@/lib/api";

export default function ClientDashboard() {
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);

  // Booking Form States
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [date, setDate] = useState("");
  const [staffId, setStaffId] = useState("");
  const [slots, setSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Bridal Slip Upload States
  const [slipAmount, setSlipAmount] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.push("/login");
      return;
    }
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [srv, stf, apt] = await Promise.all([
        apiRequest("/services"),
        apiRequest("/staff-list"),
        apiRequest("/my-appointments"),
      ]);
      setServices(srv);
      setStaffList(stf);
      setAppointments(apt);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Service Checkbox Toggle
  const toggleService = (id: number) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setSlots([]);
    setSelectedSlot("");
  };

  const totalDuration = services
    .filter((s) => selectedServices.includes(s.id))
    .reduce((sum, s) => sum + s.duration_minutes, 0);

  const totalPrice = services
    .filter((s) => selectedServices.includes(s.id))
    .reduce((sum, s) => sum + Number(s.price), 0);

  // Available Time Slots Check කරන්න
  const checkSlots = async () => {
    if (!date || selectedServices.length === 0) {
      setError("Please select at least one service and a date first.");
      return;
    }
    setError("");
    setLoadingSlots(true);
    try {
      const query = `/available-slots?date=${date}&duration_minutes=${totalDuration}${
        staffId ? `&staff_id=${staffId}` : ""
      }`;
      const res = await apiRequest(query);
      setSlots(res.slots || []);
      if (res.message) setError(res.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Booking Submit කරන්න
  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      setError("Please select a time slot.");
      return;
    }
    setError("");
    setMessage("");
    try {
      const res = await apiRequest("/appointments", "POST", {
        service_ids: selectedServices,
        appointment_date: date,
        start_time: selectedSlot,
        staff_id: staffId ? Number(staffId) : null,
        notes,
      });
      setMessage(res.message);
      setSelectedServices([]);
      setSlots([]);
      setSelectedSlot("");
      loadInitialData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Bridal Slip Upload කරන්න
  const handleUploadSlip = async (appointmentId: number) => {
    if (!slipFile || !slipAmount) {
      setError("Please enter the advance amount and select a receipt image/PDF.");
      return;
    }
    setError("");
    const formData = new FormData();
    formData.append("amount", slipAmount);
    formData.append("slip", slipFile);

    try {
      const res = await apiRequest(`/appointments/${appointmentId}/upload-slip`, "POST", formData, true);
      setMessage(res.message);
      setUploadingId(null);
      setSlipFile(null);
      setSlipAmount("");
      loadInitialData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Booking Cancel කරන්න
  const handleCancel = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;
    try {
      const res = await apiRequest(`/appointments/${id}/cancel`, "POST");
      setMessage(res.message);
      loadInitialData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50/30 pb-16">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 mt-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Client Dashboard</h1>

        {message && <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 border border-green-200">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 border border-red-200">{error}</div>}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Side: Book New Appointment */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-xl font-bold text-pink-700 mb-4">Book New Appointment</h2>

            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  1. Select Services
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto border p-3 rounded-lg">
                  {services.map((s) => (
                    <label key={s.id} className="flex items-center justify-between p-2 hover:bg-pink-50 rounded cursor-pointer">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedServices.includes(s.id)}
                          onChange={() => toggleService(s.id)}
                        />
                        <span className="text-sm font-medium text-gray-800">{s.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-pink-700">
                        Rs. {Number(s.price).toLocaleString()} ({s.duration_minutes}m)
                      </span>
                    </label>
                  ))}
                </div>
                {selectedServices.length > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    Total: <strong>Rs. {totalPrice.toLocaleString()}</strong> | Duration: <strong>{totalDuration} mins</strong>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700">2. Preferred Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full mt-1 p-2 border rounded-lg text-gray-800"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setSlots([]);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700">3. Stylist (Optional)</label>
                  <select
                    className="w-full mt-1 p-2 border rounded-lg text-gray-800"
                    value={staffId}
                    onChange={(e) => {
                      setStaffId(e.target.value);
                      setSlots([]);
                    }}
                  >
                    <option value="">Any Available Stylist</option>
                    {staffList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={checkSlots}
                className="w-full bg-gray-800 text-white py-2 rounded-lg text-sm font-medium hover:bg-gray-900"
              >
                {loadingSlots ? "Checking Slots..." : "Check Available Time Slots"}
              </button>

              {slots.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">4. Pick a Time Slot</label>
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot) => (
                      <button
                        type="button"
                        key={slot.start_time}
                        onClick={() => setSelectedSlot(slot.start_time)}
                        className={`py-2 px-3 rounded-lg text-sm font-medium border ${
                          selectedSlot === slot.start_time
                            ? "bg-pink-700 text-white border-pink-700"
                            : "bg-pink-50 text-pink-800 border-pink-200 hover:bg-pink-100"
                        }`}
                      >
                        {slot.start_time}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700">Special Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="Any allergies or bridal preferences..."
                  className="w-full mt-1 p-2 border rounded-lg text-gray-800"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-pink-700 text-white py-2.5 rounded-lg font-semibold hover:bg-pink-800"
              >
                Confirm Booking
              </button>
            </form>
          </div>

          {/* Right Side: My Appointments & Bridal Slip Upload */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-xl font-bold text-gray-800 mb-4">My Bookings</h2>

            {appointments.length === 0 ? (
              <p className="text-gray-500 text-sm">You have no bookings yet.</p>
            ) : (
              <div className="space-y-4">
                {appointments.map((apt) => (
                  <div key={apt.id} className="border border-gray-200 rounded-xl p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-gray-800">
                          {apt.appointment_date} at {apt.start_time.slice(0, 5)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Stylist: {apt.staff?.name || "Assigned"}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${
                          apt.status === "confirmed"
                            ? "bg-green-100 text-green-700"
                            : apt.status === "pending_advance"
                            ? "bg-amber-100 text-amber-800"
                            : apt.status === "completed"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {apt.status.replace("_", " ")}
                      </span>
                    </div>

                    <ul className="mt-2 text-sm text-gray-600 list-disc list-inside">
                      {apt.services?.map((s: any) => (
                        <li key={s.id}>{s.name}</li>
                      ))}
                    </ul>

                    {/* Bridal Advance Upload Box */}
                    {apt.status === "pending_advance" && (
                      <div className="mt-3 bg-amber-50 p-3 rounded-lg border border-amber-200">
                        <p className="text-xs font-semibold text-amber-900 mb-2">
                          Bridal Booking: Upload Bank Transfer Advance Slip
                        </p>
                        {uploadingId === apt.id ? (
                          <div className="space-y-2">
                            <input
                              type="number"
                              placeholder="Advance Amount (Rs.)"
                              className="w-full p-1.5 text-sm border rounded bg-white text-gray-800"
                              value={slipAmount}
                              onChange={(e) => setSlipAmount(e.target.value)}
                            />
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf"
                              className="w-full text-xs text-gray-700"
                              onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                            />
                            <button
                              onClick={() => handleUploadSlip(apt.id)}
                              className="bg-amber-700 text-white px-3 py-1.5 rounded text-xs font-semibold"
                            >
                              Submit Receipt
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setUploadingId(apt.id)}
                            className="bg-amber-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-amber-700"
                          >
                            Upload Bank Slip
                          </button>
                        )}
                      </div>
                    )}

                    {/* Cancel Button */}
                    {["pending", "pending_advance", "confirmed"].includes(apt.status) && (
                      <button
                        onClick={() => handleCancel(apt.id)}
                        className="mt-3 text-xs text-red-600 hover:underline font-medium"
                      >
                        Cancel Booking (24h prior)
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}