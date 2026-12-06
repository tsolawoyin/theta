import { Skeleton } from "@/components/ui/skeleton";

import PracticeShell from "./practice-shell";

/** Loading rows for the bank list only; the shell around it stays visible. */
export function PracticeListSkeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="flex min-h-[60px] items-center gap-3 rounded-[20px] border border-border bg-background px-3.5"
        >
          <Skeleton className="size-5 rounded-[6px]" />
          <Skeleton
            className={
              index === 0
                ? "h-5 w-2/3"
                : index === 1
                  ? "h-5 w-1/2"
                  : "h-5 w-3/5"
            }
          />
          <Skeleton className="ml-auto size-[18px] rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Route loading fallback for /session/new: real shell, skeleton list. */
export default function PracticeSkeleton() {
  return (
    <PracticeShell>
      <PracticeListSkeleton />
    </PracticeShell>
  );
}
