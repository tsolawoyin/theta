"use client";

import { Check, X } from "lucide-react";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TrueFalse } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import type { TrueFalseAttempt } from "@/session/schema/attempt";

const ANSWERS = [
  { value: "true", label: "True", badge: "T" },
  { value: "false", label: "False", badge: "F" },
] as const;

type TrueFalseFeedback = {
  show: boolean;
  correctValue: boolean;
};

export default function TrueFalseQuestion({
  question,
  attempt,
  locked = false,
  feedback,
  onChange,
}: {
  question: TrueFalse;
  attempt?: TrueFalseAttempt;
  locked?: boolean;
  feedback?: TrueFalseFeedback;
  onChange: (value: boolean) => void;
}) {
  const current =
    attempt?.value === undefined || attempt.value === null
      ? ""
      : String(attempt.value);
  const showFeedback = feedback?.show ?? false;

  return (
    <RadioGroup
      aria-label="True or false answer"
      value={current}
      onValueChange={(next) => !locked && onChange(next === "true")}
      disabled={locked}
      className="mt-5 flex flex-col gap-2.5"
    >
      {ANSWERS.map((answer) => {
        const id = `${question.id}-${answer.value}`;
        const active = current === answer.value;
        const answerBool = answer.value === "true";
        const isCorrectOption = showFeedback && feedback?.correctValue === answerBool;
        const isWrongSelection = showFeedback && active && !isCorrectOption;
        const isCorrectSelection = showFeedback && active && isCorrectOption;
        const isMissedCorrect = showFeedback && !active && isCorrectOption;

        return (
          <label
            key={id}
            htmlFor={id}
            className={cn(
              "flex min-h-15 items-center gap-3 rounded-[18px] border bg-card px-3.5 text-lg font-semibold transition-colors",
              !showFeedback && "cursor-pointer",
              showFeedback && "cursor-default",
              !showFeedback && active && "border-primary bg-primary/10",
              !showFeedback && !active && "border-border hover:bg-muted/40",
              (isCorrectSelection || isMissedCorrect) &&
                "border-success/60 bg-success-soft text-foreground",
              isWrongSelection && "border-destructive/60 bg-destructive-soft text-foreground",
              showFeedback &&
                !isCorrectSelection &&
                !isMissedCorrect &&
                !isWrongSelection &&
                "border-border opacity-[0.55]",
            )}
          >
            <RadioGroupItem
              id={id}
              value={answer.value}
              className="sr-only absolute"
            />
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                !showFeedback && active && "bg-primary text-primary-foreground",
                !showFeedback && !active && "bg-muted text-muted-foreground",
                (isCorrectSelection || isMissedCorrect) &&
                  "bg-success text-success-foreground",
                isWrongSelection && "bg-destructive text-destructive-foreground",
                showFeedback &&
                  !isCorrectSelection &&
                  !isMissedCorrect &&
                  !isWrongSelection &&
                  "bg-muted text-muted-foreground",
              )}
            >
              {showFeedback && isCorrectOption ? (
                <Check className="size-4" strokeWidth={3} />
              ) : showFeedback && isWrongSelection ? (
                <X className="size-4" strokeWidth={3} />
              ) : (
                answer.badge
              )}
            </span>
            <span className="flex-1">{answer.label}</span>
            {showFeedback && isCorrectOption && (
              <span className="shrink-0 text-[11px] font-bold tracking-[0.06em] text-success-soft-foreground">
                CORRECT
              </span>
            )}
            {showFeedback && isWrongSelection && (
              <span className="shrink-0 text-[11px] font-bold tracking-[0.06em] text-destructive">
                YOUR ANSWER
              </span>
            )}
          </label>
        );
      })}
    </RadioGroup>
  );
}
