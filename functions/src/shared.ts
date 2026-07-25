import * as admin from "firebase-admin";

// Initialize once, reuse across all functions in the same cold-start instance
if (admin.apps.length === 0) {
  admin.initializeApp();
}

export { admin };

// ── Helper: write an activity event ──────────────────────────────────────────
// Centralizes the activity log write so all triggers use the same shape.
export async function writeActivity(params: {
  leadId: string;
  action: string;
  meta?: Record<string, unknown>;
  actorUid?: string | null;
  actorName?: string | null;
}): Promise<void> {
  const db = admin.firestore();
  await db
    .collection("leads")
    .doc(params.leadId)
    .collection("activity")
    .add({
      action: params.action,
      meta: params.meta ?? {},
      actorUid: params.actorUid ?? null,
      actorName: params.actorName ?? null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
}

// ── Helper: get a user's display name from Firestore ─────────────────────────
export async function getUserName(uid: string | null | undefined): Promise<string | null> {
  if (!uid) return null;
  try {
    const db = admin.firestore();
    const doc = await db.collection("users").doc(uid).get();
    return (doc.data()?.name as string) ?? null;
  } catch {
    return null;
  }
}
