import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { equipmentSchema } from "@/lib/validators";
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

  const exists = await db.equipment.findUnique({ where: { id } });
  if (!exists) {
    return fail("Equipment not found", 404);
  }

  const updated = await db.equipment.update({
    where: { id },
    data: {
      ...data,
      imageUrl: data.imageUrl || null,
      status: data.quantity === 0 ? "OUT_OF_STOCK" : data.status,
    },
  });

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

  const linked = await db.borrowRequest.count({
    where: {
      equipmentId: id,
      status: {
        in: ["PENDING", "APPROVED"],
      },
    },
  });

  if (linked > 0) {
    return fail("Cannot delete equipment with active borrow requests", 400);
  }

  await db.equipment.delete({ where: { id } });
  return ok({ message: "Deleted" });
}
