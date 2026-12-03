"use client";

import { useState } from "react";
import { Check, Circle, RotateCcw, X } from "lucide-react";

import type { QuestionStudyProps } from "@/bank/question-types/study-registry";
import { Choice } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function toggle(set: Set<number>, value: number): Set<number> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export default function ChoiceStudy({ question, editMode, onPatch }: QuestionStudyProps) {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [pickedSingle, setPickedSingle] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  if (!(question instanceof Choice)) return null;

  const correct = new Set(question.correctIndices);
  const isSingle = question.selectionMode === "one";

  if (editMode) {
    return (
      <>
        <div className="flex flex-col gap-2">
          {question.options.map((option, index) => {
            const isCorrect = correct.has(index);
            return (
              <button
                key={`${question.id}-option-${index}`}
                type="button"
                onClick={() => {
                  if (isSingle) {
                    onPatch(question.patch({ correctIndices: [index] }));
                  } else {
                    const next = [...toggle(correct, index)];
                    onPatch(question.patch({ correctIndices: next }));
                  }
                }}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-xl border px-3 py-3 text-left text-[14px] leading-[1.4] transition-colors",
                  isCorrect
                    ? "border border-correct-border bg-correct text-correct-foreground font-medium"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                <span className="w-4 shrink-0 pt-px font-mono text-[12px] font-medium">
                  {OPTION_LABELS[index]}.
                </span>
                {isCorrect ? (
                  <Check className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0" />
                )}
                <MathContent html={option} className="min-w-0 flex-1" />
                {isCorrect && <span className="shrink-0 text-[12px] font-semibold">Correct answer</span>}
              </button>
            );
          })}
        </div>
        {question.explanation && (
          <div className="px-3 pt-2 text-[14px] leading-[1.4]">
            <MathContent html={question.explanation} className="whitespace-pre-line" />
          </div>
        )}
      </>
    );
  }

  // Study mode. An "any" question may have zero correct options, so an empty
  // selection is a legitimate answer that must be submittable.
  const canCheck = isSingle
    ? pickedSingle !== null
    : selected.size > 0 || correct.size === 0;

  const isCorrectPick = () => {
    if (isSingle) {
      return pickedSingle !== null && correct.has(pickedSingle);
    }
    if (selected.size !== correct.size) return false;
    for (const s of selected) if (!correct.has(s)) return false;
    return true;
  };

  const feedback = isCorrectPick()
    ? correct.size === 0
      ? "Correct — All are false"
      : "Correct"
    : correct.size === 0
      ? "Not quite — All are false"
      : "Not quite";

  return (
    <>
      <div className="flex flex-col gap-2">
        {question.options.map((option, index) => {
          const isCorrect = correct.has(index);
          const isSelected = isSingle ? pickedSingle === index : selected.has(index);
          const stateClasses = !checked
            ? isSelected
              ? "border border-primary bg-accent text-foreground"
              : "border-border bg-card text-foreground hover:bg-muted"
            : isCorrect
              ? "border border-correct-border bg-correct text-correct-foreground"
              : isSelected
                ? "border border-destructive bg-destructive/10 text-destructive"
                : "border-border bg-card text-muted-foreground opacity-60";

          return (
            <button
              key={`${question.id}-option-${index}`}
              type="button"
              onClick={() => {
                if (checked) return;
                if (isSingle) setPickedSingle(index);
                else setSelected((prev) => toggle(prev, index));
              }}
              disabled={checked}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-xl border px-3 py-3 text-left text-[14px] leading-[1.4] transition-colors disabled:opacity-100",
                stateClasses,
              )}
            >
              <span className="w-4 shrink-0 pt-px font-mono text-[12px] font-medium">
                {OPTION_LABELS[index]}.
              </span>
              {checked && isCorrect ? (
                <Check className="mt-0.5 size-4 shrink-0" />
              ) : checked && isSelected ? (
                <X className="mt-0.5 size-4 shrink-0" />
              ) : (
                <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <MathContent html={option} className="min-w-0 flex-1" />
            </button>
          );
        })}
      </div>
      {!editMode && (
        <div className="flex items-center gap-2 px-3 pt-2">
          {checked ? (
            <button
              type="button"
              onClick={() => {
                setSelected(new Set());
                setPickedSingle(null);
                setChecked(false);
              }}
              className="flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-[13px] font-semibold transition-colors hover:bg-muted"
            >
              <RotateCcw className="size-3.5" />
              Try again
            </button>
          ) : (
            <button
              type="button"
              disabled={!canCheck}
              onClick={() => setChecked(true)}
              className="min-h-9 rounded-xl border border-primary bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
            >
              Check answer
            </button>
          )}
          {checked && (
            <span className="text-[13px] font-semibold text-muted-foreground">
              {feedback}
            </span>
          )}
        </div>
      )}
      {question.explanation && (
        <div className="px-3 pt-2 text-[14px] leading-[1.4]">
          <MathContent
            html={question.explanation}
            className={cn("whitespace-pre-line", !checked && !editMode ? "blur-sm select-none" : "")}
          />
        </div>
      )}
    </>
  );
}
