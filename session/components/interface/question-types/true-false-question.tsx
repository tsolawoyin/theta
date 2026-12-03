"use client";

import FieldLabel from "@/components/design/field-label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TrueFalse } from "@/bank/schema/question";
import { cn } from "@/lib/utils";
import type { TrueFalseResponse } from "@/session/schema/attempt";

const ANSWERS = [
  { value: "true", label: "True", badge: "T" },
  { value: "false", label: "False", badge: "F" },
];

export default function TrueFalseQuestion({
  question,
  value,
  onChange,
}: {
  question: TrueFalse;
  value: TrueFalseResponse | null;
  onChange: (response: TrueFalseResponse) => void;
}) {
  const current = value?.value === undefined ? "" : String(value.value);

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel hint="Choose one">Answer</FieldLabel>
      <RadioGroup
        aria-label="True or false answer"
        value={current}
        onValueChange={(next) =>
          onChange({ kind: "true-false", value: next === "true" })
        }
        className="grid grid-cols-2 gap-2"
      >
        {ANSWERS.map((answer) => {
          const id = `${question.id}-${answer.value}`;
          const active = current === answer.value;
          return (
            <label
              key={id}
              htmlFor={id}
              className={cn(
                "flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card px-4 text-[14px] font-semibold transition-colors hover:bg-muted/60 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30",
                active && "border-primary bg-primary/10 text-primary",
              )}
            >
              <RadioGroupItem id={id} value={answer.value} className="sr-only" />
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors",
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
    </div>
  );
}
