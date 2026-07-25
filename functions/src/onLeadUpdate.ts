import * as functions from "firebase-functions";
import { writeActivity, getUserName } from "./shared";

// ── onLeadUpdate ──────────────────────────────────────────────────────────────
// Triggered on every update to a lead document.
// Diffs the old and new data to determine what changed, then writes
// one or more activity events. Server-side, so the trail is tamper-proof.
export const onLeadUpdate = functions.firestore
  .document("leads/{leadId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const leadId = context.params.leadId;

    const actorUid = after.updatedByUid as string | undefined ?? null;
    const actorName = actorUid ? await getUserName(actorUid) : null;

    const writes: Promise<void>[] = [];

    // ── Status changed ───────────────────────────────────────────────────────
    if (before.status !== after.status) {
      writes.push(
        writeActivity({
          leadId,
          action: "status_changed",
          meta: { from: before.status, to: after.status },
          actorUid,
          actorName,
        })
      );
    }

    // ── Assignment changed ────────────────────────────────────────────────────
    if (before.assignedToUid !== after.assignedToUid) {
      const toName = after.assignedToUid
        ? await getUserName(after.assignedToUid)
        : null;
      writes.push(
        writeActivity({
          leadId,
          action: "assignment_changed",
          meta: {
            from: before.assignedToUid ?? null,
            to: after.assignedToUid ?? null,
            toName,
          },
          actorUid,
          actorName,
        })
      );
    }

    if (writes.length > 0) {
      await Promise.all(writes);
      functions.logger.info(
        `[onLeadUpdate] Logged ${writes.length} activity event(s) for lead ${leadId}`
      );
    }
  });
