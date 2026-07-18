import { z } from "zod";

/**
 * Mirrors backend/app/schemas/user.py: UserCreateRequest, including the
 * same password complexity rules as signup (see auth-schemas.ts) — kept
 * as a separate schema rather than shared, matching the backend's own
 * choice not to consolidate schemas/auth.py and schemas/user.py.
 */
const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .refine((v) => new TextEncoder().encode(v).length <= 72, {
    message: "Password must not exceed 72 bytes",
  })
  .refine((v) => /[A-Z]/.test(v), {
    message: "Password must contain at least one uppercase letter",
  })
  .refine((v) => /[0-9]/.test(v), {
    message: "Password must contain at least one digit",
  });

export const createUserSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  full_name: z.string().min(2, "Name must be at least 2 characters").max(255),
  password: passwordSchema,
  role: z.enum(["owner", "admin", "analyst", "viewer"]),
});
export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const organizationNameSchema = z.object({
  name: z.string().min(2, "Organization name must be at least 2 characters").max(255),
});
export type OrganizationNameFormValues = z.infer<typeof organizationNameSchema>;
