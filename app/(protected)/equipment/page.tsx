"use client";

import { parseApiResponse } from "@/lib/client-api";
import { FormEvent, useEffect, useState } from "react";

type Equipment = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  imageUrl: string | null;
  quantity: number;
  availableQuantity: number;
  status: "AVAILABLE" | "OUT_OF_STOCK" | "MAINTENANCE";
};

type Me = {
  user: {
    role: "ADMIN" | "BORROWER";
  };
};

const initialForm = {
  name: "",
  category: "",
  description: "",
  imageUrl: "",
  quantity: 1,
  availableQuantity: 1,
  status: "AVAILABLE",
};

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);

  async function load() {
    const [equipmentRes, meRes] = await Promise.all([
      fetch("/api/equipment", { cache: "no-store" }),
      fetch("/api/auth/me", { cache: "no-store" }),
    ]);

    const equipmentResult = await parseApiResponse<{ equipment: Equipment[]; error?: string }>(equipmentRes);
    const meResult = await parseApiResponse<Me & { error?: string }>(meRes);

    if (!equipmentResult.ok || !equipmentResult.data) {
      setError(equipmentResult.error ?? "Failed to load equipment");
      return;
    }

    setItems(equipmentResult.data.equipment);
    if (meResult.ok && meResult.data) {
      setMe(meResult.data);
    }
  }

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch("/api/equipment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const result = await parseApiResponse<{ error?: string }>(response);
    if (!result.ok) {
      setError(result.error ?? "Failed to create equipment");
      return;
    }

    setForm(initialForm);
    await load();
  }

  async function handleDelete(id: string) {
    const response = await fetch(`/api/equipment/${id}`, { method: "DELETE" });
    const result = await parseApiResponse<{ error?: string }>(response);

    if (!result.ok) {
      setError(result.error ?? "Failed to delete equipment");
      return;
    }

    await load();
  }

  const isAdmin = me?.user.role === "ADMIN";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-slate-900">Equipment Inventory</h1>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}

      {isAdmin ? (
        <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-3">
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Equipment name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Category"
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
            required
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Image URL"
            value={form.imageUrl}
            onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
            placeholder="Description"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
          <select
            className="rounded-lg border border-slate-300 px-3 py-2"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value as typeof initialForm.status })}
          >
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="OUT_OF_STOCK">OUT OF STOCK</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            type="number"
            min={0}
            value={form.quantity}
            onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })}
            placeholder="Total quantity"
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            type="number"
            min={0}
            value={form.availableQuantity}
            onChange={(event) => setForm({ ...form, availableQuantity: Number(event.target.value) })}
            placeholder="Available quantity"
          />
          <button className="rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white hover:bg-slate-800 md:col-span-3">
            Add Equipment
          </button>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Quantity</th>
              <th className="px-3 py-2">Available</th>
              <th className="px-3 py-2">Status</th>
              {isAdmin ? <th className="px-3 py-2">Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="px-3 py-2 font-medium text-slate-800">{item.name}</td>
                <td className="px-3 py-2">{item.category}</td>
                <td className="px-3 py-2">{item.quantity}</td>
                <td className="px-3 py-2">{item.availableQuantity}</td>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{item.status}</span>
                </td>
                {isAdmin ? (
                  <td className="px-3 py-2">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500"
                    >
                      Delete
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
