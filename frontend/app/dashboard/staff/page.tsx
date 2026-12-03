"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiRequest } from "@/lib/api";

export default function StaffDashboard() {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr || JSON.parse(userStr).role !== "staff") {
      router.push("/login");
      return;
    }
    loadSchedule();
  }, [date]);

  const loadSchedule = async () => {
    try {
      const data = await apiRequest(`/staff/schedule?date=${date}`);
      setSchedule(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleComplete = async (id: number) => {
    setError("");
    setMessage("");
    try {
      const res = await apiRequest(`/staff/appointments/${id}/complete`, "POST");
      setMessage(res.message);
      loadSchedule();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50/30 pb-16">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 mt-8">
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          <h1 className="text-3xl font-bold text-gray-800">Staff Daily Schedule</h1>
          <div>
            <label className="text-sm font-medium text-gray-600 mr-2">Select Date:</label>
            <input
              type="date"
              className="p-2 border rounded-lg bg-white text-gray-800"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        {message && <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 border border-green-200">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 border border-red-200">{error}</div>}

        {schedule.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-gray-500 border border-pink-100">
            No appointments assigned for {date}.
          </div>
        ) : (
          <div className="space-y-4">
            {schedule.map((apt) => (
              <div key={apt.id} className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="bg-pink-100 text-pink-800 font-bold px-3 py-1 rounded-lg text-sm">
                      {apt.start_time.slice(0, 5)} - {apt.end_time.slice(0, 5)}
                    </span>
                    <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                      apt.status === "completed" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                    }`}>
                      {apt.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mt-2">
                    Client: {apt.client?.name} ({apt.client?.phone})
                  </h3>
                  <ul className="mt-1 text-sm text-gray-600 list-disc list-inside">
                    {apt.services?.map((s: any) => (
                      <li key={s.id}>{s.name} ({s.duration_minutes} mins)</li>
                    ))}
                  </ul>
                  {apt.notes && <p className="text-xs text-amber-700 mt-2">Note: {apt.notes}</p>}
                </div>

                {apt.status === "confirmed" && (
                  <button
                    onClick={() => handleComplete(apt.id)}
                    className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-green-700 transition"
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}