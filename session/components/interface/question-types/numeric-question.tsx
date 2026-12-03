"use client";

import FieldLabel from "@/components/design/field-label";
import { Input } from "@/components/ui/input";
import { Numeric } from "@/bank/schema/question";
import type { NumericResponse } from "@/session/schema/attempt";

export default function NumericQuestion({
  question,
  value,
  onChange,
}: {
  question: Numeric;
  value: NumericResponse | null;
  onChange: (response: NumericResponse) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel hint="Enter a number">Answer</FieldLabel>
      <Input
        type="number"
        step="any"
        inputMode="decimal"
        value={value?.raw ?? ""}
        onChange={(event) => {
          const raw = event.target.value;
          const parsed = raw.trim() === "" ? NaN : Number(raw);
          onChange({
            kind: "numeric",
            raw,
            value: Number.isFinite(parsed) ? parsed : null,
          });
        }}
        placeholder="Type your numeric answer"
        aria-label={`Your numeric answer for ${question.id}`}
        className="min-h-[60px] rounded-2xl border border-border bg-card px-4 text-[18px] font-medium tabular-nums focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
      />
    </div>
  );
}
