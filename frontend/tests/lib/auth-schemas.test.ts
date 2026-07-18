import { describe, it, expect } from "vitest";
import { signupSchema, loginSchema } from "@/lib/validation/auth-schemas";

const validSignup = {
  organization_name: "Acme Security",
  full_name: "Ada Lovelace",
  email: "ada@acme.example",
  password: "StrongPass1",
};

describe("signupSchema", () => {
  it("accepts a fully valid payload", () => {
    expect(signupSchema.safeParse(validSignup).success).toBe(true);
  });

  it("rejects a password under 10 characters", () => {
    const result = signupSchema.safeParse({ ...validSignup, password: "Short1" });
    expect(result.success).toBe(false);
  });

  it("rejects a password without an uppercase letter", () => {
    const result = signupSchema.safeParse({ ...validSignup, password: "lowercase1" });
    expect(result.success).toBe(false);
  });

  it("rejects a password without a digit", () => {
    const result = signupSchema.safeParse({ ...validSignup, password: "NoDigitsHere" });
    expect(result.success).toBe(false);
  });

  it("rejects a password over 72 bytes (bcrypt's hard limit)", () => {
    const tooLong = "A1" + "a".repeat(80); // 82 bytes, all ASCII
    const result = signupSchema.safeParse({ ...validSignup, password: tooLong });
    expect(result.success).toBe(false);
  });

  it("accounts for multi-byte characters when checking the 72-byte limit", () => {
    // Each "é" is 2 bytes in UTF-8, so 40 of them = 80 bytes, over the limit,
    // even though the string is only 42 JS characters long.
    const multiByte = "A1" + "é".repeat(40);
    const result = signupSchema.safeParse({ ...validSignup, password: multiByte });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = signupSchema.safeParse({ ...validSignup, email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects an organization name under 2 characters", () => {
    const result = signupSchema.safeParse({ ...validSignup, organization_name: "A" });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts a valid email/password pair", () => {
    const result = loginSchema.safeParse({ email: "ada@acme.example", password: "anything" });
    expect(result.success).toBe(true);
  });

  it("rejects an empty password", () => {
    const result = loginSchema.safeParse({ email: "ada@acme.example", password: "" });
    expect(result.success).toBe(false);
  });

  it("does not enforce signup password complexity on login", () => {
    // Login must not reject a real user's simple/legacy password client-side —
    // only the backend's stored hash comparison should be able to reject it.
    const result = loginSchema.safeParse({ email: "ada@acme.example", password: "simple" });
    expect(result.success).toBe(true);
  });
});
