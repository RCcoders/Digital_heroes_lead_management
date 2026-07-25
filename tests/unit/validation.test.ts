import { describe, it, expect } from "vitest";
import {
  createLeadSchema,
  updateLeadSchema,
  createNoteSchema,
  createUserSchema,
  setRoleSchema,
} from "@/lib/validation";

// ── createLeadSchema ─────────────────────────────────────────────────────────
describe("createLeadSchema — public form", () => {
  it("accepts a valid lead with all fields", () => {
    const result = createLeadSchema.safeParse({
      name: "Jane Smith",
      email: "jane@acme.com",
      company: "Acme Corp",
      message: "We need help scaling our sales team.",
    });
    expect(result.success).toBe(true);
  });

  it("accepts a lead with only required fields", () => {
    const result = createLeadSchema.safeParse({
      name: "Bob",
      email: "bob@example.com",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a lead with no name", () => {
    const result = createLeadSchema.safeParse({
      name: "",
      email: "bob@example.com",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a lead with an invalid email", () => {
    const result = createLeadSchema.safeParse({
      name: "Jane",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("does NOT include status or assignedToUid in parsed output", () => {
    // Even if someone passes them, the schema strips them (they're not defined).
    // This verifies the schema doesn't accidentally accept those fields.
    const result = createLeadSchema.safeParse({
      name: "Jane",
      email: "jane@example.com",
      status: "won",        // should be ignored / not in output
      assignedToUid: "abc", // should be ignored / not in output
    });
    // The schema uses strict field definitions — extra fields are stripped
    if (result.success) {
      expect((result.data as Record<string, unknown>).status).toBeUndefined();
      expect((result.data as Record<string, unknown>).assignedToUid).toBeUndefined();
    }
  });

  it("rejects a message that is too long", () => {
    const result = createLeadSchema.safeParse({
      name: "Jane",
      email: "jane@example.com",
      message: "x".repeat(2001),
    });
    expect(result.success).toBe(false);
  });
});

// ── updateLeadSchema ─────────────────────────────────────────────────────────
describe("updateLeadSchema — authenticated updates", () => {
  it("accepts a valid status update", () => {
    const result = updateLeadSchema.safeParse({ status: "contacted" });
    expect(result.success).toBe(true);
  });

  it("accepts a valid assignedToUid update", () => {
    const result = updateLeadSchema.safeParse({ assignedToUid: "uid-123" });
    expect(result.success).toBe(true);
  });

  it("accepts setting assignedToUid to null (unassign)", () => {
    const result = updateLeadSchema.safeParse({ assignedToUid: null });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown status value", () => {
    const result = updateLeadSchema.safeParse({ status: "UNKNOWN" });
    expect(result.success).toBe(false);
  });

  it("rejects an empty update object", () => {
    const result = updateLeadSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

// ── createNoteSchema ─────────────────────────────────────────────────────────
describe("createNoteSchema", () => {
  it("accepts a valid note", () => {
    const result = createNoteSchema.safeParse({ body: "Called Jane, left voicemail." });
    expect(result.success).toBe(true);
  });

  it("rejects an empty note", () => {
    const result = createNoteSchema.safeParse({ body: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a note exceeding 4000 chars", () => {
    const result = createNoteSchema.safeParse({ body: "a".repeat(4001) });
    expect(result.success).toBe(false);
  });
});

// ── createUserSchema ─────────────────────────────────────────────────────────
describe("createUserSchema — admin user creation", () => {
  it("accepts a valid member user", () => {
    const result = createUserSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      password: "securePass123",
      role: "member",
    });
    expect(result.success).toBe(true);
  });

  it("defaults role to member if omitted", () => {
    const result = createUserSchema.safeParse({
      name: "Bob",
      email: "bob@example.com",
      password: "securePass123",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBe("member");
    }
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = createUserSchema.safeParse({
      name: "Bob",
      email: "bob@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid role", () => {
    const result = createUserSchema.safeParse({
      name: "Bob",
      email: "bob@example.com",
      password: "securePass123",
      role: "superadmin",
    });
    expect(result.success).toBe(false);
  });
});

// ── setRoleSchema ─────────────────────────────────────────────────────────────
describe("setRoleSchema", () => {
  it("accepts valid admin role assignment", () => {
    const result = setRoleSchema.safeParse({ uid: "user-123", role: "admin" });
    expect(result.success).toBe(true);
  });

  it("rejects missing uid", () => {
    const result = setRoleSchema.safeParse({ role: "admin" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid role value", () => {
    const result = setRoleSchema.safeParse({ uid: "user-123", role: "owner" });
    expect(result.success).toBe(false);
  });
});
