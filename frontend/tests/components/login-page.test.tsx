import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

const refetchUserMock = vi.fn().mockResolvedValue(undefined);
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    isAuthenticated: false,
    refetchUser: refetchUserMock,
    logout: vi.fn(),
  }),
}));

const postMock = vi.fn();
vi.mock("@/lib/api-client", () => ({
  apiClient: { post: (...args: unknown[]) => postMock(...args) },
  tokenStore: {
    setAccessToken: vi.fn(),
    setRefreshToken: vi.fn(),
    getAccessToken: vi.fn(),
    getRefreshToken: vi.fn(),
    clear: vi.fn(),
  },
}));

import LoginPage from "@/app/login/page";

describe("LoginPage", () => {
  beforeEach(() => {
    pushMock.mockClear();
    refetchUserMock.mockClear();
    postMock.mockReset();
  });

  it("shows validation errors and does not call the API for an invalid form", async () => {
    render(<LoginPage />);
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
  });

  it("submits valid credentials, stores tokens, and redirects to /dashboard", async () => {
    postMock.mockResolvedValueOnce({
      data: { access_token: "access-1", refresh_token: "refresh-1", token_type: "bearer" },
    });

    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/email/i), "ada@acme.example");
    await userEvent.type(screen.getByLabelText(/password/i), "anything");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard"));
    expect(postMock).toHaveBeenCalledWith("/auth/login", {
      email: "ada@acme.example",
      password: "anything",
    });
    expect(refetchUserMock).toHaveBeenCalledOnce();
  });

  it("shows the backend's error message on invalid credentials (401)", async () => {
    postMock.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401, data: { detail: "Invalid email or password" } },
    });

    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/email/i), "ada@acme.example");
    await userEvent.type(screen.getByLabelText(/password/i), "wrongpass");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
