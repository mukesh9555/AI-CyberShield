import type { User, UserRole } from "@/types/auth";

/**
 * These mirror the rules enforced in backend/app/services/user_service.py.
 * They exist purely to make the UI not offer actions that will 403/409 —
 * the backend is the actual authority and re-checks everything
 * independently. Never rely on these for security.
 */

export function canManageUsers(currentUser: User | null): boolean {
  return currentUser?.role === "owner" || currentUser?.role === "admin";
}

export function canRenameOrganization(currentUser: User | null): boolean {
  return currentUser?.role === "owner";
}

export function canChangeRole(currentUser: User, targetRole: UserRole, nextRole: UserRole): boolean {
  if (!canManageUsers(currentUser)) return false;
  // Only an owner may grant or revoke owner status.
  if ((nextRole === "owner" || targetRole === "owner") && currentUser.role !== "owner") {
    return false;
  }
  return true;
}

export function canDeactivate(currentUser: User, target: User): boolean {
  if (!canManageUsers(currentUser)) return false;
  if (currentUser.id === target.id) return false; // no self-deactivation
  return true;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Owner",
  admin: "Admin",
  analyst: "Analyst",
  viewer: "Viewer",
};
