import { cn } from "@/lib/utils";

/**
 * Label row from the mockups: a bold label on the left with a muted hint on
 * the right ("Options" / "Select the correct one").
 */
export default function FieldLabel({
  children,
  hint,
  className,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-2 flex items-center justify-between gap-3", className)}>
      <span className="text-[14px] font-semibold">{children}</span>
      {hint && (
        <span className="text-[13px] font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </div>
  );
}
