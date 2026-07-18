"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/states/error-state";

// Next.js App Router convention: catches errors thrown during rendering
// in this segment's subtree. Must be a Client Component.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Route this to a real error-tracking service when one is wired up.
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <ErrorState
        title="Unexpected error"
        message="Something broke on our end. Try again, or come back later."
        onRetry={reset}
      />
    </div>
  );
}
