import { LoadingState } from "@/components/states/loading-state";

// Next.js App Router convention: automatically shown during route segment
// data-fetch/suspense boundaries at this level of the tree.
export default function Loading() {
  return <LoadingState fullScreen label="Loading AI-CyberShield..." />;
}
