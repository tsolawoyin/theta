import { Skeleton } from "@/components/ui/skeleton";

/** Route + data loading placeholder for /session/new. */
export default function PracticeSkeleton() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 pt-6 pb-28 sm:pt-10">
      <header className="mb-3.5">
        <Skeleton className="h-[38px] w-32" />
      </header>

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

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="ml-auto h-14 min-w-[150px] rounded-[18px]" />
        </div>
      </div>
    </main>
  );
}
