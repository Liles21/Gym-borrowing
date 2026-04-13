import { fail, ok } from "@/lib/http";
import { setAuthCookie, signToken, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    const { email, password } = parsed.data;
    const fallbackAdminEmail = process.env.FALLBACK_ADMIN_EMAIL ?? "admingym@gmail.com";
    const fallbackAdminPassword = process.env.FALLBACK_ADMIN_PASSWORD ?? "admingym";
    const fallbackAdminName = process.env.FALLBACK_ADMIN_NAME ?? "Admin Gym";

    const canUseFallback =
      email.toLowerCase() === fallbackAdminEmail.toLowerCase() && password === fallbackAdminPassword;

    const databaseUrl = (process.env.DATABASE_URL ?? "").trim();
    const dbNotConfigured =
      databaseUrl.length === 0 ||
      databaseUrl.includes("YOUR_DB_PASSWORD") ||
      databaseUrl.includes("[YOUR-PASSWORD]") ||
      databaseUrl.includes("[YOUR-PROJECT-REF]") ||
      databaseUrl.includes("YOUR_SUPABASE_DB_PASSWORD") ||
      databaseUrl.includes("YOUR_PROJECT_REF");

    if (dbNotConfigured) {
      if (canUseFallback) {
        const token = await signToken({
          userId: "local-admin",
          email: fallbackAdminEmail,
          role: "ADMIN",
        });

        const response = ok({
          message: "Logged in with fallback admin account",
          user: {
            id: "local-admin",
            email: fallbackAdminEmail,
            fullName: fallbackAdminName,
            role: "ADMIN",
          },
        });

        setAuthCookie(response, token);
        return response;
      }

      return fail("Database is not configured. Update DATABASE_URL in .env.", 500);
    }

    const { data: user, error } = await supabaseAdmin.from("User").select("*").eq("email", email).maybeSingle();

    if (error) {
      if (canUseFallback) {
        const token = await signToken({
          userId: "local-admin",
          email: fallbackAdminEmail,
          role: "ADMIN",
        });

        const response = ok({
          message: "Logged in with fallback admin account",
          user: {
            id: "local-admin",
            email: fallbackAdminEmail,
            fullName: fallbackAdminName,
            role: "ADMIN",
          },
        });

        setAuthCookie(response, token);
        return response;
      }

      return fail(error.message || "Login failed. Check database connection and try again.", 500);
    }

    if (!user) {
      if (canUseFallback) {
        const token = await signToken({
          userId: "local-admin",
          email: fallbackAdminEmail,
          role: "ADMIN",
        });

        const response = ok({
          message: "Logged in with fallback admin account",
          user: {
            id: "local-admin",
            email: fallbackAdminEmail,
            fullName: fallbackAdminName,
            role: "ADMIN",
          },
        });

        setAuthCookie(response, token);
        return response;
      }

      return fail("Invalid email or password", 401);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return fail("Invalid email or password", 401);
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const response = ok({
      message: "Logged in",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });

    setAuthCookie(response, token);
    return response;
  } catch {
    return fail("Login failed. Check database connection and try again.", 500);
  }
}
