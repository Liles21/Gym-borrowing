import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { equipmentSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }
  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = equipmentSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const data = parsed.data;
  if (data.availableQuantity > data.quantity) {
    return fail("Available quantity cannot exceed total quantity", 400);
  }

  const { data: exists, error: existsError } = await supabaseAdmin
    .from("Equipment")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existsError) {
    return fail(existsError.message || "Failed to load equipment", 503);
  }

  if (!exists) {
    return fail("Equipment not found", 404);
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from("Equipment")
    .update({
      ...data,
      imageUrl: data.imageUrl || null,
      status: data.quantity === 0 ? "OUT_OF_STOCK" : data.status,
    })
    .eq("id", id)
    .select()
    .single();

  if (updateError) {
    return fail(updateError.message || "Failed to update equipment", 503);
  }

  return ok({ equipment: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }
  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const { id } = await params;

  const { count: linked, error: linkedError } = await supabaseAdmin
    .from("BorrowRequest")
    .select("id", { count: "exact", head: true })
    .eq("equipmentId", id)
    .in("status", ["PENDING", "APPROVED"]);

  if (linkedError) {
    return fail(linkedError.message || "Failed to check linked requests", 503);
  }

  if ((linked ?? 0) > 0) {
    return fail("Cannot delete equipment with active borrow requests", 400);
  }

  const { error: deleteError } = await supabaseAdmin.from("Equipment").delete().eq("id", id);

  if (deleteError) {
    return fail(deleteError.message || "Failed to delete equipment", 503);
  }

  return ok({ message: "Deleted" });
}
