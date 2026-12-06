import { Skeleton } from "@/components/ui/skeleton";

/** Full-page placeholder that mirrors the session UI while data loads. */
export default function SessionSkeleton() {
  return (
    <main
      className="mx-auto flex h-dvh w-full max-w-3xl flex-col overflow-hidden bg-background px-5 pt-3"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading session…
      </span>

      <header className="flex shrink-0 flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-7 w-24" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-11 rounded-full" />
            <Skeleton className="h-11 w-[84px] rounded-[14px]" />
          </div>
        </div>
      </header>

      <div className="mt-3 flex shrink-0 gap-1 rounded-2xl bg-muted/40 p-1">
        <Skeleton className="h-10 flex-1 rounded-xl" />
        <Skeleton className="h-10 flex-1 rounded-xl" />
      </div>

      <div className="mt-5 flex shrink-0 items-center justify-between gap-3">
        <Skeleton className="h-4 w-52 max-w-[70%]" />
        <Skeleton className="size-11 rounded-full" />
      </div>

      <div className="mt-1.5 min-h-0 flex-1 overflow-hidden pb-2">
        <div className="space-y-3">
          <Skeleton className="h-7 w-[92%]" />
          <Skeleton className="h-7 w-[64%]" />
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {["w-[78%]", "w-[62%]", "w-[70%]", "w-[54%]"].map((width) => (
            <div
              key={width}
              className="flex min-h-15 items-center gap-3 rounded-[18px] border border-border bg-card px-3.5"
            >
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <Skeleton className={`h-5 ${width}`} />
            </div>
          ))}
        </div>
      </div>

      <nav
        aria-label="Loading question navigation"
        className="mt-auto flex shrink-0 items-center gap-2.5 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <Skeleton className="size-14 shrink-0 rounded-[18px]" />
        <Skeleton className="h-14 min-w-0 flex-1 rounded-[18px]" />
        <Skeleton className="h-14 w-[108px] shrink-0 rounded-[18px]" />
      </nav>
    </main>
  );
}
