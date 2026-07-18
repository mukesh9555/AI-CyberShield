import { describe, it, expect } from "vitest";
import { createUserSchema, organizationNameSchema } from "@/lib/validation/user-schemas";

describe("createUserSchema", () => {
  const valid = {
    email: "grace@acme.example",
    full_name: "Grace Hopper",
    password: "StrongPass1",
    role: "analyst" as const,
  };

  it("accepts a valid payload", () => {
    expect(createUserSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid role", () => {
    const result = createUserSchema.safeParse({ ...valid, role: "superadmin" });
    expect(result.success).toBe(false);
  });

  it("rejects a weak password", () => {
    const result = createUserSchema.safeParse({ ...valid, password: "weak" });
    expect(result.success).toBe(false);
  });

  it("accepts each valid role", () => {
    for (const role of ["owner", "admin", "analyst", "viewer"] as const) {
      expect(createUserSchema.safeParse({ ...valid, role }).success).toBe(true);
    }
  });
});

describe("organizationNameSchema", () => {
  it("accepts a valid name", () => {
    expect(organizationNameSchema.safeParse({ name: "Acme Security" }).success).toBe(true);
  });

  it("rejects a name under 2 characters", () => {
    expect(organizationNameSchema.safeParse({ name: "A" }).success).toBe(false);
  });
});
