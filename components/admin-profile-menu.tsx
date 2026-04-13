"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type AdminProfileMenuProps = {
  fullName: string;
};

export function AdminProfileMenu({ fullName }: AdminProfileMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const initial = fullName?.charAt(0)?.toUpperCase() || "A";

  async function handleLogout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    setLoading(false);
    setOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open profile menu"
        suppressHydrationWarning
      >
        {initial}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg" role="menu">
          <div className="rounded-lg px-3 py-2">
            <p className="text-sm font-semibold text-slate-900">{fullName}</p>
            <p className="text-xs text-slate-500">Admin Staff</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100"
            role="menuitem"
          >
            <span>{loading ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
