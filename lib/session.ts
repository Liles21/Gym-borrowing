import { getAuthFromServerComponent } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export async function getCurrentUser() {
  const auth = await getAuthFromServerComponent();
  if (!auth) {
    return null;
  }

  try {
    return await db.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
    });
  } catch {
    return {
      id: auth.userId,
      fullName: auth.role === "ADMIN" ? "Admin Gym" : "Gym Member",
      email: auth.email,
      role: auth.role,
    };
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}
