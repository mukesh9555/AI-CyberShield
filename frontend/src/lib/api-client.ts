import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { TokenResponse } from "@/types/auth";

/**
 * Maps directly onto backend/app/main.py: API_V1_PREFIX="/api/v1".
 * Every route defined in backend/app/api/v1/* is reached by appending its
 * path to this base (e.g. `${API_BASE_URL}/auth/login`).
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

// --- Token storage -----------------------------------------------------
// KNOWN TRADEOFF (flagged, not hidden): the current backend
// (app/api/v1/auth.py) returns tokens in the JSON response body, not as
// httpOnly cookies. Until that changes, the access token lives in memory
// only (safest option available) and the refresh token is persisted to
// localStorage so a page reload doesn't force a full re-login. This is
// weaker than httpOnly cookies (vulnerable to XSS token theft) and should
// be revisited when the backend adds cookie-based session support.
let inMemoryAccessToken: string | null = null;
const REFRESH_TOKEN_KEY = "cybershield_refresh_token";

export const tokenStore = {
  getAccessToken: () => inMemoryAccessToken,
  setAccessToken: (token: string | null) => {
    inMemoryAccessToken = token;
  },
  getRefreshToken: () =>
    typeof window === "undefined" ? null : localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string | null) => {
    if (typeof window === "undefined") return;
    if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  clear: () => {
    inMemoryAccessToken = null;
    if (typeof window !== "undefined") localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

// --- Axios instance ------------------------------------------------------
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Single in-flight refresh promise so concurrent 401s don't fire N parallel
// refresh calls (each of which would rotate/invalidate the others' token).
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken) return null;

  try {
    // Maps to backend/app/api/v1/auth.py: POST /auth/refresh (RefreshRequest -> TokenResponse)
    const { data } = await axios.post<TokenResponse>(`${API_BASE_URL}/auth/refresh`, {
      refresh_token: refreshToken,
    });
    tokenStore.setAccessToken(data.access_token);
    tokenStore.setRefreshToken(data.refresh_token); // backend rotates refresh tokens
    return data.access_token;
  } catch {
    tokenStore.clear();
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    const isAuthEndpoint = originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/signup") ||
      originalRequest?.url?.includes("/auth/refresh");

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });

      const newToken = await refreshPromise;
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);
