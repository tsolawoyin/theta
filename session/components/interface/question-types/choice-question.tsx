"use client";

import FieldLabel from "@/components/design/field-label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Choice } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
import type { ChoiceResponse } from "@/session/schema/attempt";

const OPTION_LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const optionClass =
  "flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted/60 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30";
const activeOptionClass = "border-primary bg-primary/10";

function badgeClass(active: boolean): string {
  return cn(
    "flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors",
    active
      ? "bg-primary text-primary-foreground"
      : "bg-muted text-muted-foreground",
  );
}

export default function ChoiceQuestion({
  question,
  value,
  onChange,
}: {
  question: Choice;
  value: ChoiceResponse | null;
  onChange: (response: ChoiceResponse) => void;
}) {
  const isSingle = question.selectionMode === "one";
  const picked = value?.kind === "choice-one" ? value.optionIndex : null;
  const selected =
    value?.kind === "choice-any" ? new Set(value.optionIndices) : new Set<number>();

  if (question.options.length === 0) {
    return <p className="text-[14px] text-muted-foreground">No options available.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel hint={isSingle ? "Select one" : "Select all that apply"}>
        Options
      </FieldLabel>

      {isSingle ? (
        <RadioGroup
          aria-label="Answer options"
          value={picked === null ? "" : String(picked)}
          onValueChange={(next) =>
            onChange({ kind: "choice-one", optionIndex: Number(next) })
          }
          className="gap-2"
        >
          {question.options.map((option, index) => {
            const id = `${question.id}-option-${index}`;
            const active = picked === index;
            const label = OPTION_LABELS[index] ?? String(index + 1);
            return (
              <label
                key={id}
                htmlFor={id}
                className={cn(optionClass, active && activeOptionClass)}
              >
                <RadioGroupItem id={id} value={String(index)} className="sr-only" />
                <span className={badgeClass(active)} aria-hidden="true">
                  {label}
                </span>
                <MathContent html={option} className="min-w-0 flex-1" />
                <span className="sr-only">Option {label}</span>
              </label>
            );
          })}
        </RadioGroup>
      ) : (
        <div role="group" aria-label="Answer options" className="flex flex-col gap-2">
          {question.options.map((option, index) => {
            const id = `${question.id}-option-${index}`;
            const active = selected.has(index);
            const label = OPTION_LABELS[index] ?? String(index + 1);
            return (
              <label
                key={id}
                htmlFor={id}
                className={cn(optionClass, active && activeOptionClass)}
              >
                <Checkbox
                  id={id}
                  checked={active}
                  onCheckedChange={(checked) => {
                    const next = new Set(selected);
                    if (checked) next.add(index);
                    else next.delete(index);
                    onChange({ kind: "choice-any", optionIndices: [...next] });
                  }}
                  className="sr-only"
                />
                <span className={badgeClass(active)} aria-hidden="true">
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
