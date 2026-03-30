import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const tokenSecret = process.env.JWT_SECRET ?? "fallback-secret-change-me";
const secretKey = new TextEncoder().encode(tokenSecret);

export const TOKEN_COOKIE = "gym_auth_token";

export type AuthTokenPayload = {
  userId: string;
  email: string;
  role: "ADMIN" | "BORROWER";
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signToken(payload: AuthTokenPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

export async function verifyToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);

    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role: payload.role as "ADMIN" | "BORROWER",
    };
  } catch {
    return null;
  }
}

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthFromRequest(req: NextRequest): Promise<AuthTokenPayload | null> {
  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) {
    return null;
  }

  return verifyToken(token);
}

export async function getAuthFromServerComponent(): Promise<AuthTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifyToken(token);
}
