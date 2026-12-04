"use client";

import Link from "next/link";
import { Plus, Settings2, LibraryBig } from "lucide-react";

import AppHeader from "@/components/shared/app-header";
import AppShell from "@/components/shared/app-shell";
import { cn } from "@/lib/utils";

// Match the quiet row pattern used in Settings.
const quietRowClass =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function Page() {
  return (
    <AppShell header={<AppHeader />}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          theta
        </p>
        <h1 className="mt-3 text-[32px] font-semibold leading-[1.08] tracking-tight sm:text-[42px]">
          Home
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          Build question banks, share them, and study from them.
        </p>

        <section className="mt-10 border-t border-border pt-8">
          <div className="mb-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              Workspace
            </p>
            <h2 className="mt-2 text-[20px] font-semibold tracking-tight sm:text-[22px]">
              Get started
            </h2>
          </div>

          <nav aria-label="Primary" className="flex flex-col gap-1">
            <Link href="/session/new" className={cn(quietRowClass)}>
              <Plus className="size-4 shrink-0 text-muted-foreground" />
              New session
            </Link>
            <Link href="/banks" className={cn(quietRowClass)}>
              <LibraryBig className="size-4 shrink-0 text-muted-foreground" />
              My banks
            </Link>
            <Link href="/settings" className={cn(quietRowClass)}>
              <Settings2 className="size-4 shrink-0 text-muted-foreground" />
              Settings
            </Link>
          </nav>
        </section>
      </div>
    </AppShell>
  );
}
