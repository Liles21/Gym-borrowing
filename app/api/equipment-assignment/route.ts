import { requireAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { z } from "zod";

function isDatabaseConfigured(): boolean {
  const databaseUrl = (process.env.DATABASE_URL ?? "").trim();
  return (
    databaseUrl.length > 0 &&
    !databaseUrl.includes("YOUR_DB_PASSWORD") &&
    !databaseUrl.includes("[YOUR-PASSWORD]") &&
    !databaseUrl.includes("[YOUR-PROJECT-REF]") &&
    !databaseUrl.includes("YOUR_SUPABASE_DB_PASSWORD") &&
    !databaseUrl.includes("YOUR_PROJECT_REF")
  );
}

const createAssignmentSchema = z.object({
  userId: z.string().min(1),
  equipmentId: z.string().min(1),
  quantity: z.number().int().min(1),
  borrowDate: z.string().datetime(),
  returnDate: z.string().datetime(),
});

export async function GET() {
  await requireAdmin();

  if (!isDatabaseConfigured()) {
    return Response.json({ assignments: [] });
  }

  const assignments = await db.borrowRequest.findMany({
    where: {
      status: {
        in: ["APPROVED", "RETURNED"],
      },
    },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      equipment: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, fullName: true } },
    },
    orderBy: { borrowDate: "desc" },
  });

  return Response.json({ assignments });
}

export async function POST(request: Request) {
  await requireAdmin();

  if (!isDatabaseConfigured()) {
    return Response.json(
      { error: "Database is not configured. Update DATABASE_URL in .env." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const payload = createAssignmentSchema.parse(body);

    // Check equipment availability
    const equipment = await db.equipment.findUnique({
      where: { id: payload.equipmentId },
    });

    if (!equipment) {
      return Response.json({ error: "Equipment not found" }, { status: 404 });
    }

    if (equipment.availableQuantity < payload.quantity) {
      return Response.json(
        { error: `Not enough items. Only ${equipment.availableQuantity} available` },
        { status: 400 }
      );
    }

    // Get current admin (from session)
    const adminRes = await fetch("http://localhost:3000/api/auth/me", {
      headers: request.headers,
    });

    if (!adminRes.ok) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminData = (await adminRes.json()) as { user: { id: string } };

    // Create assignment (goes straight to APPROVED, no PENDING)
    const assignment = await db.borrowRequest.create({
      data: {
        userId: payload.userId,
        equipmentId: payload.equipmentId,
        quantity: payload.quantity,
        borrowDate: new Date(payload.borrowDate),
        returnDate: new Date(payload.returnDate),
        status: "APPROVED",
        approvedById: adminData.user.id,
        approvedAt: new Date(),
      },
      include: {
        user: { select: { fullName: true, email: true } },
        equipment: { select: { name: true } },
      },
    });

    // Decrement available quantity
    await db.equipment.update({
      where: { id: payload.equipmentId },
      data: {
        availableQuantity: {
          decrement: payload.quantity,
        },
        status:
          equipment.availableQuantity - payload.quantity <= 0
            ? "OUT_OF_STOCK"
            : "AVAILABLE",
      },
    });

    return Response.json(
      {
        assignment,
        message: `Equipment assigned to ${assignment.user.fullName}`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create assignment" }, { status: 500 });
  }
}
