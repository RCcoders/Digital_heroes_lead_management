import { NextRequest, NextResponse } from "next/server";
import { createLeadSchema } from "@/lib/validation";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// POST /api/leads/create
// Public endpoint — no authentication required.
// Validates input with Zod (deliberately excludes status and assignedToUid).
// Writes to Firestore via the Admin SDK, which bypasses the security rules'
// public-write path but is equally safe because we enforce the same field
// restrictions in code here.
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  if (!json) {
    return NextResponse.json({ error: "Request body is required" }, { status: 400 });
  }

  const parsed = createLeadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, company, message } = parsed.data;

  try {
    const db = getAdminDb();
    const leadsCollection = db.collection("leads");

    // Write ONLY the public-safe fields — no status, no assignedToUid
    const docRef = await leadsCollection.add({
      name,
      email,
      ...(company ? { company } : {}),
      ...(message ? { message } : {}),
      status: "new",          // Server sets the initial status
      assignedToUid: null,    // Server sets the initial assignment
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ id: docRef.id }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/leads/create]", err);
    return NextResponse.json(
      { error: "Failed to create lead. Please try again." },
      { status: 500 }
    );
  }
}
