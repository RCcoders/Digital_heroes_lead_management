"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/types";
import clsx from "clsx";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Leads",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    adminOnly: false,
  },
];

const ADMIN_ITEMS = [
  {
    href: "/dashboard/admin/users",
    label: "Team",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

export default function DashboardNav({ user }: { user: AuthUser }) {
  const pathname = usePathname();
  const { signOut } = useAuth();

  const isAdmin = user.role === "admin";
  const initials = user.displayName
    ? user.displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : (user.email?.[0] ?? "?").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2 group">
              <div className="w-7 h-7 rounded-md bg-ink flex items-center justify-center group-hover:bg-sage-dark transition-colors duration-200">
                <div className="w-2.5 h-2.5 rounded-full bg-sage-DEFAULT" />
              </div>
              <span className="font-semibold text-ink tracking-tight text-sm">Pulse</span>
            </Link>

            {/* Navigation links */}
            <nav className="hidden sm:flex items-center gap-1" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "nav-item text-sm",
                    pathname === item.href && "active"
                  )}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
              {isAdmin &&
                ADMIN_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={clsx(
                      "nav-item text-sm",
                      pathname === item.href && "active"
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}
            </nav>
          </div>

          {/* Right side — user + actions */}
          <div className="flex items-center gap-3">
            {/* Role badge */}
            <span
              className={clsx(
                "hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                isAdmin
                  ? "bg-ink text-white"
                  : "bg-sage-light text-sage-dark"
              )}
            >
              {isAdmin ? "Admin" : "Member"}
            </span>

            {/* User avatar */}
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full bg-sage-light flex items-center justify-center text-xs font-semibold text-sage-dark"
                title={user.displayName ?? user.email ?? ""}
              >
                {initials}
              </div>
              <span className="hidden md:block text-sm text-slate-DEFAULT truncate max-w-[140px]">
                {user.displayName ?? user.email}
              </span>
            </div>

            {/* Sign out */}
            <button
              onClick={signOut}
              id="nav-signout"
              className="btn-ghost text-sm py-1.5 px-2.5"
              title="Sign out"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="sr-only sm:not-sr-only">Sign out</span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="sm:hidden flex items-center gap-1 pb-2 overflow-x-auto" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "nav-item text-sm whitespace-nowrap",
                pathname === item.href && "active"
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
          {isAdmin &&
            ADMIN_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "nav-item text-sm whitespace-nowrap",
                  pathname === item.href && "active"
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}
