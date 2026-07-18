import { AxiosError } from "axios";
import type { ApiErrorDetail } from "@/types/auth";

/**
 * FastAPI errors arrive in one of two shapes:
 *  - HTTPException: { detail: "some string" }              (e.g. 401, 409)
 *  - Pydantic validation (422): { detail: [{ msg, loc, ... }, ...] }
 * This normalizes both into a single display string.
 *
 * Duck-types the error shape (response.data.detail) rather than requiring
 * `instanceof AxiosError` — real axios errors satisfy this either way, and
 * it keeps the function testable against plain mock objects.
 */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: ApiErrorDetail } }).response?.data;
    if (data?.detail) {
      if (typeof data.detail === "string") return data.detail;
      if (Array.isArray(data.detail) && data.detail.length > 0) {
        return data.detail.map((d) => d.msg).join(" ");
      }
    }
  }
  if (error instanceof AxiosError && error.code === "ERR_NETWORK") {
    return "Can't reach the server. Check your connection and try again.";
  }
  return fallback;
}
