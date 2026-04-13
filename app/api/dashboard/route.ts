import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  try {
    const nowIso = new Date().toISOString();

    await supabaseAdmin
      .from("BorrowRequest")
      .update({ overdueFlag: true })
      .eq("status", "APPROVED")
      .eq("overdueFlag", false)
      .lt("returnDate", nowIso);

    const [equipmentResult, requestResult, usersResult] = await Promise.all([
      supabaseAdmin.from("Equipment").select("id, name, category, availableQuantity"),
      supabaseAdmin.from("BorrowRequest").select("id, userId, equipmentId, quantity, borrowDate, returnDate, status, overdueFlag, createdAt"),
      supabaseAdmin.from("User").select("id, fullName, email"),
    ]);

    if (equipmentResult.error || requestResult.error || usersResult.error) {
      throw new Error("Failed to load dashboard data");
    }

    const equipment = equipmentResult.data ?? [];
    const requests = requestResult.data ?? [];
    const users = usersResult.data ?? [];

    const equipmentById = new Map(equipment.map((item) => [item.id, item]));
    const usersById = new Map(users.map((user) => [user.id, user]));

    const totalEquipment = equipment.length;
    const borrowedItems = requests.filter((request) => request.status === "APPROVED").length;
    const availableItems = equipment.reduce((sum, item) => sum + (item.availableQuantity ?? 0), 0);
    const overdueRequests = requests.filter((request) => request.status === "APPROVED" && request.overdueFlag);
    const overdueItems = overdueRequests.length;

    const mostBorrowedMap = new Map<string, number>();
    const usageMap = new Map<string, number>();

    for (const request of requests) {
      if (request.status === "APPROVED" || request.status === "RETURNED") {
        mostBorrowedMap.set(request.equipmentId, (mostBorrowedMap.get(request.equipmentId) ?? 0) + 1);
      }

      if (auth.role === "ADMIN" || request.userId === auth.userId) {
        usageMap.set(request.userId, (usageMap.get(request.userId) ?? 0) + 1);
      }
    }

    const mostBorrowedEquipment = Array.from(mostBorrowedMap.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5)
      .map(([equipmentId, borrowCount]) => ({
        equipmentId,
        borrowCount,
        equipment: equipmentById.get(equipmentId) ?? null,
      }));

    const usagePerUser = Array.from(usageMap.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, auth.role === "ADMIN" ? 5 : 10)
      .map(([userId, usageCount]) => ({
        userId,
        usageCount,
        user: usersById.get(userId) ?? null,
      }));

    const overdueList = overdueRequests.slice(0, 10).map((request) => ({
      id: request.id,
      returnDate: request.returnDate,
      user: usersById.get(request.userId) ?? { fullName: "Unknown user", email: "Unknown email" },
      equipment: equipmentById.get(request.equipmentId) ?? { name: "Unknown equipment" },
    }));

    return ok({
      totals: {
        totalEquipment,
        borrowedItems,
        availableItems,
        overdueItems,
      },
      mostBorrowedEquipment,
      usagePerUser,
      overdueList,
    });
  } catch {
    return ok({
      totals: {
        totalEquipment: 0,
        borrowedItems: 0,
        availableItems: 0,
        overdueItems: 0,
      },
      mostBorrowedEquipment: [],
      usagePerUser: [],
      overdueList: [],
      warning: "Database unavailable. Showing empty dashboard.",
    });
  }
}
