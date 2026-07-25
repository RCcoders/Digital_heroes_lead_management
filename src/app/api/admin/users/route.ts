import { NextRequest, NextResponse } from "next/server";
import { createUserSchema } from "@/lib/validation";
import { requireAdmin, toErrorResponse } from "@/lib/auth-helpers";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// POST /api/admin/users — create a new user (admin only)
export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);

    const json = await req.json().catch(() => null);
    if (!json) {
      return NextResponse.json({ error: "Request body is required" }, { status: 400 });
    }

    const parsed = createUserSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, password, role } = parsed.data;
    const adminAuth = getAdminAuth();
    const db = getAdminDb();

    // Create the Firebase Auth user
    const userRecord = await adminAuth.createUser({
      displayName: name,
      email,
      password,
    });

    // Set the role custom claim immediately
    await adminAuth.setCustomUserClaims(userRecord.uid, { role });

    // Create the Firestore user profile document
    await db.collection("users").doc(userRecord.uid).set({
      name,
      email,
      role,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json(
      { uid: userRecord.uid, name, email, role },
      { status: 201 }
    );
  } catch (err) {
    // Firebase Auth errors
    if (
      (err as { code?: string })?.code === "auth/email-already-exists"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    return toErrorResponse(err);
  }
}

// GET /api/admin/users — list all users (admin only)
export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);

    const db = getAdminDb();
    const snapshot = await db
      .collection("users")
      .orderBy("createdAt", "desc")
      .get();

    const users = snapshot.docs.map((doc) => ({
      uid: doc.id,
      ...doc.data(),
      // Convert Firestore Timestamps to ISO strings for the response
      createdAt: doc.data().createdAt?.toDate?.()?.toISOString() ?? null,
    }));

    return NextResponse.json({ data: users });
  } catch (err) {
    return toErrorResponse(err);
  }
}
