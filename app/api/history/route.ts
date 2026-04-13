import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  const where = auth.role === "ADMIN" ? {} : { userId: auth.userId };

  try {
    const { data: history, error } = await supabaseAdmin.from("BorrowRequest").select("*").match(where).order("createdAt", { ascending: false });

    if (error) {
      return ok({ history: [], warning: "Database unavailable. Showing empty history." });
    }

    const userIds = Array.from(new Set((history ?? []).map((request) => request.userId)));
    const equipmentIds = Array.from(new Set((history ?? []).map((request) => request.equipmentId)));

    const [{ data: users }, { data: equipment }] = await Promise.all([
      supabaseAdmin.from("User").select("id, fullName, email").in("id", userIds),
      supabaseAdmin.from("Equipment").select("id, name, category, description, imageUrl, quantity, availableQuantity, status, createdAt, updatedAt").in("id", equipmentIds),
    ]);

    const usersById = new Map((users ?? []).map((user) => [user.id, user]));
    const equipmentById = new Map((equipment ?? []).map((item) => [item.id, item]));

    const enrichedHistory = (history ?? []).map((request) => ({
      ...request,
      user: usersById.get(request.userId) ?? null,
      equipment: equipmentById.get(request.equipmentId) ?? null,
    }));

    return ok({ history: enrichedHistory });
  } catch {
    return ok({
      history: [],
      warning: "Database unavailable. Showing empty history.",
    });
  }
}
