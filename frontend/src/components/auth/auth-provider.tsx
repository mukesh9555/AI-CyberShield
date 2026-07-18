"use client";

import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { apiClient, tokenStore } from "@/lib/api-client";
import type { User } from "@/types/auth";

interface AuthContextValue {
  user: User | null;
  /** True while the initial session bootstrap (silent refresh + /me) is running. */
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Re-fetches /auth/me — call after login/signup pages set tokens (Sprint 5). */
  refetchUser: () => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      // Maps to backend/app/api/v1/auth.py: GET /auth/me (requires Bearer token)
      const { data } = await apiClient.get<User>("/auth/me");
      setUser(data);
    } catch {
      setUser(null);
      tokenStore.clear();
    }
  }, []);

  useEffect(() => {
    // On mount: if a refresh token survived a reload (localStorage), the
    // apiClient's 401 interceptor will silently exchange it for a fresh
    // access token the first time an authenticated call is made. We force
    // that here by attempting /auth/me immediately.
    const bootstrap = async () => {
      const hasRefreshToken = Boolean(tokenStore.getRefreshToken());
      if (hasRefreshToken) {
        await fetchCurrentUser();
      }
      setIsLoading(false);
    };
    void bootstrap();
  }, [fetchCurrentUser]);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        refetchUser: fetchCurrentUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
