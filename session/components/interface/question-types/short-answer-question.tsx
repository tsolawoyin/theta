"use client";

import { Input } from "@/components/ui/input";
import { ShortAnswer } from "@/bank/schema/question";
import type { ShortAnswerAttempt } from "@/session/schema/attempt";

export default function ShortAnswerQuestion({
  question,
  attempt,
  onChange,
}: {
  question: ShortAnswer;
  attempt?: ShortAnswerAttempt;
  onChange: (text: string) => void;
}) {
  return (
    <div className="mt-5">
      <Input
        value={attempt?.text ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Type your answer"
        aria-label={`Your answer for ${question.id}`}
        className="min-h-[60px] rounded-[18px] border-border bg-card px-4 text-lg font-medium"
      />
    </div>
  );
}
