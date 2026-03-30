import { AdminPanel } from "@/components/admin-panel";
import { requireAdmin } from "@/lib/session";

export default async function AdminPage() {
  await requireAdmin();
  return <AdminPanel />;
}
