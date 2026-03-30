import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  try {
    const user = await db.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return fail("User not found", 404);
    }

    return ok({ user });
  } catch {
    return ok({
      user: {
        id: auth.userId,
        fullName: auth.role === "ADMIN" ? "Admin Gym" : "Gym Member",
        email: auth.email,
        role: auth.role,
        createdAt: new Date().toISOString(),
      },
    });
  }
}
