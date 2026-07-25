// ── Shared TypeScript types ─────────────────────────────────────────────────
// All types aligned with the Firestore data model.
// Timestamps are stored as Firestore Timestamps but exposed as Date after conversion.

export type LeadStatus = "new" | "contacted" | "qualified" | "won" | "lost";
export type UserRole = "admin" | "member";

// ── Firestore document shapes (raw, with Firestore Timestamps) ───────────────
export interface LeadDoc {
  name: string;
  email: string;
  company?: string;
  message?: string;
  status: LeadStatus;
  assignedToUid: string | null;
  createdAt: import("firebase/firestore").Timestamp;
  updatedAt: import("firebase/firestore").Timestamp;
}

export interface UserProfileDoc {
  name: string;
  email: string;
  role: UserRole;
  createdAt: import("firebase/firestore").Timestamp;
}

export interface NoteDoc {
  body: string;
  authorUid: string;
  authorName?: string;
  createdAt: import("firebase/firestore").Timestamp;
}

export interface ActivityEventDoc {
  action: string;
  meta: Record<string, unknown>;
  actorUid: string | null;
  actorName?: string;
  createdAt: import("firebase/firestore").Timestamp;
}

// ── App-facing types (with id, Timestamps as Date) ──────────────────────────
export interface Lead extends Omit<LeadDoc, "createdAt" | "updatedAt"> {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  // Denormalized fields (populated client-side as needed)
  assignedToName?: string;
}

export interface UserProfile extends Omit<UserProfileDoc, "createdAt"> {
  uid: string;
  createdAt: Date;
}

export interface Note extends Omit<NoteDoc, "createdAt"> {
  id: string;
  createdAt: Date;
}

export interface ActivityEvent extends Omit<ActivityEventDoc, "createdAt"> {
  id: string;
  createdAt: Date;
}

// ── Status display metadata ──────────────────────────────────────────────────
export const STATUS_CONFIG: Record<
  LeadStatus,
  { label: string; colorClass: string; bgClass: string; dotClass: string }
> = {
  new: {
    label: "New",
    colorClass: "text-sky-700",
    bgClass: "bg-sky-light",
    dotClass: "bg-sky-DEFAULT",
  },
  contacted: {
    label: "Contacted",
    colorClass: "text-violet-700",
    bgClass: "bg-violet-light",
    dotClass: "bg-violet-DEFAULT",
  },
  qualified: {
    label: "Qualified",
    colorClass: "text-sage-dark",
    bgClass: "bg-sage-light",
    dotClass: "bg-sage-DEFAULT",
  },
  won: {
    label: "Won",
    colorClass: "text-emerald-700",
    bgClass: "bg-emerald-light",
    dotClass: "bg-emerald-DEFAULT",
  },
  lost: {
    label: "Lost",
    colorClass: "text-slate-600",
    bgClass: "bg-slate-100",
    dotClass: "bg-slate-400",
  },
};

export const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "won",
  "lost",
];

// ── API response types ───────────────────────────────────────────────────────
export interface ApiError {
  error: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// ── Auth context ─────────────────────────────────────────────────────────────
export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole | null;
}
