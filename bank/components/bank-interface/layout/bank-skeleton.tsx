/**
 * Mirrors the bank panel's layout so the wait before a bank loads doesn't
 * collapse into a centred spinner. Pure markup: used by both the server-side
 * Suspense fallback and the client-side load state.
 */
export default function BankSkeleton() {
  return (
    <main
      aria-busy="true"
      className="flex h-svh min-h-0 flex-col overflow-hidden bg-background"
    >
      <span className="sr-only">Loading bank…</span>

      <header className="shrink-0 border-b border-border px-4 pb-3 pt-[calc(0.75rem+var(--safe-area-top,0px))] sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="flex animate-pulse items-center gap-2">
          <div className="size-9 rounded-lg bg-muted" />
          <div className="h-9 w-52 max-w-[45%] rounded-xl bg-muted" />
          <div className="ml-auto size-9 rounded-lg bg-muted" />
        </div>
        <div className="mt-3 animate-pulse space-y-2">
          <div className="h-3 w-40 rounded bg-muted" />
          <div className="h-6 w-64 max-w-[70%] rounded bg-muted" />
        </div>
      </header>

      <div className="scrollbar-none min-h-0 flex-1 overflow-hidden px-4 pt-4 sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="mx-auto w-full max-w-5xl animate-pulse">
          <div className="mb-4 h-3 w-24 rounded bg-muted" />
          {[0, 1, 2].map((index) => (
            <div key={index} className="border-b border-border py-5">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="h-9 rounded-lg bg-muted/70" />
                <div className="h-9 rounded-lg bg-muted/70" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
