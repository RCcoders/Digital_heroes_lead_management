"use client";

// Must not be statically prerendered — uses Firebase Firestore real-time subscriptions
export const dynamic = "force-dynamic";

import { useEffect, useState, useCallback } from "react";
import {
  doc,
  onSnapshot,
  collection,
  updateDoc,
  addDoc,
  orderBy,
  query,
  serverTimestamp,
  where,
  getDocs,
} from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import {
  leadConverter,
  noteConverter,
  activityConverter,
  userProfileConverter,
} from "@/lib/firestore-converters";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import { LeadDetailSkeleton } from "@/components/SkeletonLoader";
import { NoNotesEmpty } from "@/components/EmptyState";
import { createNoteSchema } from "@/lib/validation";
import { format, formatDistanceToNow } from "date-fns";
import type { Lead, Note, ActivityEvent, UserProfile, LeadStatus } from "@/types";
import { LEAD_STATUSES, STATUS_CONFIG } from "@/types";
import clsx from "clsx";
import Link from "next/link";

interface Props {
  params: { id: string };
}

// ── Status selector ──────────────────────────────────────────────────────────
function StatusSelector({
  current,
  onChange,
  disabled,
}: {
  current: LeadStatus;
  onChange: (s: LeadStatus) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {LEAD_STATUSES.map((status) => {
        const config = STATUS_CONFIG[status];
        const isActive = current === status;
        return (
          <button
            key={status}
            disabled={disabled || isActive}
            onClick={() => onChange(status)}
            className={clsx(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200",
              isActive
                ? `${config.bgClass} ${config.colorClass} ring-2 ring-offset-1 ring-current`
                : "bg-surface border border-border text-slate-DEFAULT hover:bg-fog disabled:cursor-not-allowed"
            )}
          >
            <span className={clsx("w-1.5 h-1.5 rounded-full", config.dotClass)} />
            {config.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Note thread item ─────────────────────────────────────────────────────────
function NoteItem({ note }: { note: Note }) {
  const initials = note.authorName
    ? note.authorName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-7 h-7 rounded-full bg-sage-light flex items-center justify-center text-xs font-semibold text-sage-dark flex-shrink-0 mt-0.5">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-sm font-medium text-ink">
            {note.authorName ?? "Team member"}
          </span>
          <span
            className="text-xs text-slate-400"
            title={format(note.createdAt, "PPpp")}
          >
            {formatDistanceToNow(note.createdAt, { addSuffix: true })}
          </span>
        </div>
        <p className="text-sm text-slate-DEFAULT whitespace-pre-wrap leading-relaxed">
          {note.body}
        </p>
      </div>
    </div>
  );
}

// ── Activity event item ───────────────────────────────────────────────────────
function ActivityItem({ event }: { event: ActivityEvent }) {
  function formatAction(action: string, meta: Record<string, unknown>): string {
    switch (action) {
      case "lead_created":
        return "Lead was created";
      case "status_changed":
        return `Status changed from ${String(meta.from ?? "?")} to ${String(meta.to ?? "?")}`;
      case "assignment_changed":
        return meta.to
          ? `Assigned to ${String(meta.toName ?? meta.to)}`
          : "Lead was unassigned";
      case "note_created":
        return "Added a note";
      default:
        return action.replace(/_/g, " ");
    }
  }

  return (
    <li className="flex items-start gap-3 text-sm">
      <div className="w-1.5 h-1.5 rounded-full bg-sage-muted mt-1.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <span className="text-slate-DEFAULT">
          {formatAction(event.action, event.meta)}
        </span>
        {event.actorName && (
          <span className="text-slate-400"> by {event.actorName}</span>
        )}
      </div>
      <span
        className="text-xs text-slate-400 whitespace-nowrap flex-shrink-0"
        title={format(event.createdAt, "PPpp")}
      >
        {formatDistanceToNow(event.createdAt, { addSuffix: true })}
      </span>
    </li>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function LeadDetailPage({ params }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const { id } = params;

  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [claimPending, setClaimPending] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";

  // ── Subscribe to lead document ─────────────────────────────────────────────
  useEffect(() => {
    const leadRef = doc(getClientDb(), "leads", id).withConverter(leadConverter);
    const unsub = onSnapshot(
      leadRef,
      (snap) => {
        if (!snap.exists()) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setLead(snap.data());
        setLoading(false);
      },
      (err) => {
        console.error("[Lead] Snapshot error:", err);
        if (err.code === "permission-denied") {
          router.replace("/dashboard");
        } else {
          setLoading(false);
        }
      }
    );
    return unsub;
  }, [id, router]);

  // ── Subscribe to notes ─────────────────────────────────────────────────────
  useEffect(() => {
    const notesRef = collection(getClientDb(), "leads", id, "notes").withConverter(noteConverter);
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setNotes(snap.docs.map((d) => d.data()));
    });
    return unsub;
  }, [id]);

  // ── Subscribe to activity ──────────────────────────────────────────────────
  useEffect(() => {
    const activityRef = collection(getClientDb(), "leads", id, "activity").withConverter(
      activityConverter
    );
    const q = query(activityRef, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setActivity(snap.docs.map((d) => d.data()));
    });
    return unsub;
  }, [id]);

  // ── Fetch users list (admin only, for assignment) ──────────────────────────
  useEffect(() => {
    if (!isAdmin) return;
    const usersRef = collection(getClientDb(), "users").withConverter(userProfileConverter);
    getDocs(usersRef).then((snap) => {
      setUsers(snap.docs.map((d) => d.data()));
    });
  }, [isAdmin]);

  // ── Change lead status ─────────────────────────────────────────────────────
  const handleStatusChange = useCallback(
    async (newStatus: LeadStatus) => {
      if (!lead || statusUpdating) return;
      setStatusUpdating(true);
      try {
        await updateDoc(doc(getClientDb(), "leads", id), {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("[Lead] Status update failed:", err);
      } finally {
        setStatusUpdating(false);
      }
    },
    [lead, id, statusUpdating]
  );

  // ── Claim unassigned lead ──────────────────────────────────────────────────
  const handleClaim = useCallback(async () => {
    if (!user || claimPending) return;
    setClaimPending(true);
    try {
      await updateDoc(doc(getClientDb(), "leads", id), {
        assignedToUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("[Lead] Claim failed:", err);
    } finally {
      setClaimPending(false);
    }
  }, [user, id, claimPending]);

  // ── Admin: reassign ────────────────────────────────────────────────────────
  const handleReassign = useCallback(
    async (uid: string | null) => {
      try {
        await updateDoc(doc(getClientDb(), "leads", id), {
          assignedToUid: uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("[Lead] Reassign failed:", err);
      }
    },
    [id]
  );

  // ── Add note ───────────────────────────────────────────────────────────────
  const handleAddNote = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setNoteError(null);
      const parsed = createNoteSchema.safeParse({ body: noteBody });
      if (!parsed.success) {
        setNoteError(parsed.error.errors[0]?.message ?? "Invalid note");
        return;
      }
      if (!user) return;

      setNoteSubmitting(true);
      try {
        const notesRef = collection(getClientDb(), "leads", id, "notes");
        await addDoc(notesRef, {
          body: noteBody.trim(),
          authorUid: user.uid,
          authorName: user.displayName ?? user.email ?? "Team member",
          createdAt: serverTimestamp(),
        });
        setNoteBody("");
      } catch (err) {
        console.error("[Lead] Note creation failed:", err);
        setNoteError("Failed to save note. Please try again.");
      } finally {
        setNoteSubmitting(false);
      }
    },
    [noteBody, user, id]
  );

  // ── Render states ──────────────────────────────────────────────────────────
  if (loading) return <LeadDetailSkeleton />;

  if (notFound) {
    return (
      <div className="text-center py-16">
        <h1 className="font-display text-2xl text-ink mb-2">Lead not found</h1>
        <p className="text-sm text-slate-DEFAULT mb-6">
          This lead doesn&apos;t exist or you don&apos;t have access to it.
        </p>
        <Link href="/dashboard" className="btn-secondary">
          ← Back to leads
        </Link>
      </div>
    );
  }

  if (!lead) return null;

  const canClaim = !lead.assignedToUid && user?.role === "member";
  const isOwn = lead.assignedToUid === user?.uid;
  const assignedUser = users.find((u) => u.uid === lead.assignedToUid);

  return (
    <div className="max-w-3xl space-y-6">
      {/* Back link */}
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-DEFAULT hover:text-ink transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back to leads
      </Link>

      {/* ── Lead header card ─────────────────────────────────────────────── */}
      <div className="card p-6 space-y-5">
        {/* Name + status */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">{lead.name}</h1>
            <p className="text-sm text-slate-DEFAULT mt-0.5">
              {lead.company && <span>{lead.company} · </span>}
              <a href={`mailto:${lead.email}`} className="hover:text-sage">
                {lead.email}
              </a>
            </p>
          </div>
          <StatusBadge status={lead.status} animate />
        </div>

        {/* Message */}
        {lead.message && (
          <div className="bg-fog rounded-lg p-4 border border-border">
            <p className="text-sm text-slate-DEFAULT leading-relaxed italic">
              &ldquo;{lead.message}&rdquo;
            </p>
          </div>
        )}

        {/* Status changer */}
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">
            Move to status
          </p>
          <StatusSelector
            current={lead.status}
            onChange={handleStatusChange}
            disabled={statusUpdating}
          />
        </div>

        {/* Assignment */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
              Assigned to
            </p>
            <p className="text-sm font-medium text-ink">
              {lead.assignedToUid
                ? assignedUser?.name ?? (isOwn ? "You" : "A team member")
                : "Unassigned"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Claim button for members */}
            {canClaim && (
              <button
                onClick={handleClaim}
                disabled={claimPending}
                id="claim-lead"
                className="btn-primary text-sm"
              >
                {claimPending ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Claiming…
                  </>
                ) : (
                  "Claim this lead"
                )}
              </button>
            )}

            {/* Admin reassign dropdown */}
            {isAdmin && (
              <select
                id="reassign-lead"
                value={lead.assignedToUid ?? ""}
                onChange={(e) => handleReassign(e.target.value || null)}
                className="input text-sm py-1.5 w-auto"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4 text-xs text-slate-400 pt-2 border-t border-border">
          <div>
            <span className="block font-medium text-slate-DEFAULT mb-0.5">Created</span>
            {format(lead.createdAt, "PPp")}
          </div>
          <div>
            <span className="block font-medium text-slate-DEFAULT mb-0.5">Last updated</span>
            {format(lead.updatedAt, "PPp")}
          </div>
        </div>
      </div>

      {/* ── Notes card ───────────────────────────────────────────────────── */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-ink mb-4">Notes</h2>

        {/* Add note form */}
        <form onSubmit={handleAddNote} className="mb-6">
          <label htmlFor="note-body" className="sr-only">Add a note</label>
          <textarea
            id="note-body"
            value={noteBody}
            onChange={(e) => {
              setNoteBody(e.target.value);
              setNoteError(null);
            }}
            placeholder="Add context, next steps, or anything useful to remember…"
            rows={3}
            className={clsx("input resize-none text-sm mb-2", noteError && "input-error")}
          />
          {noteError && <p className="error-text mb-2">{noteError}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              id="add-note"
              disabled={!noteBody.trim() || noteSubmitting}
              className="btn-primary text-sm"
            >
              {noteSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Saving…
                </>
              ) : (
                "Save note"
              )}
            </button>
          </div>
        </form>

        {/* Notes thread */}
        {notes.length === 0 ? (
          <NoNotesEmpty />
        ) : (
          <div className="space-y-5 divide-y divide-border">
            {notes.map((note) => (
              <div key={note.id} className="pt-5 first:pt-0">
                <NoteItem note={note} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Activity trail ───────────────────────────────────────────────── */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-ink mb-4">Activity</h2>
        {activity.length === 0 ? (
          <p className="text-sm text-slate-400 italic">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-3">
            {activity.map((event) => (
              <ActivityItem key={event.id} event={event} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
