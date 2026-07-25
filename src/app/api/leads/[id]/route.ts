import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toErrorResponse } from "@/lib/auth-helpers";
import { getAdminDb } from "@/lib/firebase-admin";
import { updateLeadSchema } from "@/lib/validation";

// GET /api/leads/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req);
    const db = getAdminDb();
    const docRef = db.collection("leads").doc(params.id);
    const snap = await docRef.get();

    if (!snap.exists) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const data = snap.data()!;

    // Members can only access their own or unassigned leads
    if (
      user.role === "member" &&
      data.assignedToUid !== null &&
      data.assignedToUid !== user.uid
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({ id: snap.id, ...data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

// PATCH /api/leads/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req);
    const json = await req.json().catch(() => null);
    const parsed = updateLeadSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const docRef = db.collection("leads").doc(params.id);
    const snap = await docRef.get();

    if (!snap.exists) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const data = snap.data()!;

    // Members cannot update leads assigned to other users
    if (
      user.role === "member" &&
      data.assignedToUid !== null &&
      data.assignedToUid !== user.uid
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Members cannot reassign to a different user
    if (
      user.role === "member" &&
      parsed.data.assignedToUid !== undefined &&
      parsed.data.assignedToUid !== user.uid &&
      parsed.data.assignedToUid !== null
    ) {
      return NextResponse.json(
        { error: "Members can only claim a lead for themselves" },
        { status: 403 }
      );
    }

    const { FieldValue } = await import("firebase-admin/firestore");
    await docRef.update({
      ...parsed.data,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ id: params.id, ...parsed.data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
