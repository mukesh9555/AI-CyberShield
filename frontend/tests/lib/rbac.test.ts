import { describe, it, expect } from "vitest";
import { canManageUsers, canRenameOrganization, canChangeRole, canDeactivate, ROLE_LABELS } from "@/lib/rbac";
import type { User } from "@/types/auth";

function makeUser(overrides: Partial<User>): User {
  return {
    id: "user-1",
    email: "test@acme.example",
    full_name: "Test User",
    role: "analyst",
    organization_id: "org-1",
    is_active: true,
    ...overrides,
  };
}

describe("canManageUsers", () => {
  it("allows owner and admin", () => {
    expect(canManageUsers(makeUser({ role: "owner" }))).toBe(true);
    expect(canManageUsers(makeUser({ role: "admin" }))).toBe(true);
  });

  it("disallows analyst and viewer", () => {
    expect(canManageUsers(makeUser({ role: "analyst" }))).toBe(false);
    expect(canManageUsers(makeUser({ role: "viewer" }))).toBe(false);
  });

  it("disallows null user", () => {
    expect(canManageUsers(null)).toBe(false);
  });
});

describe("canRenameOrganization", () => {
  it("only allows owner", () => {
    expect(canRenameOrganization(makeUser({ role: "owner" }))).toBe(true);
    expect(canRenameOrganization(makeUser({ role: "admin" }))).toBe(false);
  });
});

describe("canChangeRole", () => {
  it("disallows non-managers entirely", () => {
    const analyst = makeUser({ role: "analyst" });
    expect(canChangeRole(analyst, "viewer", "admin")).toBe(false);
  });

  it("allows admin to change roles between non-owner tiers", () => {
    const admin = makeUser({ role: "admin" });
    expect(canChangeRole(admin, "analyst", "viewer")).toBe(true);
  });

  it("blocks admin from promoting someone to owner", () => {
    const admin = makeUser({ role: "admin" });
    expect(canChangeRole(admin, "analyst", "owner")).toBe(false);
  });

  it("blocks admin from demoting an existing owner", () => {
    const admin = makeUser({ role: "admin" });
    expect(canChangeRole(admin, "owner", "admin")).toBe(false);
  });

  it("allows owner to promote to owner or demote an owner", () => {
    const owner = makeUser({ role: "owner" });
    expect(canChangeRole(owner, "analyst", "owner")).toBe(true);
    expect(canChangeRole(owner, "owner", "admin")).toBe(true);
  });
});

describe("canDeactivate", () => {
  it("blocks self-deactivation even for an owner", () => {
    const owner = makeUser({ id: "same-id", role: "owner" });
    const self = makeUser({ id: "same-id", role: "owner" });
    expect(canDeactivate(owner, self)).toBe(false);
  });

  it("allows owner to deactivate someone else", () => {
    const owner = makeUser({ id: "owner-id", role: "owner" });
    const target = makeUser({ id: "target-id", role: "analyst" });
    expect(canDeactivate(owner, target)).toBe(true);
  });

  it("blocks non-managers from deactivating anyone", () => {
    const analyst = makeUser({ id: "a1", role: "analyst" });
    const target = makeUser({ id: "a2", role: "viewer" });
    expect(canDeactivate(analyst, target)).toBe(false);
  });
});

describe("ROLE_LABELS", () => {
  it("has a label for every role", () => {
    expect(ROLE_LABELS.owner).toBe("Owner");
    expect(ROLE_LABELS.admin).toBe("Admin");
    expect(ROLE_LABELS.analyst).toBe("Analyst");
    expect(ROLE_LABELS.viewer).toBe("Viewer");
  });
});
