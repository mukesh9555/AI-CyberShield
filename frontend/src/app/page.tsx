import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <ShieldCheck className="h-16 w-16 text-primary" aria-hidden="true" />
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">AI-CyberShield</h1>
        <p className="max-w-md text-muted-foreground">
          AI-powered threat detection and SOC operations, built for security teams that
          can&apos;t afford to miss a signal.
        </p>
      </div>
      <div className="flex gap-3">
        {/* Auth pages land in the next sprint; these are placeholder targets. */}
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/signup">Get started</Link>
        </Button>
      </div>
    </main>
  );
}
