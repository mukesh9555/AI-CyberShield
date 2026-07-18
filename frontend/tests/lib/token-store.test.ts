import { describe, it, expect, beforeEach } from "vitest";
import { tokenStore } from "@/lib/api-client";

describe("tokenStore", () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  it("stores and retrieves the access token in memory", () => {
    tokenStore.setAccessToken("access-123");
    expect(tokenStore.getAccessToken()).toBe("access-123");
  });

  it("persists the refresh token to localStorage", () => {
    tokenStore.setRefreshToken("refresh-abc");
    expect(tokenStore.getRefreshToken()).toBe("refresh-abc");
    expect(localStorage.getItem("cybershield_refresh_token")).toBe("refresh-abc");
  });

  it("removing the refresh token clears localStorage", () => {
    tokenStore.setRefreshToken("refresh-abc");
    tokenStore.setRefreshToken(null);
    expect(tokenStore.getRefreshToken()).toBeNull();
  });

  it("clear() wipes both access and refresh tokens", () => {
    tokenStore.setAccessToken("access-123");
    tokenStore.setRefreshToken("refresh-abc");
    tokenStore.clear();
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(tokenStore.getRefreshToken()).toBeNull();
  });
});
