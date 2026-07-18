import { z } from "zod";

/**
 * These schemas intentionally mirror backend/app/schemas/auth.py's validation
 * rules exactly (min/max lengths, password complexity, 72-byte bcrypt limit).
 * Client-side validation here is a UX nicety — the backend re-validates
 * everything independently and is the actual source of truth. If the two
 * drift, the backend wins and the user just sees a slightly later error.
 */

// Mirrors OrganizationSignupRequest.password's field_validator("password")
const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .refine((v) => new TextEncoder().encode(v).length <= 72, {
    // bcrypt has a hard 72-byte limit; backend rejects (not truncates) above it.
    message: "Password must not exceed 72 bytes",
  })
  .refine((v) => /[A-Z]/.test(v), {
    message: "Password must contain at least one uppercase letter",
  })
  .refine((v) => /[0-9]/.test(v), {
    message: "Password must contain at least one digit",
  });

// Mirrors OrganizationSignupRequest
export const signupSchema = z.object({
  organization_name: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .max(255, "Organization name must be under 255 characters"),
  full_name: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(255, "Full name must be under 255 characters"),
  email: z.string().email("Enter a valid email address"),
  password: passwordSchema,
});
export type SignupFormValues = z.infer<typeof signupSchema>;

// Mirrors LoginRequest — no complexity check on login, only presence.
export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;
