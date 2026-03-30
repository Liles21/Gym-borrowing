import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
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

  const request = await db.borrowRequest.findUnique({ where: { id } });
  if (!request) {
    return fail("Request not found", 404);
  }

  if (request.status !== "APPROVED") {
    return fail("Only approved items can be returned", 400);
  }

  const result = await db.borrowRequest.update({
    where: { id },
    data: {
      status: "RETURNED",
      returnedAt: new Date(),
      overdueFlag: false,
    },
  });

  const equipment = await db.equipment.update({
    where: { id: request.equipmentId },
    data: {
      availableQuantity: {
        increment: request.quantity,
      },
    },
  });

  if (equipment.availableQuantity > 0 && equipment.status === "OUT_OF_STOCK") {
    await db.equipment.update({
      where: { id: request.equipmentId },
      data: { status: "AVAILABLE" },
    });
  }

  return ok({ request: result });
}
