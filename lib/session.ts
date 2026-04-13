import { getAuthFromServerComponent } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { redirect } from "next/navigation";

export async function getCurrentUser() {
  const auth = await getAuthFromServerComponent();
  if (!auth) {
    return null;
  }

  try {
    const { data: user } = await supabaseAdmin
      .from("User")
      .select("id, fullName, email, role")
      .eq("id", auth.userId)
      .maybeSingle();

    return user;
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
