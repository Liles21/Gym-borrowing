import { AdminSidebarNav } from "@/components/admin-sidebar-nav";
import { AdminProfileMenu } from "@/components/admin-profile-menu";
import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/session";
import Link from "next/link";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  if (isAdmin) {
    const initial = user.fullName?.charAt(0)?.toUpperCase() || "A";

    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 p-6 lg:border-r lg:border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-lg font-black text-white shadow-xl shadow-orange-500/30">
              GS
            </div>
            <div>
              <p className="text-xl font-bold leading-none text-white tracking-tight">GymTrack</p>
              <p className="text-xs font-medium text-slate-400 mt-0.5">Equipment Management</p>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-xl bg-white/5 p-3 border border-white/10 backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 font-bold text-white shadow-md">
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white text-sm truncate">{user.fullName}</p>
              <span className="inline-flex rounded-full bg-orange-500/20 px-2 py-0.5 text-[10px] font-semibold text-orange-300 uppercase tracking-wide">Admin</span>
            </div>
          </div>

          <AdminSidebarNav />

          <div className="mt-auto pt-8">
            <div className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
              <div className="flex items-center gap-2 text-slate-400">
                <span className="text-sm">⚡</span>
                <p className="text-xs font-medium">Admin Dashboard</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex items-center justify-end gap-3 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm px-6 py-4 sm:px-8 shadow-sm">
            <button className="rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 transition-colors" aria-label="Notifications" suppressHydrationWarning>
              <span className="text-lg">🔔</span>
            </button>
            <AdminProfileMenu fullName={user.fullName} />
          </header>
          <main className="mx-auto w-full max-w-7xl px-6 py-8 sm:px-8">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-lg font-black tracking-tight text-slate-900">Sport Equipment Borrowing</p>
            <p className="text-xs text-slate-500">{user.fullName} • {user.role}</p>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100" href="/dashboard">
              Dashboard
            </Link>
            <Link className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100" href="/equipment">
              Equipment
            </Link>
            <Link className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100" href="/borrow">
              Borrow
            </Link>
            <Link className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100" href="/history">
              History
            </Link>
            <Link className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100" href="/users">
              Users
            </Link>
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
