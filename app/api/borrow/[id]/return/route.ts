import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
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

  const { data: request, error: requestError } = await supabaseAdmin.from("BorrowRequest").select("*").eq("id", id).maybeSingle();

  if (requestError) {
    return fail(requestError.message || "Failed to load request", 503);
  }

  if (!request) {
    return fail("Request not found", 404);
  }

  if (request.status !== "APPROVED") {
    return fail("Only approved items can be returned", 400);
  }

  const { data: result, error: updateError } = await supabaseAdmin
    .from("BorrowRequest")
    .update({
      status: "RETURNED",
      returnedAt: new Date().toISOString(),
      overdueFlag: false,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    return fail(updateError.message || "Failed to return request", 503);
  }

  const { data: equipment, error: equipmentError } = await supabaseAdmin
    .from("Equipment")
    .select("*")
    .eq("id", request.equipmentId)
    .maybeSingle();

  if (equipmentError) {
    return fail(equipmentError.message || "Failed to load equipment", 503);
  }

  if (!equipment) {
    return fail("Equipment not found", 404);
  }

  const updatedAvailableQuantity = (equipment.availableQuantity ?? 0) + request.quantity;

  const { error: equipmentUpdateError } = await supabaseAdmin
    .from("Equipment")
    .update({
      availableQuantity: updatedAvailableQuantity,
      status: "AVAILABLE",
    })
    .eq("id", request.equipmentId);

  if (equipmentUpdateError) {
    return fail(equipmentUpdateError.message || "Failed to update equipment", 503);
  }

  return ok({ request: result });
}
