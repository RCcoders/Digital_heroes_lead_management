"use client";

// Must not be statically prerendered — auth-guarded, reads Firebase Auth state
export const dynamic = "force-dynamic";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import DashboardNav from "@/components/DashboardNav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  // Loading state
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="flex items-center gap-3 text-slate-DEFAULT">
          <div className="w-5 h-5 rounded-full border-2 border-sage border-t-transparent animate-spin" />
          <span className="text-sm">Loading your workspace…</span>
        </div>
      </div>
    );
  }

  // Not authenticated — redirect is in-flight
  if (!user) return null;

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardNav user={user} />
      <main className="flex-1 px-4 py-8 max-w-7xl w-full mx-auto sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
