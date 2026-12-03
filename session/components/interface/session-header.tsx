"use client";

import { Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDuration, useSessionTimer } from "@/session/hooks/use-session-timer";
import type Session from "@/session/schema/session";

export default function SessionHeader({
  session,
  onSubmit,
}: {
  session: Session;
  onSubmit?: () => void;
}) {
  const { remainingSeconds, usedFraction } = useSessionTimer(session);

  return (
    <header className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clock className="size-5 text-primary" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="font-mono text-[24px] font-semibold leading-none tracking-tight tabular-nums">
              {formatDuration(remainingSeconds)}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Time left
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onSubmit}
          className="h-10 rounded-xl border-destructive/50 px-4 text-[13px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          Submit
        </Button>
      </div>

      <div
        role="progressbar"
        aria-label="Time used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(usedFraction * 100)}
        className="h-1 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500"
          style={{ width: `${usedFraction * 100}%` }}
        />
      </div>
    </header>
  );
}
