import { clearAuthCookie } from "@/lib/auth";
import { ok } from "@/lib/http";

export async function POST() {
  const response = ok({ message: "Logged out" });
  clearAuthCookie(response);
  return response;
}
