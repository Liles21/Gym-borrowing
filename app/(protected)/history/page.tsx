"use client";

import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useState } from "react";

type HistoryItem = {
  id: string;
  quantity: number;
  status: string;
  borrowDate: string;
  returnDate: string;
  overdueFlag: boolean;
  user: { fullName: string; email: string };
  equipment: { name: string; category: string };
};

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/history", { cache: "no-store" });
        const result = await parseApiResponse<{ history: HistoryItem[]; error?: string }>(response);

        if (!result.ok || !result.data) {
          setError(result.error ?? "Failed to load history");
          return;
        }

        setHistory(result.data.history);
      } catch {
        setError("Failed to load history");
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-slate-900">Borrowing History</h1>
      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2">Borrower</th>
              <th className="px-3 py-2">Equipment</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Borrow Date</th>
              <th className="px-3 py-2">Return Date</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <p className="font-medium text-slate-800">{item.user.fullName}</p>
                  <p className="text-xs text-slate-500">{item.user.email}</p>
                </td>
                <td className="px-3 py-2">{item.equipment.name}</td>
                <td className="px-3 py-2">{item.quantity}</td>
                <td className="px-3 py-2">{new Date(item.borrowDate).toLocaleDateString()}</td>
                <td className="px-3 py-2">{new Date(item.returnDate).toLocaleDateString()}</td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      item.overdueFlag ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.overdueFlag ? "OVERDUE" : item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
