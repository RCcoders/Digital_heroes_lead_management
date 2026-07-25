import { z } from "zod";
import type { LeadStatus, UserRole } from "@/types";

// ── Lead status enum ─────────────────────────────────────────────────────────
const leadStatusEnum = z.enum(["new", "contacted", "qualified", "won", "lost"]);
const userRoleEnum = z.enum(["admin", "member"]);

// ── Public lead capture form ─────────────────────────────────────────────────
// Deliberately excludes status and assignedToUid.
// Any attempt to include those fields will be rejected by this schema
// AND by Firestore security rules.
export const createLeadSchema = z.object({
  name: z.string().min(1, "Name is required").max(200, "Name is too long"),
  email: z.string().email("Please enter a valid email address"),
  company: z
    .string()
    .max(200, "Company name is too long")
    .optional()
    .or(z.literal("")),
  message: z.string().max(2000, "Message is too long").optional().or(z.literal("")),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;

// ── Lead update (authenticated, admin or member) ─────────────────────────────
export const updateLeadSchema = z
  .object({
    status: leadStatusEnum.optional(),
    // Only admins can change assignedToUid to an arbitrary user.
    // Members can only set it to their own uid (enforced in security rules too).
    assignedToUid: z.string().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;

// ── Note creation ────────────────────────────────────────────────────────────
export const createNoteSchema = z.object({
  body: z
    .string()
    .min(1, "Note cannot be empty")
    .max(4000, "Note is too long (max 4000 characters)"),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;

// ── User management (admin only) ─────────────────────────────────────────────
export const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  email: z.string().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  role: userRoleEnum.default("member"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const setRoleSchema = z.object({
  uid: z.string().min(1, "User ID is required"),
  role: userRoleEnum,
});

export type SetRoleInput = z.infer<typeof setRoleSchema>;

// ── Lead query params ────────────────────────────────────────────────────────
export const leadQuerySchema = z.object({
  status: leadStatusEnum.optional(),
  assignedTo: z.string().optional(),
  search: z.string().max(200).optional(),
});

export type LeadQueryParams = z.infer<typeof leadQuerySchema>;
