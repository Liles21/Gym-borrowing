"use client";

import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useState } from "react";

type DashboardData = {
  totals: {
    totalEquipment: number;
    borrowedItems: number;
    availableItems: number;
    overdueItems: number;
  };
  mostBorrowedEquipment: Array<{
    equipmentId: string;
    borrowCount: number;
    equipment: { name: string; category: string } | null;
  }>;
  usagePerUser: Array<{
    userId: string;
    usageCount: number;
    user: { fullName: string; email: string } | null;
  }>;
  overdueList: Array<{
    id: string;
    returnDate: string;
    user: { fullName: string; email: string };
    equipment: { name: string };
  }>;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    const result = await parseApiResponse<DashboardData & { error?: string }>(response);

    if (!result.ok) {
      setError(result.error ?? "Failed to load dashboard");
      return;
    }

    if (!result.data) {
      setError("Dashboard response was empty");
      return;
    }

    setData(result.data);
  }

  useEffect(() => {
    void (async () => {
      await loadData();
    })();
  }, []);

  if (error) {
    return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>;
  }

  if (!data) {
    return <p className="text-slate-500">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="Total Equipment" value={data.totals.totalEquipment} color="bg-cyan-500" />
        <Card title="Borrowed Items" value={data.totals.borrowedItems} color="bg-amber-500" />
        <Card title="Available Items" value={data.totals.availableItems} color="bg-emerald-500" />
        <Card title="Overdue Items" value={data.totals.overdueItems} color="bg-rose-500" />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Most Borrowed Equipment</h2>
          <ul className="mt-4 space-y-3">
            {data.mostBorrowedEquipment.length === 0 ? (
              <li className="text-sm text-slate-500">No borrowing data yet.</li>
            ) : (
              data.mostBorrowedEquipment.map((item) => (
                <li key={item.equipmentId} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-800">{item.equipment?.name ?? "Unknown equipment"}</p>
                    <p className="text-xs text-slate-500">{item.equipment?.category ?? "Unknown category"}</p>
                  </div>
                  <span className="rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white">
                    {item.borrowCount}x
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Usage Per User</h2>
          <ul className="mt-4 space-y-3">
            {data.usagePerUser.length === 0 ? (
              <li className="text-sm text-slate-500">No usage history found.</li>
            ) : (
              data.usagePerUser.map((item) => (
                <li key={item.userId} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-800">{item.user?.fullName ?? "Unknown user"}</p>
                    <p className="text-xs text-slate-500">{item.user?.email ?? "Unknown email"}</p>
                  </div>
                  <span className="rounded-md bg-cyan-600 px-2 py-1 text-xs font-semibold text-white">
                    {item.usageCount} requests
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
        <h2 className="text-lg font-bold text-rose-900">Overdue Alerts</h2>
        {data.overdueList.length === 0 ? (
          <p className="mt-2 text-sm text-rose-700">No overdue items.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-rose-900">
                <tr>
                  <th className="px-3 py-2">Equipment</th>
                  <th className="px-3 py-2">Borrower</th>
                  <th className="px-3 py-2">Due Date</th>
                </tr>
              </thead>
              <tbody>
                {data.overdueList.map((item) => (
                  <tr key={item.id} className="border-t border-rose-200">
                    <td className="px-3 py-2">{item.equipment.name}</td>
                    <td className="px-3 py-2">{item.user.fullName}</td>
                    <td className="px-3 py-2">{new Date(item.returnDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Card({ title, value, color }: { title: string; value: number; color: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className={`absolute right-0 top-0 h-1.5 w-full ${color}`} />
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-black text-slate-900">{value}</p>
    </div>
  );
}
