"use client";

import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useMemo, useState } from "react";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "BORROWER";
  createdAt: string;
  requestsTotal: number;
  requestsApproved: number;
  requestsPending: number;
};

export function UserPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "BORROWER">("ALL");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadUsers() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      const result = await parseApiResponse<{ users: User[]; error?: string }>(response);

      if (!result.ok || !result.data) {
        setError(result.error ?? "Failed to load users");
        return;
      }

      setUsers(result.data.users);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return users.filter((user) => {
      const roleMatch = roleFilter === "ALL" || user.role === roleFilter;
      const searchMatch =
        q.length === 0 ||
        user.fullName.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q);

      return roleMatch && searchMatch;
    });
  }, [users, search, roleFilter]);

  const stats = useMemo(
    () => ({
      total: users.length,
      admins: users.filter((u) => u.role === "ADMIN").length,
      borrowers: users.filter((u) => u.role === "BORROWER").length,
      activeRequests: users.reduce((sum, u) => sum + u.requestsPending, 0),
    }),
    [users],
  );

  return (
    <div className="space-y-6">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={stats.total} color="blue" />
        <StatCard label="Admins" value={stats.admins} color="purple" />
        <StatCard label="Borrowers" value={stats.borrowers} color="green" />
        <StatCard label="Active Requests" value={stats.activeRequests} color="amber" />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="rounded-xl border border-slate-300 px-4 py-3 text-lg text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            disabled={loading}
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            disabled={loading}
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admins</option>
            <option value="BORROWER">Borrowers</option>
          </select>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-700">User</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-700">Email</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-700">Role</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-700">Requests</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-700">Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">
                          {user.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-900">{user.fullName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{user.email}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role === "ADMIN"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <div className="text-sm">
                        <span className="font-medium">{user.requestsTotal}</span> total ·{" "}
                        <span className="text-amber-600">{user.requestsPending} pending</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: "blue" | "purple" | "green" | "amber" }) {
  const colorMap = {
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    purple: "bg-purple-50 text-purple-700 border-purple-200",
    green: "bg-green-50 text-green-700 border-green-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
  } as const;

  return (
    <div className={`rounded-2xl border p-4 ${colorMap[color]}`}>
      <p className="text-sm font-semibold">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  );
}
