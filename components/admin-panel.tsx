"use client";

import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useState } from "react";

type BorrowRequest = {
  id: string;
  quantity: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  borrowDate: string;
  returnDate: string;
  user: { fullName: string; email: string };
  equipment: { name: string };
};

export function AdminPanel() {
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const requestsRes = await fetch("/api/borrow", { cache: "no-store" });
    const result = await parseApiResponse<{ requests: BorrowRequest[]; error?: string }>(requestsRes);

    if (!result.ok || !result.data) {
      setError(result.error ?? "Failed to load requests");
      return;
    }

    setRequests(result.data.requests);
  }

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, []);

  async function updateRequest(id: string, action: "approve" | "reject" | "return") {
    setError(null);
    const response = await fetch(`/api/borrow/${id}/${action}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action === "reject" ? { rejectionReason: "Rejected by admin" } : {}),
    });

    const result = await parseApiResponse<{ error?: string }>(response);

    if (!result.ok) {
      setError(result.error ?? `Failed to ${action} request`);
      return;
    }

    await load();
  }

  async function sendOverdueAlerts() {
    const response = await fetch("/api/notifications/overdue", {
      method: "POST",
    });
    const result = await parseApiResponse<{ count?: number; error?: string }>(response);

    if (!result.ok) {
      setError(result.error ?? "Failed to generate overdue alerts");
      return;
    }

    setMessage(`${result.data?.count ?? 0} notification payload(s) generated.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-slate-900">Admin Management Panel</h1>
        <button onClick={sendOverdueAlerts} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500">
          Generate Overdue Alerts
        </button>
      </div>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}
      {message ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700">{message}</p> : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2">Borrower</th>
              <th className="px-3 py-2">Equipment</th>
              <th className="px-3 py-2">Period</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <p className="font-medium text-slate-800">{request.user.fullName}</p>
                  <p className="text-xs text-slate-500">{request.user.email}</p>
                </td>
                <td className="px-3 py-2">{request.equipment.name}</td>
                <td className="px-3 py-2 text-xs text-slate-600">
                  {new Date(request.borrowDate).toLocaleDateString()} to {new Date(request.returnDate).toLocaleDateString()}
                </td>
                <td className="px-3 py-2">{request.quantity}</td>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{request.status}</span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex gap-2">
                    {request.status === "PENDING" ? (
                      <>
                        <button
                          onClick={() => updateRequest(request.id, "approve")}
                          className="rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => updateRequest(request.id, "reject")}
                          className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                    {request.status === "APPROVED" ? (
                      <button
                        onClick={() => updateRequest(request.id, "return")}
                        className="rounded-md bg-cyan-700 px-2 py-1 text-xs font-semibold text-white hover:bg-cyan-600"
                      >
                        Mark Returned
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
