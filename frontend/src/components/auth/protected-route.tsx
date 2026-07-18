"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { LoadingState } from "@/components/states/loading-state";

interface ProtectedRouteProps {
  children: ReactNode;
  /** Restrict to specific roles, e.g. ["owner", "admin"]. Omit to allow any authenticated user. */
  allowedRoles?: Array<"owner" | "admin" | "analyst" | "viewer">;
}

/**
 * Client-side guard: shows nothing sensitive until auth state resolves,
 * then redirects unauthenticated users to /login (page not built yet —
 * this sprint only establishes the redirect target and guard logic).
 *
 * This is a defense-in-depth layer, not the primary boundary — every
 * protected API call is independently authorized by the backend
 * (see backend/app/api/deps.py: get_current_user, require_roles). A route
 * being reachable in the UI never implies the API will honor it.
 */
export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      router.replace("/unauthorized");
    }
  }, [isLoading, isAuthenticated, user, allowedRoles, router]);

  if (isLoading || !isAuthenticated) {
    return <LoadingState label="Checking your session..." />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
