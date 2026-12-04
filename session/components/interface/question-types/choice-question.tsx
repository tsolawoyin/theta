"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Choice } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
import type { ChoiceAttempt } from "@/session/schema/attempt";

const OPTION_LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export default function ChoiceQuestion({
  question,
  attempt,
  locked = false,
  onChange,
}: {
  question: Choice;
  attempt?: ChoiceAttempt;
  locked?: boolean;
  onChange: (selectedOptionIds: number[]) => void;
}) {
  const isSingle = question.selectionMode === "one";
  const picked =
    isSingle && attempt?.selectedOptionIds.length
      ? attempt.selectedOptionIds[0]
      : null;
  const selected = new Set(isSingle ? [] : attempt?.selectedOptionIds ?? []);

  if (question.options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No options available.</p>
    );
  }

  return (
    <div className="mt-5 flex flex-col gap-2.5">
      {isSingle ? (
        <RadioGroup
          aria-label="Answer options"
          value={picked === null ? "" : String(picked)}
          onValueChange={(next) => !locked && onChange([Number(next)])}
          disabled={locked}
          className="gap-2.5"
        >
          {question.options.map((option, index) => {
            const id = `${question.id}-option-${index}`;
            const active = picked === index;
            const label = OPTION_LABELS[index] ?? String(index + 1);
            return (
              <label
                key={id}
                htmlFor={id}
                className={cn(
                  "flex min-h-15 cursor-pointer items-center gap-3.5 rounded-[18px] border bg-card text-left text-lg transition-colors",
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-muted/40",
                )}
              >
                <RadioGroupItem
                  id={id}
                  value={String(index)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-7.5 shrink-0 items-center justify-center rounded-full text-sm",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {label}
                </span>
                <MathContent html={option} className="min-w-0 flex-1" />
                <span className="sr-only">Option {label}</span>
              </label>
            );
          })}
        </RadioGroup>
      ) : (
        <div
          role="group"
          aria-label="Answer options"
          className="flex flex-col gap-2.5"
        >
          {question.options.map((option, index) => {
            const id = `${question.id}-option-${index}`;
            const active = selected.has(index);
            const label = OPTION_LABELS[index] ?? String(index + 1);
            return (
              <label
                key={id}
                htmlFor={id}
                className={cn(
                  "flex min-h-15 cursor-pointer items-center gap-3.5 rounded-[18px] border bg-card text-left text-lg transition-colors",
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-muted/40",
                )}
              >
                <Checkbox
                  id={id}
                  checked={active}
                  disabled={locked}
                  onCheckedChange={(checked) => {
                    if (locked) return;
                    const next = new Set(selected);
                    if (checked) next.add(index);
                    else next.delete(index);
                    onChange([...next].sort((a, b) => a - b));
                  }}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-7.5 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {label}
                </span>
                <MathContent html={option} className="min-w-0 flex-1" />
                <span className="sr-only">Option {label}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
