import { cn } from "@/lib/utils";

/**
 * A numbered step on an open canvas. The step number is a quiet marker, not
 * an inverted badge, and sections are separated by hairlines instead of cards.
 */
export default function StepCard({
  number,
  title,
  className,
  children,
}: {
  number?: string | number;
  title: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-3 border-t border-border py-4 first:border-t-0 first:pt-0",
        className,
      )}
    >
      <h3 className="flex items-center gap-2 text-[14px] font-semibold">
        {number !== undefined && (
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[11px] font-medium text-muted-foreground">
            {number}
          </span>
        )}
        {title}
      </h3>
      {children}
    </section>
  );
}
