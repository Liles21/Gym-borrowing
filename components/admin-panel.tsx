"use client";

import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useMemo, useState } from "react";
import { EquipmentAssignmentPanel } from "./equipment-assignment-panel";

type BorrowRequest = {
  id: string;
  quantity: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  borrowDate: string;
  returnDate: string;
  user: { fullName: string; email: string } | null;
  equipment: { name: string } | null;
};

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "BORROWER";
  createdAt: string;
  requestsTotal: number;
  requestsApproved: number;
  requestsPending: number;
};

type HistoryItem = {
  id: string;
  quantity: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  borrowDate: string;
  returnDate: string;
  user: { fullName: string; email: string } | null;
  equipment: { name: string } | null;
};

type EquipmentItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  availableQuantity: number;
  status: "AVAILABLE" | "OUT_OF_STOCK" | "MAINTENANCE";
};

type TabKey = "requests" | "equipment" | "users" | "notifications" | "assignments";
type StatusFilter = "ALL" | BorrowRequest["status"] | "OVERDUE";

export function AdminPanel() {
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>("requests");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const [requestsRes, usersRes, historyRes, equipmentRes] = await Promise.all([
      fetch("/api/borrow", { cache: "no-store" }),
      fetch("/api/users", { cache: "no-store" }),
      fetch("/api/history", { cache: "no-store" }),
      fetch("/api/equipment", { cache: "no-store" }),
    ]);

    const requestsResult = await parseApiResponse<{ requests: BorrowRequest[]; error?: string }>(requestsRes);
    const usersResult = await parseApiResponse<{ users: AdminUser[]; error?: string }>(usersRes);
    const historyResult = await parseApiResponse<{ history: HistoryItem[]; error?: string }>(historyRes);
    const equipmentResult = await parseApiResponse<{ equipment: EquipmentItem[]; error?: string }>(equipmentRes);

    if (!requestsResult.ok || !requestsResult.data) {
      setError(requestsResult.error ?? "Failed to load requests");
      return;
    }

    if (!usersResult.ok || !usersResult.data) {
      setError(usersResult.error ?? "Failed to load users");
      return;
    }

    if (!historyResult.ok || !historyResult.data) {
      setError(historyResult.error ?? "Failed to load history");
      return;
    }

    if (!equipmentResult.ok || !equipmentResult.data) {
      setError(equipmentResult.error ?? "Failed to load equipment");
      return;
    }

    setRequests(requestsResult.data.requests);
    setUsers(usersResult.data.users);
    setHistory(historyResult.data.history);
    setEquipment(equipmentResult.data.equipment);
  }

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, []);

  async function updateRequest(id: string, action: "approve" | "reject" | "return") {
    setError(null);
    setMessage(null);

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

    setMessage(`Request ${action}d successfully.`);
    await load();
  }

  async function sendOverdueAlerts() {
    const response = await fetch("/api/notifications/overdue", { method: "POST" });
    const result = await parseApiResponse<{ count?: number; error?: string }>(response);

    if (!result.ok) {
      setError(result.error ?? "Failed to generate overdue alerts");
      return;
    }

    setMessage(`${result.data?.count ?? 0} overdue notification payload(s) generated.`);
  }

  const overdueCount = useMemo(
    () => requests.filter((request) => request.status === "APPROVED" && new Date(request.returnDate) < new Date()).length,
    [requests],
  );

  const stats = useMemo(
    () => ({
      pending: requests.filter((request) => request.status === "PENDING").length,
      approved: requests.filter((request) => request.status === "APPROVED").length,
      returned: requests.filter((request) => request.status === "RETURNED").length,
      overdue: overdueCount,
      totalUsers: users.length,
      equipmentTypes: equipment.length,
    }),
    [equipment.length, overdueCount, requests, users.length],
  );

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();

    return requests.filter((request) => {
      const isOverdue = request.status === "APPROVED" && new Date(request.returnDate) < new Date();
      const statusMatch =
        statusFilter === "ALL"
          ? true
          : statusFilter === "OVERDUE"
            ? isOverdue
            : request.status === statusFilter;

      if (!statusMatch) {
        return false;
      }

      if (!q) {
        return true;
      }

      return (
        (request.user?.fullName ?? "").toLowerCase().includes(q) ||
        (request.user?.email ?? "").toLowerCase().includes(q) ||
        (request.equipment?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [requests, search, statusFilter]);

  const lowStockItems = useMemo(() => equipment.filter((item) => item.availableQuantity <= 2), [equipment]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-xl text-slate-600">Manage equipment requests, users, and system status</p>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-amber-700">
          <span className="font-bold">{stats.pending} pending approvals</span>
        </div>
      </section>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}
      {message ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700">{message}</p> : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MiniStat label="Pending" value={stats.pending} color="amber" />
        <MiniStat label="Approved" value={stats.approved} color="blue" />
        <MiniStat label="Overdue" value={stats.overdue} color="red" />
        <MiniStat label="Returned" value={stats.returned} color="green" />
        <MiniStat label="Total Users" value={stats.totalUsers} color="purple" />
        <MiniStat label="Equipment Types" value={stats.equipmentTypes} color="orange" />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <TabButton active={activeTab === "requests"} onClick={() => setActiveTab("requests")}>
            Borrow Requests
          </TabButton>
          <TabButton active={activeTab === "assignments"} onClick={() => setActiveTab("assignments")}>
            Assign Equipment
          </TabButton>
          <TabButton active={activeTab === "equipment"} onClick={() => setActiveTab("equipment")}>
            Equipment Stats
          </TabButton>
          <TabButton active={activeTab === "users"} onClick={() => setActiveTab("users")}>
            Users
          </TabButton>
          <TabButton active={activeTab === "notifications"} onClick={() => setActiveTab("notifications")}>
            Notifications
          </TabButton>
        </div>
      </section>

      {activeTab === "requests" ? (
        <section className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or equipment..."
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-700 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-700 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="RETURNED">Returned</option>
              <option value="REJECTED">Rejected</option>
              <option value="OVERDUE">Overdue</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredRequests.map((request) => {
              const isOverdue = request.status === "APPROVED" && new Date(request.returnDate) < new Date();
              return (
                <article key={request.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-500">EQ</div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-3xl font-bold text-slate-900">{request.equipment?.name ?? "Unknown equipment"}</p>
                          <StatusBadge status={request.status} overdue={isOverdue} />
                        </div>
                        <p className="text-xl text-slate-600">{request.user?.fullName ?? "Unknown user"} · {request.user?.email ?? "Unknown email"}</p>
                        <p className="text-xl text-slate-600">
                          Qty: {request.quantity} · {new Date(request.borrowDate).toLocaleDateString()} to {new Date(request.returnDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {request.status === "PENDING" ? (
                        <>
                          <button
                            onClick={() => void updateRequest(request.id, "approve")}
                            className="rounded-xl bg-blue-100 px-4 py-2 text-lg font-semibold text-blue-700 hover:bg-blue-200"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => void updateRequest(request.id, "reject")}
                            className="rounded-xl bg-rose-100 px-4 py-2 text-lg font-semibold text-rose-700 hover:bg-rose-200"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}

                      {request.status === "APPROVED" ? (
                        <button
                          onClick={() => void updateRequest(request.id, "return")}
                          className="rounded-xl bg-emerald-100 px-4 py-2 text-lg font-semibold text-emerald-700 hover:bg-emerald-200"
                        >
                          Mark Returned
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}

            {filteredRequests.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">No requests found.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "assignments" ? (
        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-lg">
          <EquipmentAssignmentPanel />
        </section>
      ) : null}

      {activeTab === "equipment" ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Equipment Inventory</h2>
            <p className="mt-1 text-slate-500">Track total units and availability.</p>
            <div className="mt-4 max-h-96 overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="sticky top-0 bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-2 py-2">Name</th>
                    <th className="px-2 py-2">Category</th>
                    <th className="px-2 py-2">Available</th>
                    <th className="px-2 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {equipment.map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-2 py-2 text-slate-700">{item.name}</td>
                      <td className="px-2 py-2 text-slate-500">{item.category}</td>
                      <td className="px-2 py-2 text-slate-700">{item.availableQuantity}/{item.quantity}</td>
                      <td className="px-2 py-2 text-slate-700">{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Low Stock Alerts</h2>
            <p className="mt-1 text-slate-500">Items with 2 or fewer available units.</p>
            <div className="mt-4 space-y-3">
              {lowStockItems.map((item) => (
                <div key={item.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="font-semibold text-amber-800">{item.name}</p>
                  <p className="text-sm text-amber-700">{item.availableQuantity} available out of {item.quantity}</p>
                </div>
              ))}
              {lowStockItems.length === 0 ? <p className="text-slate-500">No low stock items.</p> : null}
            </div>
          </div>
        </section>
      ) : null}

      {activeTab === "users" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Registered Users</h2>
          <p className="mt-1 text-slate-500">All user accounts and request summaries.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Requests</th>
                  <th className="px-3 py-2">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-slate-800">{user.fullName}</td>
                    <td className="px-3 py-2 text-slate-600">{user.email}</td>
                    <td className="px-3 py-2 text-slate-700">{user.role}</td>
                    <td className="px-3 py-2 text-slate-700">{user.requestsTotal} total / {user.requestsPending} pending</td>
                    <td className="px-3 py-2 text-slate-600">{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {activeTab === "notifications" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Notifications</h2>
          <p className="mt-1 text-slate-500">Send reminder alerts for overdue or pending requests.</p>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <button
              onClick={sendOverdueAlerts}
              className="rounded-xl bg-blue-100 px-4 py-3 text-lg font-semibold text-blue-700 hover:bg-blue-200"
            >
              Send Overdue Alerts
            </button>
            <button
              onClick={sendOverdueAlerts}
              className="rounded-xl bg-purple-100 px-4 py-3 text-lg font-semibold text-purple-700 hover:bg-purple-200"
            >
              Send SMS Reminders
            </button>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-700">Recent Borrow Activity</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {history.slice(0, 8).map((item) => (
                <li key={item.id}>
                  • {item.user?.fullName ?? "Unknown"} borrowed {item.equipment?.name ?? "Unknown equipment"} ({item.status})
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-xl bg-white px-4 py-2.5 text-lg font-semibold text-orange-600 shadow"
          : "rounded-xl px-4 py-2.5 text-lg font-semibold text-slate-500 hover:bg-slate-50"
      }
      suppressHydrationWarning
    >
      {children}
    </button>
  );
}

function MiniStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "amber" | "blue" | "red" | "green" | "purple" | "orange";
}) {
  const colorMap = {
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-rose-50 text-rose-700",
    green: "bg-emerald-50 text-emerald-700",
    purple: "bg-purple-50 text-purple-700",
    orange: "bg-orange-50 text-orange-700",
  } as const;

  return (
    <div className={`rounded-2xl p-4 ${colorMap[color]}`}>
      <p className="text-sm font-semibold">{label}</p>
      <p className="mt-2 text-4xl font-black">{value}</p>
    </div>
  );
}

function StatusBadge({ status, overdue }: { status: BorrowRequest["status"]; overdue: boolean }) {
  if (overdue) {
    return <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold text-rose-700">OVERDUE</span>;
  }

  if (status === "APPROVED") {
    return <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">APPROVED</span>;
  }

  if (status === "PENDING") {
    return <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">PENDING</span>;
  }

  if (status === "REJECTED") {
    return <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">REJECTED</span>;
  }

  return <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">RETURNED</span>;
}
