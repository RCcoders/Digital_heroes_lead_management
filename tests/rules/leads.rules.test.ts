/**
 * Firestore Security Rules Tests
 *
 * These tests use @firebase/rules-unit-testing to run against the Firestore Emulator.
 *
 * PREREQUISITES:
 *   1. Install Firebase CLI: npm install -g firebase-tools
 *   2. Install rules-unit-testing: npm install --save-dev @firebase/rules-unit-testing
 *   3. Start the emulator first:
 *      firebase emulators:start --only firestore
 *   Or run all tests via:
 *      firebase emulators:exec --only firestore "npx vitest run tests/rules/"
 *
 * The test suite covers the security scenarios required by the spec:
 *   - Member cannot read another member's lead
 *   - Member cannot update a lead assigned to someone else
 *   - Member cannot set assignedToUid to a different user
 *   - Public form cannot set status on create
 *   - Public form cannot set assignedToUid on create
 *   - Admin can do all of the above
 */

import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, beforeAll, afterAll, afterEach } from "vitest";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

// ── Setup ─────────────────────────────────────────────────────────────────────
let testEnv: RulesTestEnvironment;

const PROJECT_ID = "pulse-rules-test";

// Admin token — has the admin custom claim
const ADMIN_TOKEN = { role: "admin" };
// Member token — has the member custom claim
const MEMBER_1_TOKEN = { role: "member" };
const MEMBER_2_TOKEN = { role: "member" };

const ADMIN_UID = "admin-uid";
const MEMBER_1_UID = "member-1-uid";
const MEMBER_2_UID = "member-2-uid";

beforeAll(async () => {
  const rulesPath = resolve(process.cwd(), "firestore.rules");
  const rules = readFileSync(rulesPath, "utf8");

  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: "localhost",
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

// ── Helper to seed a lead document ───────────────────────────────────────────
async function seedLead(
  leadId: string,
  overrides: Record<string, unknown> = {}
) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("leads").doc(leadId).set({
      name: "Test Lead",
      email: "test@example.com",
      company: "Acme",
      message: "Hello",
      status: "new",
      assignedToUid: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    });
  });
}

// ── PUBLIC FORM: lead create ──────────────────────────────────────────────────
describe("Public form — lead creation", () => {
  it("allows creating a lead without status or assignedToUid", async () => {
    const unauthCtx = testEnv.unauthenticatedContext();
    const leadsRef = collection(unauthCtx.firestore(), "leads");
    await assertSucceeds(
      addDoc(leadsRef, {
        name: "Jane Smith",
        email: "jane@example.com",
        company: "Acme",
        message: "Hi there",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("BLOCKS creating a lead WITH status (unauthenticated)", async () => {
    const unauthCtx = testEnv.unauthenticatedContext();
    const leadsRef = collection(unauthCtx.firestore(), "leads");
    await assertFails(
      addDoc(leadsRef, {
        name: "Jane Smith",
        email: "jane@example.com",
        status: "won", // ← not allowed
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("BLOCKS creating a lead WITH assignedToUid (unauthenticated)", async () => {
    const unauthCtx = testEnv.unauthenticatedContext();
    const leadsRef = collection(unauthCtx.firestore(), "leads");
    await assertFails(
      addDoc(leadsRef, {
        name: "Jane Smith",
        email: "jane@example.com",
        assignedToUid: MEMBER_1_UID, // ← not allowed
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });
});

// ── MEMBER: read access ───────────────────────────────────────────────────────
describe("Member — read access", () => {
  it("allows member to read their own lead", async () => {
    await seedLead("lead-1", { assignedToUid: MEMBER_1_UID });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-1");
    await assertSucceeds(getDoc(leadRef));
  });

  it("allows member to read an unassigned lead", async () => {
    await seedLead("lead-unassigned", { assignedToUid: null });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-unassigned");
    await assertSucceeds(getDoc(leadRef));
  });

  it("BLOCKS member from reading a lead assigned to another member", async () => {
    await seedLead("lead-other", { assignedToUid: MEMBER_2_UID });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-other");
    await assertFails(getDoc(leadRef));
  });
});

// ── MEMBER: update access ─────────────────────────────────────────────────────
describe("Member — update access", () => {
  it("allows member to update status on their own lead", async () => {
    await seedLead("lead-mine", { assignedToUid: MEMBER_1_UID });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-mine");
    await assertSucceeds(updateDoc(leadRef, { status: "contacted" }));
  });

  it("allows member to claim an unassigned lead (set assignedToUid to self)", async () => {
    await seedLead("lead-free", { assignedToUid: null });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-free");
    await assertSucceeds(
      updateDoc(leadRef, { assignedToUid: MEMBER_1_UID })
    );
  });

  it("BLOCKS member from updating a lead assigned to another member", async () => {
    await seedLead("lead-theirs", { assignedToUid: MEMBER_2_UID });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-theirs");
    await assertFails(updateDoc(leadRef, { status: "contacted" }));
  });

  it("BLOCKS member from setting assignedToUid to a different user", async () => {
    await seedLead("lead-mine2", { assignedToUid: MEMBER_1_UID });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-mine2");
    // Member cannot reassign to another user — only admins can do that
    await assertFails(
      updateDoc(leadRef, { assignedToUid: MEMBER_2_UID })
    );
  });

  it("BLOCKS member from claiming an unassigned lead for a different user", async () => {
    await seedLead("lead-unassigned2", { assignedToUid: null });
    const ctx = testEnv.authenticatedContext(MEMBER_1_UID, MEMBER_1_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-unassigned2");
    // Member can only claim it for themselves, they cannot assign it to someone else
    await assertFails(
      updateDoc(leadRef, { assignedToUid: MEMBER_2_UID })
    );
  });
});

// ── ADMIN: unrestricted access ────────────────────────────────────────────────
describe("Admin — unrestricted access", () => {
  it("allows admin to read any lead", async () => {
    await seedLead("lead-admin-read", { assignedToUid: MEMBER_2_UID });
    const ctx = testEnv.authenticatedContext(ADMIN_UID, ADMIN_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-admin-read");
    await assertSucceeds(getDoc(leadRef));
  });

  it("allows admin to set assignedToUid to any user", async () => {
    await seedLead("lead-admin-assign", { assignedToUid: MEMBER_1_UID });
    const ctx = testEnv.authenticatedContext(ADMIN_UID, ADMIN_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-admin-assign");
    await assertSucceeds(
      updateDoc(leadRef, { assignedToUid: MEMBER_2_UID })
    );
  });

  it("allows admin to set status on any lead", async () => {
    await seedLead("lead-admin-status", { assignedToUid: MEMBER_1_UID });
    const ctx = testEnv.authenticatedContext(ADMIN_UID, ADMIN_TOKEN);
    const leadRef = doc(ctx.firestore(), "leads", "lead-admin-status");
    await assertSucceeds(updateDoc(leadRef, { status: "won" }));
  });
});

// ── ACTIVITY: append-only server-side ────────────────────────────────────────
describe("Activity subcollection — read-only from client", () => {
  it("BLOCKS any user from writing to activity subcollection", async () => {
    await seedLead("lead-activity", {});
    const adminCtx = testEnv.authenticatedContext(ADMIN_UID, ADMIN_TOKEN);
    const activityRef = collection(
      adminCtx.firestore(),
      "leads",
      "lead-activity",
      "activity"
    );
    // Even admins cannot write activity from the client
    await assertFails(
      addDoc(activityRef, { action: "fake_event", createdAt: serverTimestamp() })
    );
  });
});
