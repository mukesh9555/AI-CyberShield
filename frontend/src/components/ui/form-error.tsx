import { cn } from "@/lib/utils";

/** Inline field-level error text, wired for screen readers via role="alert". */
export function FormError({
  children,
  className,
  id,
}: {
  children?: string;
  className?: string;
  id?: string;
}) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={cn("text-sm text-destructive", className)}>
      {children}
    </p>
  );
}
