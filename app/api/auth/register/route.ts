import { fail, ok } from "@/lib/http";
import { hashPassword, setAuthCookie, signToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";

function isDatabaseConfigured(): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return (
    supabaseUrl.length > 0 &&
    serviceRoleKey.length > 0 &&
    !supabaseUrl.includes("YOUR_SUPABASE_URL") &&
    !supabaseUrl.includes("[YOUR-PROJECT-REF]") &&
    !serviceRoleKey.includes("YOUR_SUPABASE_SERVICE_ROLE_KEY")
  );
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isDatabaseConfigured()) {
    return fail(
      "Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file.",
      500
    );
  }

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const { email, fullName, password } = parsed.data;

  const { data: existing, error: existingError } = await supabaseAdmin.from("User").select("id").eq("email", email).maybeSingle();

  if (existingError) {
    return fail(existingError.message || "Database unavailable. Check your Supabase configuration.", 503);
  }

  if (existing) {
    return fail("Email already registered", 409);
  }

  const passwordHash = await hashPassword(password);

  const { data: user, error } = await supabaseAdmin
    .from("User")
    .insert({
      id: randomUUID(),
      email,
      fullName,
      passwordHash,
      role: "BORROWER",
    })
    .select("id, email, fullName, role")
    .single();

  if (error) {
    return fail(error.message || "Database unavailable. Check your Supabase configuration.", 503);
  }

  const token = await signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  const response = ok({
    message: "Registered successfully",
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  }, 201);

  setAuthCookie(response, token);
  return response;
}
