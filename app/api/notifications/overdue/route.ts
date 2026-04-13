import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }
  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const { data: overdueItems, error } = await supabaseAdmin
    .from("BorrowRequest")
    .select("id, userId, equipmentId, returnDate")
    .eq("status", "APPROVED")
    .lt("returnDate", new Date().toISOString());

  if (error) {
    return fail(error.message || "Database unavailable", 503);
  }

  const userIds = Array.from(new Set((overdueItems ?? []).map((item) => item.userId)));
  const equipmentIds = Array.from(new Set((overdueItems ?? []).map((item) => item.equipmentId)));

  const [{ data: users }, { data: equipment }] = await Promise.all([
    supabaseAdmin.from("User").select("id, fullName, email").in("id", userIds),
    supabaseAdmin.from("Equipment").select("id, name").in("id", equipmentIds),
  ]);

  const usersById = new Map((users ?? []).map((user) => [user.id, user]));
  const equipmentById = new Map((equipment ?? []).map((item) => [item.id, item]));

  // Placeholder notification workflow; integrate your preferred provider here.
  const notifications = (overdueItems ?? []).map((item) => ({
    to: usersById.get(item.userId)?.email ?? "unknown@example.com",
    message: `Overdue alert: ${equipmentById.get(item.equipmentId)?.name ?? "Unknown equipment"} should have been returned on ${new Date(item.returnDate).toDateString()}.`,
  }));

  return ok({
    message: "Notification payload generated. Connect this endpoint to SMTP/SMS provider.",
    count: notifications.length,
    notifications,
  });
}
