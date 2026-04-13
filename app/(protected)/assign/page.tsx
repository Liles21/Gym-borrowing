import { EquipmentAssignmentPanel } from "@/components/equipment-assignment-panel";
import { requireAdmin } from "@/lib/session";

export default async function AssignPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">Admin Fill-Up</p>
        <h1 className="mt-1 text-3xl font-black text-slate-900">Assign equipment to a customer</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Choose the customer, equipment, quantity, and dates. The customer does not submit this form.
        </p>
      </section>

      <EquipmentAssignmentPanel />
    </div>
  );
}