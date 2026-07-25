import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toErrorResponse } from "@/lib/auth-helpers";
import { getAdminDb } from "@/lib/firebase-admin";
import { createNoteSchema } from "@/lib/validation";

// POST /api/leads/[id]/notes
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req);
    const json = await req.json().catch(() => null);
    const parsed = createNoteSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const leadRef = db.collection("leads").doc(params.id);
    const leadSnap = await leadRef.get();

    if (!leadSnap.exists) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const leadData = leadSnap.data()!;

    // Members cannot add notes to leads assigned to other users
    if (
      user.role === "member" &&
      leadData.assignedToUid !== null &&
      leadData.assignedToUid !== user.uid
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { FieldValue } = await import("firebase-admin/firestore");
    const noteRef = await leadRef.collection("notes").add({
      body: parsed.data.body,
      authorUid: user.uid,
      authorName: user.email ?? "Team member",
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ id: noteRef.id }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

// GET /api/leads/[id]/notes
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req);
    const db = getAdminDb();
    const notesSnap = await db
      .collection("leads")
      .doc(params.id)
      .collection("notes")
      .orderBy("createdAt", "desc")
      .get();

    const notes = notesSnap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? null,
    }));

    return NextResponse.json(notes);
  } catch (err) {
    return toErrorResponse(err);
  }
}
