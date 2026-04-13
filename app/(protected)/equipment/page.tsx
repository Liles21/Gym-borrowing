"use client";

import { parseApiResponse } from "@/lib/client-api";
import { FormEvent, useEffect, useMemo, useState } from "react";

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
    id: string;
    fullName: string;
    email: string;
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
  status: "AVAILABLE" as const,
};

const preferredCategoryOrder = [
  "Ball Sports",
  "Racket Sports",
  "Weights",
  "Cardio",
  "Combat Sports",
  "Other",
] as const;

export default function EquipmentPage() {
  const [items, setItems] = useState<Equipment[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(initialForm);

  const isAdmin = me?.user.role === "ADMIN";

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
    void load();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category)));
    const orderedPreferred = preferredCategoryOrder.filter((category) => unique.includes(category));
    const remaining = unique.filter((category) => !preferredCategoryOrder.includes(category as (typeof preferredCategoryOrder)[number])).sort((a, b) => a.localeCompare(b));
    return ["ALL", ...orderedPreferred, ...remaining];
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      const categoryMatch = categoryFilter === "ALL" || item.category === categoryFilter;
      const queryMatch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);

      return categoryMatch && queryMatch;
    });
  }, [categoryFilter, items, search]);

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
    setShowAddModal(false);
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

  function openBorrowModal(equipment: Equipment) {
    // Borrowers can no longer request equipment
    // Admin assigns equipment directly
  }

  function closeBorrowModal() {
    // Borrow modal not used for borrowers
  }

  async function handleBorrowRequest() {
    // Borrowers can no longer submit borrow requests
    // Use admin assignment feature instead
  }

  function availabilityRatio(item: Equipment) {
    if (item.quantity <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((item.availableQuantity / item.quantity) * 100)));
  }

  function qualityLabel(item: Equipment) {
    const ratio = availabilityRatio(item);
    if (ratio >= 80) return { label: "Excellent", cls: "bg-emerald-100 text-emerald-700" };
    if (ratio >= 45) return { label: "Good", cls: "bg-blue-100 text-blue-700" };
    return { label: "Low", cls: "bg-amber-100 text-amber-700" };
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">School Gym Equipment Catalog</h1>
          <p className="mt-1 text-xl text-slate-600">{items.length} borrowing tools available for students and PE classes</p>
        </div>
        {isAdmin ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="rounded-2xl bg-orange-500 px-5 py-3 text-2xl font-semibold text-white hover:bg-orange-400"
            >
              + Add Equipment
            </button>
          </div>
        ) : null}
      </section>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search equipment..."
            className="rounded-xl border border-slate-300 px-4 py-3 text-xl text-slate-700 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setCategoryFilter(category)}
                className={
                  categoryFilter === category
                    ? "rounded-xl bg-orange-500 px-4 py-2 text-lg font-semibold text-white"
                    : "rounded-xl border border-slate-300 px-4 py-2 text-lg font-semibold text-slate-600 hover:bg-slate-50"
                }
              >
                {category === "ALL" ? "All" : category}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleItems.map((item) => {
          const ratio = availabilityRatio(item);
          const quality = qualityLabel(item);

          return (
            <article key={item.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" style={{height: '470px'}}>
              <div className="relative h-56 overflow-hidden bg-slate-100">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-linear-to-br from-slate-200 to-slate-300 text-2xl font-bold text-slate-500">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-sm font-semibold text-white">{item.category}</span>
                <span
                  className={
                    item.status === "AVAILABLE"
                      ? "absolute right-3 top-3 rounded-full bg-emerald-500 px-3 py-1 text-sm font-semibold text-white"
                      : item.status === "OUT_OF_STOCK"
                        ? "absolute right-3 top-3 rounded-full bg-amber-500 px-3 py-1 text-sm font-semibold text-white"
                        : "absolute right-3 top-3 rounded-full bg-slate-600 px-3 py-1 text-sm font-semibold text-white"
                  }
                >
                  {item.status === "OUT_OF_STOCK" ? "Out of Stock" : item.status === "AVAILABLE" ? "Available" : "Maintenance"}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="line-clamp-1 text-3xl font-bold leading-tight text-slate-900">{item.name}</h2>
                  <span className={`shrink-0 rounded-lg px-3 py-1 text-sm font-semibold ${quality.cls}`}>{quality.label}</span>
                </div>

                <p className="line-clamp-2 min-h-14 text-xl leading-tight text-slate-500">{item.description ?? "No description available."}</p>

                <div>
                  <div className="mb-1 flex items-center justify-between text-lg text-slate-600">
                    <span>Availability</span>
                    <span>{item.availableQuantity}/{item.quantity}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div
                      className={
                        ratio >= 80
                          ? "h-full rounded-full bg-emerald-500"
                          : ratio >= 45
                            ? "h-full rounded-full bg-orange-400"
                            : "h-full rounded-full bg-rose-500"
                      }
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="rounded-lg bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-200"
                    >
                      Delete
                    </button>
                  ) : null}

                  {!isAdmin ? (
                    <button
                      type="button"
                      disabled
                      title="Equipment is managed by admin. Check My Assignments to see what's assigned to you."
                      className="cursor-not-allowed rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-500"
                    >
                      Assigned by Admin
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {visibleItems.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-lg text-slate-500">No equipment found for the current filter.</p>
      ) : null}

      {showAddModal && isAdmin ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-slate-900">Add Equipment</h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">
                Close
              </button>
            </div>

            <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-2">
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
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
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
              <select
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as typeof initialForm.status })}
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>

              <button className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white hover:bg-orange-400 md:col-span-2">
                Save Equipment
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
