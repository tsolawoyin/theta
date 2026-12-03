"use client";

import FieldLabel from "@/components/design/field-label";
import { Input } from "@/components/ui/input";
import { ShortAnswer } from "@/bank/schema/question";
import type { ShortAnswerResponse } from "@/session/schema/attempt";

export default function ShortAnswerQuestion({
  question,
  value,
  onChange,
}: {
  question: ShortAnswer;
  value: ShortAnswerResponse | null;
  onChange: (response: ShortAnswerResponse) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel hint="Type one accepted answer">Answer</FieldLabel>
      <Input
        value={value?.text ?? ""}
        onChange={(event) => onChange({ kind: "short-answer", text: event.target.value })}
        placeholder="Type your answer"
        aria-label={`Your answer for ${question.id}`}
        className="min-h-[60px] rounded-2xl border border-border bg-card px-4 text-[18px] font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
      />
    </div>
  );
}
