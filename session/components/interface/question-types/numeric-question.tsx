"use client";

import { Input } from "@/components/ui/input";
import { Numeric } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import type { NumericAttempt } from "@/session/schema/attempt";

type NumericFeedback = {
  show: boolean;
  correct: boolean;
};

export default function NumericQuestion({
  question,
  attempt,
  locked = false,
  feedback,
  onChange,
}: {
  question: Numeric;
  attempt?: NumericAttempt;
  locked?: boolean;
  feedback?: NumericFeedback;
  onChange: (value: number | null) => void;
}) {
  const raw =
    attempt?.value === null || attempt?.value === undefined
      ? ""
      : String(attempt.value);
  const showFeedback = feedback?.show ?? false;

  return (
    <div className="mt-5">
      <Input
        type="number"
        step="any"
        inputMode="decimal"
        value={raw}
        disabled={locked}
        onChange={(event) => {
          if (locked) return;
          const next = event.target.value;
          onChange(next === "" ? null : Number(next));
        }}
        placeholder="Type your numeric answer"
        aria-label={`Your numeric answer for ${question.id}`}
        className={cn(
          "min-h-15 rounded-[18px] border-border bg-card px-4 text-lg font-medium tabular-nums",
          showFeedback &&
            feedback?.correct &&
            "border-success/50 bg-success/5 focus-visible:ring-success/30",
          showFeedback &&
            !feedback?.correct &&
            "border-destructive/50 bg-destructive/5 focus-visible:ring-destructive/30",
        )}
      />
    </div>
  );
}
