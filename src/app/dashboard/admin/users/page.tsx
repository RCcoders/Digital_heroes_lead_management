"use client";

// Must not be statically prerendered — uses Firebase Firestore
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { userProfileConverter } from "@/lib/firestore-converters";
import { useAuth, getIdToken } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserSchema, type CreateUserInput } from "@/lib/validation";
import { format } from "date-fns";
import type { UserProfile } from "@/types";
import { NoUsersEmpty } from "@/components/EmptyState";
import { LeadTableSkeleton } from "@/components/SkeletonLoader";
import clsx from "clsx";

export default function AdminUsersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  // Redirect non-admins
  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  // Subscribe to users collection
  useEffect(() => {
    if (user?.role !== "admin") return;

    const usersRef = collection(getClientDb(), "users").withConverter(userProfileConverter);
    const q = query(usersRef, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map((d) => d.data()));
      setLoading(false);
    });
    return unsub;
  }, [user]);

  // Invite form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: "member" },
  });

  async function onInvite(data: CreateUserInput) {
    setInviteError(null);
    setInviteSuccess(null);
    const token = await getIdToken();
    if (!token) { setInviteError("Not authenticated"); return; }

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setInviteError(body.error ?? "Failed to create user");
    } else {
      setInviteSuccess(`${data.name} was added as a ${data.role}.`);
      reset();
      setShowInviteForm(false);
    }
  }

  async function handleRoleChange(uid: string, newRole: "admin" | "member") {
    const token = await getIdToken();
    if (!token) return;

    await fetch("/api/admin/set-role", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ uid, role: newRole }),
    });
  }

  if (user?.role !== "admin") return null;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Team</h1>
          <p className="text-sm text-slate-DEFAULT mt-0.5">
            Manage your team members and their roles.
          </p>
        </div>
        <button
          id="invite-member"
          onClick={() => {
            setShowInviteForm((v) => !v);
            setInviteError(null);
            setInviteSuccess(null);
          }}
          className="btn-primary text-sm"
        >
          {showInviteForm ? "Cancel" : "+ Add team member"}
        </button>
      </div>

      {/* Success banner */}
      {inviteSuccess && (
        <div className="rounded-md bg-sage-light border border-sage-muted px-4 py-3 text-sm text-sage-dark animate-fade-in">
          ✓ {inviteSuccess}
        </div>
      )}

      {/* Invite form */}
      {showInviteForm && (
        <div className="card p-6 animate-fade-in">
          <h2 className="text-base font-semibold text-ink mb-4">Add a team member</h2>
          <form onSubmit={handleSubmit(onInvite)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="invite-name" className="label">Full name</label>
                <input
                  id="invite-name"
                  type="text"
                  placeholder="Jane Smith"
                  className={clsx("input", errors.name && "input-error")}
                  {...register("name")}
                />
                {errors.name && <p className="error-text">{errors.name.message}</p>}
              </div>
              <div>
                <label htmlFor="invite-email" className="label">Email address</label>
                <input
                  id="invite-email"
                  type="email"
                  placeholder="jane@company.com"
                  className={clsx("input", errors.email && "input-error")}
                  {...register("email")}
                />
                {errors.email && <p className="error-text">{errors.email.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="invite-password" className="label">Temporary password</label>
                <input
                  id="invite-password"
                  type="password"
                  placeholder="At least 8 characters"
                  className={clsx("input", errors.password && "input-error")}
                  {...register("password")}
                />
                {errors.password && <p className="error-text">{errors.password.message}</p>}
              </div>
              <div>
                <label htmlFor="invite-role" className="label">Role</label>
                <select
                  id="invite-role"
                  className="input"
                  {...register("role")}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            {inviteError && (
              <div className="rounded-md bg-crimson-light border border-crimson-DEFAULT/20 px-4 py-3 text-sm text-crimson-DEFAULT">
                {inviteError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInviteForm(false)}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary text-sm"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Creating…
                  </>
                ) : (
                  "Create account"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users list */}
      {loading ? (
        <LeadTableSkeleton rows={4} />
      ) : users.length === 0 ? (
        <NoUsersEmpty />
      ) : (
        <div className="card divide-y divide-border">
          {/* Header */}
          <div className="hidden sm:grid grid-cols-[1fr_auto_auto] items-center gap-4 px-4 py-2.5 text-xs font-medium text-slate-400 uppercase tracking-wide">
            <span>Team member</span>
            <span className="w-24 text-center">Role</span>
            <span className="w-28 text-right">Joined</span>
          </div>

          {users.map((u) => (
            <div
              key={u.uid}
              className="flex items-center gap-4 px-4 py-3 hover:bg-fog transition-colors"
            >
              {/* Avatar */}
              <div className="w-8 h-8 rounded-full bg-sage-light flex items-center justify-center text-xs font-semibold text-sage-dark flex-shrink-0">
                {u.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">{u.name}</p>
                <p className="text-xs text-slate-DEFAULT truncate">{u.email}</p>
              </div>

              {/* Role selector */}
              <select
                value={u.role}
                onChange={(e) =>
                  handleRoleChange(u.uid, e.target.value as "admin" | "member")
                }
                disabled={u.uid === user?.uid}
                className="input text-xs py-1 w-auto"
                title={u.uid === user?.uid ? "You cannot change your own role" : "Change role"}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>

              {/* Joined date */}
              <span className="hidden sm:block text-xs text-slate-400 whitespace-nowrap">
                {format(u.createdAt, "MMM d, yyyy")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
