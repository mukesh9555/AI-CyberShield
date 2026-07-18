import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";

describe("LoadingState", () => {
  it("announces itself to assistive tech via role=status", () => {
    render(<LoadingState label="Fetching alerts..." />);
    expect(screen.getByRole("status")).toHaveTextContent("Fetching alerts...");
  });
});

describe("ErrorState", () => {
  it("renders title and message with role=alert", () => {
    render(<ErrorState title="Load failed" message="Try again shortly." />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Load failed");
    expect(alert).toHaveTextContent("Try again shortly.");
  });

  it("calls onRetry when the retry button is clicked", async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("omits the retry button when onRetry is not provided", () => {
    render(<ErrorState />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("renders title and optional description", () => {
    render(<EmptyState title="No alerts yet" description="You're all caught up." />);
    expect(screen.getByText("No alerts yet")).toBeInTheDocument();
    expect(screen.getByText("You're all caught up.")).toBeInTheDocument();
  });

  it("renders an action button only when both actionLabel and onAction are provided", async () => {
    const onAction = vi.fn();
    render(<EmptyState title="No alerts" actionLabel="Create alert rule" onAction={onAction} />);
    const button = screen.getByRole("button", { name: "Create alert rule" });
    await userEvent.click(button);
    expect(onAction).toHaveBeenCalledOnce();
  });
});
