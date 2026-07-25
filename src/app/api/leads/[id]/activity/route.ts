import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toErrorResponse } from "@/lib/auth-helpers";
import { getAdminDb } from "@/lib/firebase-admin";

// GET /api/leads/[id]/activity
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth(req);
    const db = getAdminDb();
    const activitySnap = await db
      .collection("leads")
      .doc(params.id)
      .collection("activity")
      .orderBy("createdAt", "desc")
      .get();

    const events = activitySnap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? null,
    }));

    return NextResponse.json(events);
  } catch (err) {
    return toErrorResponse(err);
  }
}
