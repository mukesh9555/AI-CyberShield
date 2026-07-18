import type { Metadata } from "next";
import { Providers } from "@/components/providers/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI-CyberShield",
  description: "AI-powered Security Operations Center platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/*
        suppressHydrationWarning is scoped to <html> only, matching
        next-themes' documented setup — it sets the `class` attribute
        client-side before paint, which otherwise triggers a benign
        hydration warning. It does NOT suppress mismatches anywhere else.
      */}
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
