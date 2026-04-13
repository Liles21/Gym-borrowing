"use client";

import Link from "next/link";
import { parseApiResponse } from "@/lib/client-api";
import { useEffect, useState } from "react";

type Assignment = {
  id: string;
  quantity: number;
  borrowDate: string;
  returnDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
  overdueFlag: boolean;
  equipment: { name: string; category: string };
};

type CurrentUser = {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "BORROWER";
  };
};

export default function BorrowPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [user, setUser] = useState<CurrentUser["user"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const [requestsResponse, meResponse] = await Promise.all([
        fetch("/api/borrow", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);

      const result = await parseApiResponse<{ requests: Assignment[]; error?: string }>(requestsResponse);
      const meResult = await parseApiResponse<CurrentUser & { error?: string }>(meResponse);

      if (!result.ok || !result.data) {
        setError(result.error ?? "Failed to fetch assignments");
        return;
      }

      if (meResult.ok && meResult.data) {
        setUser(meResult.data.user);
      }

      setAssignments(result.data.requests);
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const approved = assignments.filter((a) => a.status === "APPROVED");
  const returned = assignments.filter((a) => a.status === "RETURNED");
  const overdue = approved.filter((a) => a.overdueFlag);
  const isAdmin = user?.role === "ADMIN";

  const getStatusBadge = (status: string, overdue: boolean) => {
    if (overdue && status === "APPROVED") {
      return { bg: "bg-red-50", text: "text-red-700", label: "OVERDUE" };
    }
    switch (status) {
      case "APPROVED":
        return { bg: "bg-blue-50", text: "text-blue-700", label: "ACTIVE" };
      case "RETURNED":
        return { bg: "bg-emerald-50", text: "text-emerald-700", label: "RETURNED" };
      case "REJECTED":
        return { bg: "bg-red-50", text: "text-red-700", label: "REJECTED" };
      default:
        return { bg: "bg-slate-50", text: "text-slate-700", label: "PENDING" };
    }
  };

  return (
    <div className="space-y-8">
      <div className="mb-8">
        <h1 className="text-4xl font-black text-slate-900">My Equipment Assignments</h1>
        <p className="mt-2 text-lg text-slate-600">View all equipment assigned to you by the admin team.</p>
      </div>

      {isAdmin ? (
        <section className="rounded-3xl border border-slate-200 bg-slate-950 p-6 shadow-xl shadow-slate-900/10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-300">Admin Fill-Up</p>
          <h2 className="mt-1 text-2xl font-black text-white">Assign equipment to a customer</h2>
          <p className="mt-2 max-w-2xl text-slate-300">
            The assignment form now lives on a dedicated admin page for faster entry.
          </p>
          <Link
            href="/assign"
            className="mt-5 inline-flex rounded-xl bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-500"
          >
            Open Assignment Form
          </Link>
        </section>
      ) : null}

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <p className="text-sm font-semibold text-blue-600">Active</p>
          <p className="mt-2 text-4xl font-black text-blue-900">{approved.length}</p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-5">
          <p className="text-sm font-semibold text-orange-600">Overdue</p>
          <p className="mt-2 text-4xl font-black text-orange-900">{overdue.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-sm font-semibold text-emerald-600">Returned</p>
          <p className="mt-2 text-4xl font-black text-emerald-900">{returned.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-slate-500">Loading assignments...</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-lg text-slate-500">No equipment assigned yet.</p>
          <p className="mt-1 text-slate-400">Check back soon!</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {assignments.map((assignment) => {
            const badge = getStatusBadge(assignment.status, assignment.overdueFlag);
            const borrowDate = new Date(assignment.borrowDate);
            const returnDate = new Date(assignment.returnDate);

            return (
              <div
                key={assignment.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                        {assignment.equipment.category.slice(0, 3).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{assignment.equipment.name}</h3>
                        <p className="text-sm text-slate-500">Quantity: {assignment.quantity}</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-4 text-sm text-slate-700 md:grid-cols-2">
                      <div>
                        <p className="font-semibold text-slate-900">Borrow Date</p>
                        <p>{borrowDate.toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">Return Date</p>
                        <p>{returnDate.toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                  <div className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold ${badge.bg} ${badge.text}`}>
                    {badge.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
