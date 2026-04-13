import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { borrowSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { randomUUID } from "crypto";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  const where = auth.role === "ADMIN" ? {} : { userId: auth.userId };

  try {
    const { data: requests, error } = await supabaseAdmin
      .from("BorrowRequest")
      .select("*")
      .match(where)
      .order("createdAt", { ascending: false });

    if (error) {
      return ok({ requests: [], warning: "Database unavailable. Showing empty borrow requests." });
    }

    const userIds = Array.from(new Set((requests ?? []).flatMap((request) => [request.userId, request.approvedById]).filter(Boolean)));
    const equipmentIds = Array.from(new Set((requests ?? []).map((request) => request.equipmentId)));

    const [{ data: users }, { data: equipment }] = await Promise.all([
      supabaseAdmin.from("User").select("id, fullName, email").in("id", userIds),
      supabaseAdmin.from("Equipment").select("id, name, category, description, imageUrl, quantity, availableQuantity, status, createdAt, updatedAt").in("id", equipmentIds),
    ]);

    const usersById = new Map((users ?? []).map((user) => [user.id, user]));
    const equipmentById = new Map((equipment ?? []).map((item) => [item.id, item]));

    const enrichedRequests = (requests ?? []).map((request) => ({
      ...request,
      user: usersById.get(request.userId) ?? null,
      equipment: equipmentById.get(request.equipmentId) ?? null,
      approvedBy: request.approvedById ? usersById.get(request.approvedById) ?? null : null,
    }));

    return ok({ requests: enrichedRequests });
  } catch {
    return ok({
      requests: [],
      warning: "Database unavailable. Showing empty borrow requests.",
    });
  }
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  // Only admins can create borrow requests
  if (auth.role !== "ADMIN") {
    return fail("Only admins can create borrow requests. Use admin assignment feature instead.", 403);
  }

  const body = await req.json();
  const parsed = borrowSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const { equipmentId, quantity, borrowDate, returnDate } = parsed.data;

  try {
    const { data: equipment, error: equipmentError } = await supabaseAdmin
      .from("Equipment")
      .select("id, name, category, description, imageUrl, quantity, availableQuantity, status, createdAt, updatedAt")
      .eq("id", equipmentId)
      .maybeSingle();

    if (equipmentError) {
      return fail(equipmentError.message || "Database unavailable", 503);
    }

    if (!equipment) {
      return fail("Equipment not found", 404);
    }

    if (equipment.status !== "AVAILABLE" || equipment.availableQuantity < quantity) {
      return fail("Equipment unavailable for requested quantity", 400);
    }

    const { data: created, error } = await supabaseAdmin
      .from("BorrowRequest")
      .insert({
        id: randomUUID(),
        userId: auth.userId,
        equipmentId,
        quantity,
        borrowDate: new Date(borrowDate).toISOString(),
        returnDate: new Date(returnDate).toISOString(),
        status: "PENDING",
        overdueFlag: false,
      })
      .select("*")
      .single();

    if (error) {
      return fail(error.message || "Database unavailable. Cannot submit borrow request right now.", 503);
    }

    return ok({ request: { ...created, equipment } }, 201);
  } catch {
    return fail("Database unavailable. Cannot submit borrow request right now.", 503);
  }
}
