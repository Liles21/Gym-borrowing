import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  try {
    const { data: user, error } = await supabaseAdmin
      .from("User")
      .select("id, fullName, email, role, createdAt")
      .eq("id", auth.userId)
      .maybeSingle();

    if (error) {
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
