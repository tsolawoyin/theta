"use client";

import { Input } from "@/components/ui/input";
import { Numeric } from "@/bank/schema/question";
import type { NumericAttempt } from "@/session/schema/attempt";

export default function NumericQuestion({
  question,
  attempt,
  locked = false,
  onChange,
}: {
  question: Numeric;
  attempt?: NumericAttempt;
  locked?: boolean;
  onChange: (value: number | null) => void;
}) {
  const raw = attempt?.value === null || attempt?.value === undefined
    ? ""
    : String(attempt.value);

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
        className="min-h-15 rounded-[18px] border-border bg-card px-4 text-lg font-medium tabular-nums"
      />
    </div>
  );
}
