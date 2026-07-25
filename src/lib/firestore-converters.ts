import {
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import type {
  LeadDoc,
  UserProfileDoc,
  NoteDoc,
  ActivityEventDoc,
  Lead,
  UserProfile,
  Note,
  ActivityEvent,
} from "@/types";

// ── Lead Converter ───────────────────────────────────────────────────────────
export const leadConverter: FirestoreDataConverter<Lead> = {
  toFirestore(lead: Lead): LeadDoc {
    return {
      name: lead.name,
      email: lead.email,
      ...(lead.company !== undefined && { company: lead.company }),
      ...(lead.message !== undefined && { message: lead.message }),
      status: lead.status,
      assignedToUid: lead.assignedToUid,
      createdAt: Timestamp.fromDate(lead.createdAt),
      updatedAt: Timestamp.fromDate(lead.updatedAt),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): Lead {
    const data = snapshot.data(options) as LeadDoc;
    return {
      id: snapshot.id,
      name: data.name,
      email: data.email,
      company: data.company,
      message: data.message,
      status: data.status,
      assignedToUid: data.assignedToUid ?? null,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};

// ── UserProfile Converter ────────────────────────────────────────────────────
export const userProfileConverter: FirestoreDataConverter<UserProfile> = {
  toFirestore(user: UserProfile): UserProfileDoc {
    return {
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: Timestamp.fromDate(user.createdAt),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): UserProfile {
    const data = snapshot.data(options) as UserProfileDoc;
    return {
      uid: snapshot.id,
      name: data.name,
      email: data.email,
      role: data.role,
      createdAt: data.createdAt?.toDate() ?? new Date(),
    };
  },
};

// ── Note Converter ───────────────────────────────────────────────────────────
export const noteConverter: FirestoreDataConverter<Note> = {
  toFirestore(note: Note): NoteDoc {
    return {
      body: note.body,
      authorUid: note.authorUid,
      ...(note.authorName !== undefined && { authorName: note.authorName }),
      createdAt: Timestamp.fromDate(note.createdAt),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): Note {
    const data = snapshot.data(options) as NoteDoc;
    return {
      id: snapshot.id,
      body: data.body,
      authorUid: data.authorUid,
      authorName: data.authorName,
      createdAt: data.createdAt?.toDate() ?? new Date(),
    };
  },
};

// ── ActivityEvent Converter ──────────────────────────────────────────────────
export const activityConverter: FirestoreDataConverter<ActivityEvent> = {
  toFirestore(event: ActivityEvent): ActivityEventDoc {
    return {
      action: event.action,
      meta: event.meta,
      actorUid: event.actorUid,
      ...(event.actorName !== undefined && { actorName: event.actorName }),
      createdAt: Timestamp.fromDate(event.createdAt),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): ActivityEvent {
    const data = snapshot.data(options) as ActivityEventDoc;
    return {
      id: snapshot.id,
      action: data.action,
      meta: data.meta ?? {},
      actorUid: data.actorUid ?? null,
      actorName: data.actorName,
      createdAt: data.createdAt?.toDate() ?? new Date(),
    };
  },
};

// ── New lead factory (for public form writes) ────────────────────────────────
// Returns the raw Firestore-safe object for creating a new lead.
// Excludes status and assignedToUid so the security rules accept it.
export function newLeadPayload(data: {
  name: string;
  email: string;
  company?: string;
  message?: string;
}) {
  return {
    name: data.name,
    email: data.email,
    ...(data.company ? { company: data.company } : {}),
    ...(data.message ? { message: data.message } : {}),
    // NOTE: status and assignedToUid are intentionally omitted here.
    // They are added by the server-side API route after the client submits.
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}
