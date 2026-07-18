import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";

function renderWithTheme() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );
}

describe("ThemeToggle", () => {
  it("renders a button with an accessible name after mount", async () => {
    renderWithTheme();
    // next-themes resolves the theme asynchronously on mount; the button's
    // aria-label flips from empty to a real value once that settles.
    const button = await screen.findByRole("button", { name: /switch to (light|dark) mode/i });
    expect(button).toBeInTheDocument();
  });

  it("toggles the aria-label when clicked", async () => {
    renderWithTheme();
    const button = await screen.findByRole("button", { name: /switch to (light|dark) mode/i });
    const initialLabel = button.getAttribute("aria-label");

    await userEvent.click(button);

    expect(button.getAttribute("aria-label")).not.toBe(initialLabel);
  });
});
