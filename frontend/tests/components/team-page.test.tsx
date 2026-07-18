import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { User } from "@/types/auth";

const owner: User = {
  id: "owner-1",
  email: "owner@acme.example",
  full_name: "Ada Lovelace",
  role: "owner",
  organization_id: "org-1",
  is_active: true,
};

const analystMember: User = {
  id: "analyst-1",
  email: "grace@acme.example",
  full_name: "Grace Hopper",
  role: "analyst",
  organization_id: "org-1",
  is_active: true,
};

let mockCurrentUser: User | null = owner;

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: mockCurrentUser,
    isLoading: false,
    isAuthenticated: true,
    refetchUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

const mockMutateAsync = vi.fn();
vi.mock("@/hooks/use-users", () => ({
  useUsers: () => ({
    data: { items: [owner, analystMember], total: 2, page: 1, page_size: 20 },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateUser: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useUpdateUser: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useDeactivateUser: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

import TeamPage from "@/app/dashboard/team/page";

describe("TeamPage", () => {
  beforeEach(() => {
    mockCurrentUser = owner;
    mockMutateAsync.mockClear();
  });

  it("renders both members with their roles", () => {
    render(<TeamPage />);
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.getByText("grace@acme.example")).toBeInTheDocument();
  });

  it("marks the current user with '(you)'", () => {
    render(<TeamPage />);
    expect(screen.getByText("(you)")).toBeInTheDocument();
  });

  it("shows the 'Add team member' button for an owner", () => {
    render(<TeamPage />);
    expect(screen.getByRole("button", { name: /add team member/i })).toBeInTheDocument();
  });

  it("shows a deactivate action for another active member, but not for self", () => {
    render(<TeamPage />);
    expect(screen.getByLabelText("Deactivate Grace Hopper")).toBeInTheDocument();
    expect(screen.queryByLabelText("Deactivate Ada Lovelace")).not.toBeInTheDocument();
  });

  it("hides management actions entirely for a non-manager", () => {
    mockCurrentUser = { ...analystMember };
    render(<TeamPage />);
    expect(screen.queryByRole("button", { name: /add team member/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/deactivate/i)).not.toBeInTheDocument();
  });
});
