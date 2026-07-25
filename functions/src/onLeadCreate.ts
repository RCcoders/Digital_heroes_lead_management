import * as functions from "firebase-functions";
import { writeActivity } from "./shared";

// ── onLeadCreate ──────────────────────────────────────────────────────────────
// Triggered when a new document is created in the `leads` collection.
// Writes an activity event. Because this runs server-side, the event cannot
// be faked or skipped by a client — every lead creation is logged.
export const onLeadCreate = functions.firestore
  .document("leads/{leadId}")
  .onCreate(async (snap, context) => {
    const data = snap.data();
    const leadId = context.params.leadId;

    await writeActivity({
      leadId,
      action: "lead_created",
      meta: {
        source: "public_form",
        name: data.name,
        email: data.email,
      },
      actorUid: null,
      actorName: null,
    });

    functions.logger.info(`[onLeadCreate] Activity logged for lead ${leadId}`);
  });
