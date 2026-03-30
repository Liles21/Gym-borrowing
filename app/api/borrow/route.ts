import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { borrowSchema } from "@/lib/validators";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  const where = auth.role === "ADMIN" ? {} : { userId: auth.userId };

  try {
    const requests = await db.borrowRequest.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        equipment: true,
        approvedBy: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok({ requests });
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

  const body = await req.json();
  const parsed = borrowSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const { equipmentId, quantity, borrowDate, returnDate } = parsed.data;

  try {
    const equipment = await db.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipment) {
      return fail("Equipment not found", 404);
    }

    if (equipment.status !== "AVAILABLE" || equipment.availableQuantity < quantity) {
      return fail("Equipment unavailable for requested quantity", 400);
    }

    const created = await db.borrowRequest.create({
      data: {
        userId: auth.userId,
        equipmentId,
        quantity,
        borrowDate: new Date(borrowDate),
        returnDate: new Date(returnDate),
        status: "PENDING",
        overdueFlag: false,
      },
      include: {
        equipment: true,
      },
    });

    return ok({ request: created }, 201);
  } catch {
    return fail("Database unavailable. Cannot submit borrow request right now.", 503);
  }
}
