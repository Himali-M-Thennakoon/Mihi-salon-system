"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiRequest } from "@/lib/api";

export default function CashierDashboard() {
  const router = useRouter();
  const [pendingSlips, setPendingSlips] = useState<any[]>([]);
  const [billingQueue, setBillingQueue] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [receipt, setReceipt] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Walk-in Form States
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [staffId, setStaffId] = useState("");

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr || !["cashier", "admin"].includes(JSON.parse(userStr).role)) {
      router.push("/login");
      return;
    }
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [slips, queue, srvs, stfs] = await Promise.all([
        apiRequest("/payments/pending-slips"),
        apiRequest("/cashier/billing-queue"),
        apiRequest("/services"),
        apiRequest("/staff-list"),
      ]);
      setPendingSlips(slips);
      setBillingQueue(queue);
      setServices(srvs);
      setStaffList(stfs);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 1. Walk-in Booking Create
  const handleWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await apiRequest("/cashier/walk-in", "POST", {
        client_name: clientName,
        client_phone: clientPhone,
        service_ids: selectedServices,
        staff_id: Number(staffId),
      });
      setMessage(res.message);
      setClientName("");
      setClientPhone("");
      setSelectedServices([]);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 2. Verify / Reject Bridal Advance Slip
  const handleVerifySlip = async (paymentId: number, status: "verified" | "rejected") => {
    const reason = status === "rejected" ? prompt("Enter rejection reason:") : null;
    if (status === "rejected" && !reason) return;

    try {
      const res = await apiRequest(`/payments/${paymentId}/verify`, "POST", {
        status,
        rejection_reason: reason,
      });
      setMessage(res.message);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // 3. Generate POS Bill
  const handleGenerateBill = async (appointmentId: number, method: string) => {
    try {
      const res = await apiRequest(`/cashier/appointments/${appointmentId}/bill`, "POST", { method });
      setMessage(res.message);
      setReceipt(res.receipt);
      loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50/30 pb-16">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 mt-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Cashier Front-Desk & POS</h1>

        {message && <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 border border-green-200">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 border border-red-200">{error}</div>}

        {/* Digital Receipt Popup Box */}
        {receipt && (
          <div className="bg-white p-6 rounded-2xl shadow-md border-2 border-pink-600 mb-8 max-w-md mx-auto">
            <h2 className="text-xl font-bold text-center text-pink-700">Mihi Bridal & Beauty Salon</h2>
            <p className="text-xs text-center text-gray-500 mb-4">Official Payment Receipt</p>
            <div className="text-sm space-y-1 border-y py-3 text-gray-700">
              <p><strong>Receipt No:</strong> {receipt.receipt_no}</p>
              <p><strong>Date:</strong> {receipt.date}</p>
              <p><strong>Client:</strong> {receipt.client_name}</p>
              <p><strong>Method:</strong> {receipt.payment_method}</p>
            </div>
            <div className="py-3 text-sm space-y-1 text-gray-800">
              <p className="flex justify-between"><span>Subtotal:</span> <span>Rs. {Number(receipt.subtotal).toLocaleString()}</span></p>
              <p className="flex justify-between text-green-700"><span>Bridal Advance Deducted:</span> <span>- Rs. {Number(receipt.advance_paid).toLocaleString()}</span></p>
              <p className="flex justify-between font-bold text-lg border-t pt-2"><span>Balance Paid:</span> <span>Rs. {Number(receipt.balance_paid).toLocaleString()}</span></p>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => window.print()} className="flex-1 bg-gray-800 text-white py-2 rounded-lg text-sm font-semibold">Print Receipt</button>
              <button onClick={() => setReceipt(null)} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg text-sm font-semibold">Close</button>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Column 1: Quick Walk-in Booking */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-pink-700 mb-4">Quick Walk-In Booking</h2>
            <form onSubmit={handleWalkIn} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Customer Name"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
              <input
                type="text"
                required
                placeholder="Phone Number (e.g. 0771234567)"
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
              <select
                required
                className="w-full p-2 border rounded-lg text-sm text-gray-800"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
              >
                <option value="">Assign Stylist / Staff</option>
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>{st.name}</option>
                ))}
              </select>
              <div className="max-h-40 overflow-y-auto border p-2 rounded-lg space-y-1">
                {services.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-gray-800">
                    <input
                      type="checkbox"
                      checked={selectedServices.includes(s.id)}
                      onChange={() =>
                        setSelectedServices((prev) =>
                          prev.includes(s.id) ? prev.filter((i) => i !== s.id) : [...prev, s.id]
                        )
                      }
                    />
                    {s.name} (Rs. {Number(s.price).toLocaleString()})
                  </label>
                ))}
              </div>
              <button type="submit" className="w-full bg-pink-700 text-white py-2 rounded-lg text-sm font-semibold hover:bg-pink-800">
                Create Walk-In
              </button>
            </form>
          </div>

          {/* Column 2: Bridal Advance Slip Verification */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-amber-700 mb-4">Pending Bridal Slips ({pendingSlips.length})</h2>
            {pendingSlips.length === 0 ? (
              <p className="text-sm text-gray-500">No pending slips to verify.</p>
            ) : (
              <div className="space-y-3">
                {pendingSlips.map((pay) => (
                  <div key={pay.id} className="border p-3 rounded-xl bg-amber-50/50">
                    <p className="font-bold text-sm text-gray-800">{pay.appointment?.client?.name}</p>
                    <p className="text-xs text-gray-600">Date: {pay.appointment?.appointment_date}</p>
                    <p className="text-sm font-bold text-amber-800 mt-1">Advance: Rs. {Number(pay.amount).toLocaleString()}</p>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => handleVerifySlip(pay.id, "verified")}
                        className="flex-1 bg-green-600 text-white py-1.5 rounded text-xs font-semibold"
                      >
                        Verify
                      </button>
                      <button
                        onClick={() => handleVerifySlip(pay.id, "rejected")}
                        className="flex-1 bg-red-600 text-white py-1.5 rounded text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Column 3: POS Billing Queue */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100">
            <h2 className="text-lg font-bold text-blue-700 mb-4">POS Billing Queue ({billingQueue.length})</h2>
            {billingQueue.length === 0 ? (
              <p className="text-sm text-gray-500">No completed services waiting for billing.</p>
            ) : (
              <div className="space-y-3">
                {billingQueue.map((apt) => {
                  const total = apt.services?.reduce((sum: number, s: any) => sum + Number(s.pivot.price_at_booking), 0);
                  const advance = apt.payments
                    ?.filter((p: any) => p.payment_type === "advance" && p.status === "verified")
                    .reduce((sum: number, p: any) => sum + Number(p.amount), 0);
                  const due = Math.max(0, total - advance);

                  return (
                    <div key={apt.id} className="border p-3 rounded-xl">
                      <p className="font-bold text-sm text-gray-800">{apt.client?.name}</p>
                      <p className="text-xs text-gray-500">Total: Rs. {total.toLocaleString()} | Advance: Rs. {advance.toLocaleString()}</p>
                      <p className="text-sm font-bold text-blue-800 mt-1">Balance Due: Rs. {due.toLocaleString()}</p>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => handleGenerateBill(apt.id, "cash")}
                          className="flex-1 bg-blue-600 text-white py-1.5 rounded text-xs font-semibold"
                        >
                          Pay Cash
                        </button>
                        <button
                          onClick={() => handleGenerateBill(apt.id, "card")}
                          className="flex-1 bg-indigo-600 text-white py-1.5 rounded text-xs font-semibold"
                        >
                          Pay Card
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}