import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Offline
        </p>
        <h1 className="mt-4 text-[30px] font-semibold leading-[1.1] tracking-tight">
          You’re offline.
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          Open a bank you’ve visited before, or reconnect to browse everything.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
