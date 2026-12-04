"use client";

import { Input } from "@/components/ui/input";
import { ShortAnswer } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import type { ShortAnswerAttempt } from "@/session/schema/attempt";

type ShortAnswerFeedback = {
  show: boolean;
  correct: boolean;
};

export default function ShortAnswerQuestion({
  question,
  attempt,
  locked = false,
  feedback,
  onChange,
}: {
  question: ShortAnswer;
  attempt?: ShortAnswerAttempt;
  locked?: boolean;
  feedback?: ShortAnswerFeedback;
  onChange: (text: string) => void;
}) {
  const showFeedback = feedback?.show ?? false;

  return (
    <div className="mt-5">
      <Input
        value={attempt?.text ?? ""}
        onChange={(event) => !locked && onChange(event.target.value)}
        disabled={locked}
        placeholder="Type your answer"
        aria-label={`Your answer for ${question.id}`}
        className={cn(
          "min-h-[60px] rounded-[18px] border-border bg-card px-4 text-lg font-medium",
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
