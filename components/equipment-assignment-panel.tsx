"use client";

import { parseApiResponse } from "@/lib/client-api";
import { FormEvent, useEffect, useState } from "react";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "BORROWER";
};

type Equipment = {
  id: string;
  name: string;
  category: string;
  availableQuantity: number;
  status: string;
};

type Assignment = {
  id: string;
  user: { fullName: string; email: string };
  equipment: { name: string };
  quantity: number;
  borrowDate: string;
  returnDate: string;
  status: "APPROVED" | "RETURNED";
  approvedAt: string;
};

export function EquipmentAssignmentPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    userId: "",
    equipmentId: "",
    quantity: 1,
    borrowDate: new Date().toISOString().split("T")[0],
    returnDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
  });

  async function loadData() {
    try {
      const [usersRes, equipmentRes, assignmentRes] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch("/api/equipment", { cache: "no-store" }),
        fetch("/api/equipment-assignment", { cache: "no-store" }),
      ]);

      const usersData = await parseApiResponse<{ users: User[] }>(usersRes);
      const equipmentData = await parseApiResponse<{ equipment: Equipment[] }>(equipmentRes);
      const assignmentData = await parseApiResponse<{ assignments: Assignment[] }>(assignmentRes);

      if (usersData.ok && usersData.data) {
        setUsers(usersData.data.users.filter((u) => u.role === "BORROWER"));
      }
      if (equipmentData.ok && equipmentData.data) {
        setEquipment(equipmentData.data.equipment.filter((e) => e.status === "AVAILABLE"));
      }
      if (assignmentData.ok && assignmentData.data) {
        setAssignments(assignmentData.data.assignments);
      }
    } catch (err) {
      setError("Failed to load data");
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleAssign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const response = await fetch("/api/equipment-assignment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: formData.userId,
          equipmentId: formData.equipmentId,
          quantity: formData.quantity,
          borrowDate: new Date(formData.borrowDate).toISOString(),
          returnDate: new Date(formData.returnDate).toISOString(),
        }),
      });

      const result = await parseApiResponse<{ message?: string; error?: string }>(response);

      if (!result.ok) {
        setError(result.error ?? "Failed to assign equipment");
        return;
      }

      setSuccess(result.data?.message ?? "Equipment assigned successfully");
      setFormData({
        userId: "",
        equipmentId: "",
        quantity: 1,
        borrowDate: new Date().toISOString().split("T")[0],
        returnDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
      });
      await loadData();
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Assign Equipment to Users</h2>
        <p className="mt-1 text-slate-400">Directly assign equipment to borrowers</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-green-300">
          {success}
        </div>
      )}

      <form onSubmit={handleAssign} className="space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              User <span className="text-orange-500">*</span>
            </label>
            <select
              value={formData.userId}
              onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              <option value="">Select a user...</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.fullName} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Equipment <span className="text-orange-500">*</span>
            </label>
            <select
              value={formData.equipmentId}
              onChange={(e) => setFormData({ ...formData, equipmentId: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              <option value="">Select equipment...</option>
              {equipment.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.availableQuantity} available)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Quantity <span className="text-orange-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Borrow Date <span className="text-orange-500">*</span>
            </label>
            <input
              type="date"
              value={formData.borrowDate}
              onChange={(e) => setFormData({ ...formData, borrowDate: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Return Date <span className="text-orange-500">*</span>
            </label>
            <input
              type="date"
              value={formData.returnDate}
              onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
              required
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          {loading ? "Assigning..." : "Assign Equipment"}
        </button>
      </form>

      <div>
        <h3 className="mb-4 text-lg font-bold text-white">Recent Assignments</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {assignments.length === 0 ? (
            <p className="text-slate-400">No assignments yet</p>
          ) : (
            assignments.slice(0, 10).map((assignment) => (
              <div
                key={assignment.id}
                className="rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-sm"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white font-medium">{assignment.user.fullName}</p>
                    <p className="text-slate-400">
                      {assignment.equipment.name} × {assignment.quantity}
                    </p>
                  </div>
                  <span className="rounded-full bg-orange-500/20 px-2 py-1 text-orange-300 text-xs">
                    {assignment.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
