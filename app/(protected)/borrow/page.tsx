"use client";

import { parseApiResponse } from "@/lib/client-api";
import { FormEvent, useEffect, useState } from "react";

type Equipment = {
  id: string;
  name: string;
  availableQuantity: number;
  status: string;
};

type BorrowRequest = {
  id: string;
  quantity: number;
  borrowDate: string;
  returnDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  equipment: { name: string };
};

export default function BorrowPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [equipmentRes, requestsRes] = await Promise.all([
      fetch("/api/equipment", { cache: "no-store" }),
      fetch("/api/borrow", { cache: "no-store" }),
    ]);

    const equipmentResult = await parseApiResponse<{ equipment: Equipment[]; error?: string }>(equipmentRes);
    const requestsResult = await parseApiResponse<{ requests: BorrowRequest[]; error?: string }>(requestsRes);

    if (!equipmentResult.ok || !equipmentResult.data) {
      setError(equipmentResult.error ?? "Failed to fetch equipment");
      return;
    }

    if (!requestsResult.ok || !requestsResult.data) {
      setError(requestsResult.error ?? "Failed to fetch requests");
      return;
    }

    setEquipment(equipmentResult.data.equipment);
    setRequests(requestsResult.data.requests);
  }

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      equipmentId: String(formData.get("equipmentId") || ""),
      quantity: Number(formData.get("quantity") || 1),
      borrowDate: new Date(String(formData.get("borrowDate"))).toISOString(),
      returnDate: new Date(String(formData.get("returnDate"))).toISOString(),
    };

    const response = await fetch("/api/borrow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await parseApiResponse<{ error?: string }>(response);
    if (!result.ok) {
      setError(result.error ?? "Request failed");
      return;
    }

    (event.currentTarget as HTMLFormElement).reset();
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-slate-900">Borrow Equipment</h1>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4">
        <select name="equipmentId" required className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2">
          <option value="">Select equipment</option>
          {equipment
            .filter((item) => item.status === "AVAILABLE")
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.availableQuantity} available)
              </option>
            ))}
        </select>
        <input name="quantity" type="number" min={1} defaultValue={1} required className="rounded-lg border border-slate-300 px-3 py-2" />
        <button className="rounded-lg bg-cyan-600 px-3 py-2 font-semibold text-white hover:bg-cyan-500">Submit Request</button>

        <input name="borrowDate" type="date" required className="rounded-lg border border-slate-300 px-3 py-2" />
        <input name="returnDate" type="date" required className="rounded-lg border border-slate-300 px-3 py-2" />
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2">Equipment</th>
              <th className="px-3 py-2">Quantity</th>
              <th className="px-3 py-2">Borrow Date</th>
              <th className="px-3 py-2">Return Date</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-t border-slate-100">
                <td className="px-3 py-2">{request.equipment.name}</td>
                <td className="px-3 py-2">{request.quantity}</td>
                <td className="px-3 py-2">{new Date(request.borrowDate).toLocaleDateString()}</td>
                <td className="px-3 py-2">{new Date(request.returnDate).toLocaleDateString()}</td>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{request.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
