import * as functions from "firebase-functions";
import { writeActivity, getUserName } from "./shared";

// ── onNoteCreate ──────────────────────────────────────────────────────────────
// Triggered when a note is added to leads/{leadId}/notes/{noteId}.
// Writes an activity event on the parent lead's activity subcollection.
export const onNoteCreate = functions.firestore
  .document("leads/{leadId}/notes/{noteId}")
  .onCreate(async (snap, context) => {
    const data = snap.data();
    const leadId = context.params.leadId;
    const authorUid = data.authorUid as string | null ?? null;
    const authorName = data.authorName as string | null ??
      (authorUid ? await getUserName(authorUid) : null);

    await writeActivity({
      leadId,
      action: "note_created",
      meta: { noteId: context.params.noteId },
      actorUid: authorUid,
      actorName: authorName,
    });

    functions.logger.info(
      `[onNoteCreate] Activity logged for note ${context.params.noteId} on lead ${leadId}`
    );
  });
