import "@testing-library/jest-dom/vitest";

// jsdom does not implement matchMedia. next-themes calls it to detect the
// system color-scheme preference, so tests touching ThemeProvider need this.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

