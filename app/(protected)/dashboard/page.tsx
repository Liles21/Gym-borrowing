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

type CurrentUser = {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "BORROWER";
  };
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [user, setUser] = useState<CurrentUser["user"] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [dashboardResponse, meResponse] = await Promise.all([
      fetch("/api/dashboard", { cache: "no-store" }),
      fetch("/api/auth/me", { cache: "no-store" }),
    ]);

    const dashboardResult = await parseApiResponse<DashboardData & { error?: string }>(dashboardResponse);
    const meResult = await parseApiResponse<CurrentUser & { error?: string }>(meResponse);

    if (!dashboardResult.ok) {
      setError(dashboardResult.error ?? "Failed to load dashboard");
      return;
    }

    if (!dashboardResult.data) {
      setError("Dashboard response was empty");
      return;
    }

    if (!meResult.ok || !meResult.data) {
      setError(meResult.error ?? "Failed to load user profile");
      return;
    }

    setData(dashboardResult.data);
    setUser(meResult.data.user);
  }

  useEffect(() => {
    void (async () => {
      await loadData();
    })();
  }, []);

  if (error) {
    return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>;
  }

  if (!data || !user) {
    return <p className="text-slate-500">Loading dashboard...</p>;
  }

  const isAdmin = user.role === "ADMIN";

  if (isAdmin) {
    const chartItems = data.mostBorrowedEquipment.slice(0, 6);
    const maxBorrow = chartItems.length > 0 ? Math.max(...chartItems.map((item) => item.borrowCount), 1) : 1;
    const available = Math.max(data.totals.availableItems, 0);
    const borrowed = Math.max(data.totals.borrowedItems, 0);
    const totalForDonut = Math.max(available + borrowed, 1);
    const availablePercent = Math.round((available / totalForDonut) * 100);

    return (
      <div className="space-y-6">
        <section>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-2xl text-slate-700">Welcome back, {user.fullName}! Here&apos;s your system overview.</p>
        </section>

        <section className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
          {data.totals.overdueItems > 0 ? (
            <p className="text-lg">
              <span className="font-bold">{data.totals.overdueItems} overdue items</span> need immediate attention.
            </p>
          ) : (
            <p className="text-lg text-emerald-700">
              No overdue items right now.
            </p>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ModernStatCard
            title="Total Equipment"
            value={data.totals.totalEquipment}
            subtitle={`${data.totals.totalEquipment} types`}
            color="blue"
          />
          <ModernStatCard title="Available" value={data.totals.availableItems} subtitle="Ready to borrow" color="green" />
          <ModernStatCard title="Borrowed" value={data.totals.borrowedItems} subtitle="Currently out" color="orange" />
          <ModernStatCard title="Overdue" value={data.totals.overdueItems} subtitle="Past return date" color="red" />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800">Most Borrowed Equipment</h2>
            <div className="mt-5 flex h-64 items-end gap-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 px-4 pb-4 pt-6">
              {chartItems.length === 0 ? (
                <p className="m-auto text-sm text-slate-500">No borrowing data yet.</p>
              ) : (
                chartItems.map((item) => {
                  const heightPercent = Math.max(10, Math.round((item.borrowCount / maxBorrow) * 100));

                  return (
                    <div key={item.equipmentId} className="flex w-full flex-col items-center gap-2">
                      <div
                        className="w-full rounded-t-md bg-orange-500"
                        style={{ height: `${heightPercent}%` }}
                        title={`${item.equipment?.name ?? "Unknown equipment"}: ${item.borrowCount}`}
                      />
                      <p className="line-clamp-1 text-center text-[11px] font-medium text-slate-600">{item.equipment?.name ?? "Unknown"}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800">Equipment Status</h2>
            <div className="mt-6 flex flex-col items-center">
              <div
                className="h-52 w-52 rounded-full"
                style={{
                  background: `conic-gradient(#22c55e 0 ${availablePercent}%, #f97316 ${availablePercent}% 100%)`,
                }}
              />
              <div className="-mt-40 flex h-28 w-28 items-center justify-center rounded-full bg-white text-center shadow-inner">
                <div>
                  <p className="text-xl font-black text-slate-900">{availablePercent}%</p>
                  <p className="text-xs text-slate-500">available</p>
                </div>
              </div>

              <div className="mt-8 grid w-full grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                  <p className="text-sm font-semibold text-slate-500">Available</p>
                  <p className="text-2xl font-black text-green-600">{available}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                  <p className="text-sm font-semibold text-slate-500">Borrowed</p>
                  <p className="text-2xl font-black text-orange-500">{borrowed}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">Borrower Overview</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900">Your Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Track your equipment activity and outstanding returns.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Equipment Types" value={data.totals.totalEquipment} tone="borrower" />
        <StatCard title="Borrowed Items" value={data.totals.borrowedItems} tone="borrower" />
        <StatCard title="Available Units" value={data.totals.availableItems} tone="borrower" />
        <StatCard title="Overdue Items" value={data.totals.overdueItems} tone="danger" />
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
                  <span className="rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white">{item.borrowCount}x</span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Your Usage Rank</h2>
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
                  <span className="rounded-md bg-cyan-600 px-2 py-1 text-xs font-semibold text-white">{item.usageCount} requests</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}

function StatCard({ title, value, tone }: { title: string; value: number; tone: "admin" | "borrower" | "danger" }) {
  if (tone === "admin") {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-cyan-800 bg-slate-900 p-5 shadow-sm shadow-cyan-900/25">
        <span className="absolute right-0 top-0 h-1.5 w-full bg-cyan-500" />
        <p className="text-sm text-slate-300">{title}</p>
        <p className="mt-2 text-3xl font-black text-white">{value}</p>
      </div>
    );
  }

  if (tone === "danger") {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-rose-200 bg-rose-50 p-5 shadow-sm">
        <span className="absolute right-0 top-0 h-1.5 w-full bg-rose-500" />
        <p className="text-sm text-rose-700">{title}</p>
        <p className="mt-2 text-3xl font-black text-rose-800">{value}</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className="absolute right-0 top-0 h-1.5 w-full bg-cyan-500" />
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-black text-slate-900">{value}</p>
    </div>
  );
}

function ModernStatCard({
  title,
  value,
  subtitle,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  color: "blue" | "green" | "orange" | "red";
}) {
  const colorMap = {
    blue: "text-blue-600",
    green: "text-green-600",
    orange: "text-orange-500",
    red: "text-red-500",
  } as const;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className={`text-5xl font-black ${colorMap[color]}`}>{value}</p>
      <p className="mt-2 text-3xl font-bold text-slate-800">{title}</p>
      <p className="text-xl text-slate-500">{subtitle}</p>
    </div>
  );
}
