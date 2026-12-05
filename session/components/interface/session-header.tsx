"use client";

import { Calculator as CalculatorIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  formatDuration,
  useSessionTimer,
} from "@/session/hooks/use-session-timer";
import type Session from "@/session/schema/session";
import Calculator from "./calculator";

export default function SessionHeader({
  session,
  onSubmit,
}: {
  session: Session;
  onSubmit?: () => void;
}) {
  const { remainingSeconds } = useSessionTimer(session);
  const showTimer = session.mode === "exam" && session.durationSeconds !== null;
  const [calculatorOpen, setCalculatorOpen] = useState(false);

  return (
    <header className="flex shrink-0 flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {showTimer ? (
            <span className="font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
              {formatDuration(remainingSeconds)}
            </span>
          ) : (
            <span className="text-sm font-medium text-muted-foreground">
              {session.mode === "exam" ? "Exam mode" : "Study mode"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open calculator"
            aria-expanded={calculatorOpen}
            className="size-11 rounded-full text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => setCalculatorOpen(true)}
          >
            <CalculatorIcon className="size-5.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onSubmit}
            disabled={session.submittedAt !== null}
            className="h-11 rounded-[14px] border-destructive/60 px-4.5 text-sm font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            {session.submittedAt !== null ? "Submitted" : "Submit"}
          </Button>
        </div>
      </div>

      <Calculator open={calculatorOpen} onOpenChange={setCalculatorOpen} />
    </header>
  );
}
