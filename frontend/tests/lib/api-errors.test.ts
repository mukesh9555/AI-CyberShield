import { describe, it, expect } from "vitest";
import { getApiErrorMessage } from "@/lib/api-errors";

describe("getApiErrorMessage", () => {
  it("extracts a string detail (HTTPException shape)", () => {
    const error = { response: { status: 401, data: { detail: "Invalid credentials" } } };
    expect(getApiErrorMessage(error)).toBe("Invalid credentials");
  });

  it("joins Pydantic 422 validation error messages", () => {
    const error = {
      response: {
        status: 422,
        data: { detail: [{ loc: ["body", "email"], msg: "value is not a valid email address", type: "value_error" }] },
      },
    };
    expect(getApiErrorMessage(error)).toBe("value is not a valid email address");
  });

  it("returns the fallback when there is no response object", () => {
    expect(getApiErrorMessage(new Error("boom"), "fallback message")).toBe("fallback message");
  });

  it("returns the default fallback when none is provided", () => {
    expect(getApiErrorMessage({})).toBe("Something went wrong. Please try again.");
  });
});
