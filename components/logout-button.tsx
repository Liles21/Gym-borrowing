"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({ variant = "borrower" }: { variant?: "admin" | "borrower" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await fetch("/api/auth/logout", {
      method: "POST",
    });
    setLoading(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className={
        variant === "admin"
          ? "w-full rounded-xl border border-slate-700 px-3 py-2.5 text-left text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white"
          : "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
      }
      disabled={loading}
    >
      {loading ? "Signing out..." : "Logout"}
    </button>
  );
}
