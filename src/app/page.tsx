"use client";

// Must not be statically prerendered — reads Firebase Auth state to redirect
export const dynamic = "force-dynamic";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

// Root page: redirect based on auth state.
// Auth loading → show spinner.
// Authenticated → /dashboard
// Not authenticated → /login
export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) {
      router.replace("/dashboard");
    } else {
      router.replace("/login");
    }
  }, [user, loading, router]);

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="flex items-center gap-3" style={{ color: "#4B5563" }}>
        <div className="w-5 h-5 rounded-full border-2 border-sage border-t-transparent animate-spin" />
        <span className="text-sm">Loading Pulse…</span>
      </div>
    </div>
  );
}
