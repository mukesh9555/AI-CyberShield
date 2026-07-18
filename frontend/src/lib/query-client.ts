import { QueryClient } from "@tanstack/react-query";

/**
 * Factory (not a singleton export) so each request/browser session on the
 * server gets its own client — sharing one across requests in Next.js's
 * App Router can leak data between users server-side.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        retry: (failureCount, error: unknown) => {
          const status = (error as { response?: { status?: number } })?.response?.status;
          // Don't retry client errors (bad request, forbidden, not found) —
          // only transient/server-side failures are worth retrying.
          if (status && status >= 400 && status < 500) return false;
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
