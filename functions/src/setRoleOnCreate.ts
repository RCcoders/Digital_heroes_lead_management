import * as functions from "firebase-functions";
import { admin, writeActivity } from "./shared";

// ── setRoleOnCreate ───────────────────────────────────────────────────────────
// Triggered when a new Firebase Auth user is created.
// Sets the `role: "member"` custom claim by default.
// Admins can later change this via the /api/admin/set-role endpoint.
// Also creates the Firestore user profile document.
export const setRoleOnCreate = functions.auth
  .user()
  .onCreate(async (user) => {
    const db = admin.firestore();

    // Default role is "member". Only promote to admin via the API.
    const role = "member";

    try {
      // Set custom claim
      await admin.auth().setCustomUserClaims(user.uid, { role });

      // Create Firestore user profile
      await db
        .collection("users")
        .doc(user.uid)
        .set({
          name: user.displayName ?? user.email?.split("@")[0] ?? "New member",
          email: user.email ?? "",
          role,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

      functions.logger.info(
        `[setRoleOnCreate] Set role=${role} for ${user.uid} (${user.email})`
      );
    } catch (err) {
      functions.logger.error("[setRoleOnCreate] Error:", err);
    }
  });
