import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/session";
import Link from "next/link";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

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
            {user.role === "ADMIN" ? (
              <Link className="rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800" href="/admin">
                Admin
              </Link>
            ) : null}
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
