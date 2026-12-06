import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Persistent chrome for /session/new. Header and footer never depend on the
 * practice banks, so they can render while the list is still loading.
 */
export default function PracticeShell({
  children,
  summary = "Select topics to practice",
  continueDisabled = true,
  onContinue,
}: {
  children: ReactNode;
  summary?: string;
  continueDisabled?: boolean;
  onContinue?: () => void;
}) {
  return (
    <main className="mx-auto flex h-dvh w-full max-w-3xl flex-col overflow-hidden px-5 pt-6 pb-28 sm:pt-10">
      <header className="mb-3.5 shrink-0">
        <h1 className="text-[32px] font-bold tracking-[-0.7px] text-foreground">
          Practice
        </h1>
      </header>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-foreground">{summary}</p>
          </div>
          <Button
            type="button"
            className="h-14 min-w-[150px] rounded-[18px] px-6 text-base font-bold"
            disabled={continueDisabled}
            onClick={onContinue}
          >
            Continue
            <ArrowRight className="size-[18px]" />
          </Button>
        </div>
      </div>
    </main>
  );
}
