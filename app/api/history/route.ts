import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  const where = auth.role === "ADMIN" ? {} : { userId: auth.userId };

  try {
    const history = await db.borrowRequest.findMany({
      where,
      include: {
        equipment: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok({ history });
  } catch {
    return ok({
      history: [],
      warning: "Database unavailable. Showing empty history.",
    });
  }
}
