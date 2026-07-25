// Server-side auth helpers for API routes.
// These replace the old permissions.ts (NextAuth-based) with Firebase Admin SDK equivalents.

import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
    this.name = "AuthError";
  }
}

export interface DecodedUser {
  uid: string;
  email: string | null;
  role: "admin" | "member";
}

/**
 * Extracts and verifies the Firebase ID token from the Authorization header.
 * Throws AuthError 401 if missing or invalid.
 * Throws AuthError 403 if no role custom claim is set (user not yet provisioned).
 */
export async function requireAuth(req: NextRequest): Promise<DecodedUser> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new AuthError("Missing or malformed Authorization header", 401);
  }

  const token = authHeader.slice(7);

  try {
    const decoded = await getAdminAuth().verifyIdToken(token, true);
    const role = decoded.role as "admin" | "member" | undefined;

    if (!role || (role !== "admin" && role !== "member")) {
      throw new AuthError(
        "Your account is not yet provisioned. Contact an admin.",
        403
      );
    }

    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      role,
    };
  } catch (err) {
    if (err instanceof AuthError) throw err;
    throw new AuthError("Invalid or expired authentication token", 401);
  }
}

/**
 * Like requireAuth but also enforces the admin role.
 * Throws 403 if the user is a member.
 */
export async function requireAdmin(req: NextRequest): Promise<DecodedUser> {
  const user = await requireAuth(req);
  if (user.role !== "admin") {
    throw new AuthError("Admin privileges required", 403);
  }
  return user;
}

/**
 * Converts an AuthError (or any error) into a NextResponse.
 * Use at the top of every API route catch block.
 */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[API error]", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
