"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TrueFalse } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import type { TrueFalseAttempt } from "@/session/schema/attempt";

const ANSWERS = [
  { value: "true", label: "True", badge: "T" },
  { value: "false", label: "False", badge: "F" },
] as const;

export default function TrueFalseQuestion({
  question,
  attempt,
  locked = false,
  onChange,
}: {
  question: TrueFalse;
  attempt?: TrueFalseAttempt;
  locked?: boolean;
  onChange: (value: boolean) => void;
}) {
  const current =
    attempt?.value === undefined || attempt.value === null
      ? ""
      : String(attempt.value);

  return (
    <RadioGroup
      aria-label="True or false answer"
      value={current}
      onValueChange={(next) => !locked && onChange(next === "true")}
      disabled={locked}
      className="mt-5 grid grid-cols-2 gap-2.5"
    >
      {ANSWERS.map((answer) => {
        const id = `${question.id}-${answer.value}`;
        const active = current === answer.value;
        return (
          <label
            key={id}
            htmlFor={id}
            className={cn(
              "flex min-h-[60px] cursor-pointer items-center gap-3.5 rounded-[18px] border bg-card px-4 text-lg font-semibold transition-colors",
              active
                ? "border-primary bg-primary/10"
                : "border-border hover:bg-muted/40",
            )}
          >
            <RadioGroupItem id={id} value={answer.value} className="sr-only" />
            <span
              aria-hidden="true"
              className={cn(
                "flex size-[30px] shrink-0 items-center justify-center rounded-full text-sm font-bold",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {answer.badge}
            </span>
            {answer.label}
          </label>
        );
      })}
    </RadioGroup>
  );
}
