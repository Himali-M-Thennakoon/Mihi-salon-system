"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiRequest } from "@/lib/api";

export default function AdminDashboard() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // New Service Form
  const [srvForm, setSrvForm] = useState({
    category: "Normal Dressing",
    name: "",
    description: "",
    price: "",
    duration_minutes: "60",
    is_bridal: false,
  });

  // New Staff/Cashier Form
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "staff",
  });

  // New Holiday Form
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayReason, setHolidayReason] = useState("");

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr || JSON.parse(userStr).role !== "admin") {
      router.push("/login");
      return;
    }
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [ana, srvs, usrs, hols, logs] = await Promise.all([
        apiRequest("/admin/analytics"),
        apiRequest("/services"),
        apiRequest("/admin/users"),
        apiRequest("/admin/holidays"),
        apiRequest("/admin/audit-logs"),
      ]);
      setAnalytics(ana);
      setServices(srvs);
      setUsers(usrs);
      setHolidays(hols);
      setAuditLogs(logs);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 1. Add Service
  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/services", "POST", {
        ...srvForm,
        price: Number(srvForm.price),
        duration_minutes: Number(srvForm.duration_minutes),
      });
      setMessage(res.message);
      setSrvForm({ category: "Normal Dressing", name: "", description: "", price: "", duration_minutes: "60", is_bridal: false });
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 2. Archive Service
  const handleArchiveService = async (id: number) => {
    if (!confirm("Archive this service?")) return;
    try {
      const res = await apiRequest(`/services/${id}`, "DELETE");
      setMessage(res.message);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 3. Create Staff/Cashier
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/admin/users", "POST", userForm);
      setMessage(res.message);
      setUserForm({ name: "", email: "", phone: "", password: "", role: "staff" });
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 4. Toggle User Status
  const handleToggleUser = async (id: number) => {
    try {
      const res = await apiRequest(`/admin/users/${id}/toggle-status`, "POST");
      setMessage(res.message);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 5. Add Holiday
  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/admin/holidays", "POST", { date: holidayDate, reason: holidayReason });
      setMessage(res.message);
      setHolidayDate("");
      setHolidayReason("");
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50/30 pb-16">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 mt-8 space-y-8">
        <h1 className="text-3xl font-bold text-gray-800">Admin Management Portal</h1>

        {message && <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">{error}</div>}

        {/* 1. Analytics Summary Cards */}
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-pink-100">
              <p className="text-xs text-gray-500 uppercase font-semibold">Today's Revenue</p>
              <p className="text-2xl font-bold text-pink-700 mt-1">Rs. {Number(analytics.today_revenue).toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-pink-100">
              <p className="text-xs text-gray-500 uppercase font-semibold">Monthly Revenue</p>
              <p className="text-2xl font-bold text-green-700 mt-1">Rs. {Number(analytics.monthly_revenue).toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-pink-100">
              <p className="text-xs text-gray-500 uppercase font-semibold">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{analytics.total_appointments}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-pink-100">
              <p className="text-xs text-gray-500 uppercase font-semibold">Completed Sessions</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{analytics.completed_appointments}</p>
            </div>
          </div>
        )}

        {/* 2. Services Management */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-pink-700 mb-4">Add New Salon Service</h2>
            <form onSubmit={handleAddService} className="space-y-3">
              <select
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={srvForm.category}
                onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })}
              >
                <option value="Bridal Dressing">Bridal Dressing</option>
                <option value="Normal Dressing">Normal Dressing</option>
                <option value="Facials">Facials</option>
                <option value="Eyebrows & Threading">Eyebrows & Threading</option>
                <option value="Hair & Nails">Hair & Nails</option>
              </select>
              <input
                type="text"
                required
                placeholder="Service Name"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={srvForm.name}
                onChange={(e) => setSrvForm({ ...srvForm, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Short Description"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={srvForm.description}
                onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  placeholder="Price (Rs.)"
                  className="w-full p-2 border rounded-lg text-sm text-gray-800"
                  value={srvForm.price}
                  onChange={(e) => setSrvForm({ ...srvForm, price: e.target.value })}
                />
                <input
                  type="number"
                  required
                  placeholder="Duration (Mins)"
                  className="w-full p-2 border rounded-lg text-sm text-gray-800"
                  value={srvForm.duration_minutes}
                  onChange={(e) => setSrvForm({ ...srvForm, duration_minutes: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={srvForm.is_bridal}
                  onChange={(e) => setSrvForm({ ...srvForm, is_bridal: e.target.checked })}
                />
                Requires Bridal Advance Payment
              </label>
              <button type="submit" className="w-full bg-pink-700 text-white py-2 rounded-lg text-sm font-semibold">
                Save Service
              </button>
            </form>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Active Services ({services.length})</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {services.map((s) => (
                <div key={s.id} className="flex justify-between items-center border p-3 rounded-xl text-sm">
                  <div>
                    <p className="font-bold text-gray-800">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.category} • Rs. {Number(s.price).toLocaleString()} ({s.duration_minutes}m)</p>
                  </div>
                  <button
                    onClick={() => handleArchiveService(s.id)}
                    className="text-xs bg-red-50 text-red-600 px-3 py-1 rounded-lg hover:bg-red-100 font-semibold"
                  >
                    Archive
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Staff & Cashier Management */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-pink-700 mb-4">Create Staff / Cashier Account</h2>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <select
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              >
                <option value="staff">Salon Staff / Beautician</option>
                <option value="cashier">Front-Desk Cashier</option>
              </select>
              <input
                type="text"
                required
                placeholder="Full Name"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              />
              <input
                type="text"
                required
                placeholder="Phone Number"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              />
              <input
                type="password"
                required
                placeholder="Temporary Password"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              />
              <button type="submit" className="w-full bg-gray-800 text-white py-2 rounded-lg text-sm font-semibold">
                Create Account
              </button>
            </form>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Staff & Cashiers ({users.length})</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="flex justify-between items-center border p-3 rounded-xl text-sm">
                  <div>
                    <p className="font-bold text-gray-800">{u.name} <span className="text-xs uppercase bg-pink-100 text-pink-800 px-2 py-0.5 rounded">{u.role}</span></p>
                    <p className="text-xs text-gray-500">{u.email} • {u.phone}</p>
                  </div>
                  <button
                    onClick={() => handleToggleUser(u.id)}
                    className={`text-xs px-3 py-1 rounded-lg font-semibold ${
                      u.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {u.status === "active" ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Holidays & Audit Logs */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Salon Holidays</h2>
            <form onSubmit={handleAddHoliday} className="flex gap-2 mb-4">
              <input
                type="date"
                required
                className="p-2 border rounded-lg text-sm text-gray-800"
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
              />
              <input
                type="text"
                required
                placeholder="Reason (e.g. Poya Day)"
                className="flex-1 p-2 border rounded-lg text-sm text-gray-800"
                value={holidayReason}
                onChange={(e) => setHolidayReason(e.target.value)}
              />
              <button type="submit" className="bg-pink-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">Add</button>
            </form>
            <div className="space-y-1 text-sm">
              {holidays.map((h) => (
                <p key={h.id} className="text-gray-700 border-b py-1"><strong>{h.date}</strong> — {h.reason}</p>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Security Audit Logs</h2>
            <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="border-b pb-2 text-gray-600">
                  <span className="font-bold text-gray-800">{log.action}</span> by {log.user?.name || "System"} ({log.user?.role})
                  <p className="text-gray-400">{log.created_at}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}