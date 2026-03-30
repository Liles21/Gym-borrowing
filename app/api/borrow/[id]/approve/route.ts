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

  const request = await db.borrowRequest.findUnique({
    where: { id },
    include: { equipment: true },
  });

  if (!request) {
    return fail("Request not found", 404);
  }

  if (request.status !== "PENDING") {
    return fail("Only pending requests can be approved", 400);
  }

  if (request.equipment.availableQuantity < request.quantity || request.equipment.status !== "AVAILABLE") {
    return fail("Equipment is no longer available", 400);
  }

  const result = await db.borrowRequest.update({
    where: { id },
    data: {
      status: "APPROVED",
      approvedById: auth.userId,
      approvedAt: new Date(),
    },
  });

  const updatedEquipment = await db.equipment.update({
    where: { id: request.equipmentId },
    data: {
      availableQuantity: {
        decrement: request.quantity,
      },
    },
  });

  if (updatedEquipment.availableQuantity === 0) {
    await db.equipment.update({
      where: { id: request.equipmentId },
      data: { status: "OUT_OF_STOCK" },
    });
  }

  return ok({ request: result });
}
