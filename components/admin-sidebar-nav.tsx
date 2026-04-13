"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/equipment", label: "Equipment", icon: "🎯" },
  { href: "/borrow", label: "Borrow", icon: "📦" },
  { href: "/assign", label: "Assign", icon: "👤" },
  { href: "/history", label: "History", icon: "📜" },
  { href: "/users", label: "Users", icon: "👥" },
  { href: "/admin", label: "Admin Panel", icon: "⚙️" },
] as const;

export function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-8">
      <div className="space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200 ${
                isActive
                  ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/25"
                  : "text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="text-2xl transition-transform group-hover:scale-110">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
              {isActive && (
                <div className="ml-auto h-2 w-2 rounded-full bg-white shadow-sm" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
