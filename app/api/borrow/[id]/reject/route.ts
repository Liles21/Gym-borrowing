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
  const body = await req.json().catch(() => ({}));
  const rejectionReason = typeof body.rejectionReason === "string" ? body.rejectionReason : null;

  const { data: request, error: requestError } = await supabaseAdmin.from("BorrowRequest").select("*").eq("id", id).maybeSingle();

  if (requestError) {
    return fail(requestError.message || "Failed to load request", 503);
  }

  if (!request) {
    return fail("Request not found", 404);
  }

  if (request.status !== "PENDING") {
    return fail("Only pending requests can be rejected", 400);
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from("BorrowRequest")
    .update({
      status: "REJECTED",
      approvedById: auth.userId,
      approvedAt: new Date().toISOString(),
      rejectionReason,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    return fail(updateError.message || "Failed to reject request", 503);
  }

  return ok({ request: updated });
}
