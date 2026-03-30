import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { hashPassword, setAuthCookie, signToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const { email, fullName, password, role } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return fail("Email already registered", 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await db.user.create({
    data: {
      email,
      fullName,
      passwordHash,
      role,
    },
  });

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
