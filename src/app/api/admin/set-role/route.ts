import { NextRequest, NextResponse } from "next/server";
import { setRoleSchema } from "@/lib/validation";
import { requireAdmin, toErrorResponse } from "@/lib/auth-helpers";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

// POST /api/admin/set-role
// Changes a user's role by updating their Firebase Auth custom claim
// AND their Firestore profile document.
// Admin only.
export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);

    const json = await req.json().catch(() => null);
    if (!json) {
      return NextResponse.json({ error: "Request body is required" }, { status: 400 });
    }

    const parsed = setRoleSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { uid, role } = parsed.data;
    const adminAuth = getAdminAuth();
    const db = getAdminDb();

    // Update the custom claim
    await adminAuth.setCustomUserClaims(uid, { role });

    // Update the Firestore profile
    await db.collection("users").doc(uid).update({ role });

    // Revoke all existing sessions so the new claim is forced on next login
    // (optional but good for security)
    await adminAuth.revokeRefreshTokens(uid);

    return NextResponse.json({ uid, role });
  } catch (err) {
    return toErrorResponse(err);
  }
}
