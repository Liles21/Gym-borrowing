import { UserPanel } from "@/components/user-panel";
import { requireAdmin } from "@/lib/session";

export default async function UsersPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">User Management</p>
        <h1 className="mt-1 text-3xl font-black text-slate-900">User Panel</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          View and manage all registered users in the system.
        </p>
      </section>

      <UserPanel />
    </div>
  );
}
