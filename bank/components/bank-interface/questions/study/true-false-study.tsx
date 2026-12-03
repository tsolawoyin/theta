"use client";

import { useState } from "react";
import { Check, Circle, X } from "lucide-react";

import type { QuestionStudyProps } from "@/bank/question-types/study-registry";
import { TrueFalse } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";

const ANSWERS = [
  { value: true, label: "True" },
  { value: false, label: "False" },
];

export default function TrueFalseStudy({ question, editMode, onPatch }: QuestionStudyProps) {
  const [selected, setSelected] = useState<boolean | null>(null);

  if (!(question instanceof TrueFalse)) return null;

  const answered = selected !== null;

  return (
    <>
      <div className="flex flex-col gap-2">
        {ANSWERS.map((answer) => {
          const isCorrect = answer.value === question.isTrue;
          const isSelected = answer.value === selected;

          const stateClasses = editMode
            ? isCorrect
              ? "border border-correct-border bg-correct text-correct-foreground font-medium"
              : "border-border bg-card text-foreground hover:bg-muted"
            : !answered
              ? "border-border bg-card text-foreground hover:bg-muted"
              : isCorrect
                ? "border border-correct-border bg-correct text-correct-foreground"
                : isSelected
                  ? "border border-destructive bg-destructive/10 text-destructive"
                  : "border-border bg-card text-muted-foreground opacity-60";

          return (
            <button
              key={answer.label}
              type="button"
              onClick={() => {
                if (editMode) onPatch(question.patch({ isTrue: answer.value }));
                else if (!answered) setSelected(answer.value);
              }}
              disabled={!editMode && answered}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl border px-3 py-3 text-left text-[14px] leading-[1.4] transition-colors disabled:opacity-100",
                stateClasses,
              )}
            >
              {editMode ? (
                isCorrect ? (
                  <Check className="size-4 shrink-0" />
                ) : (
                  <Circle className="size-4 shrink-0" />
                )
              ) : answered && isCorrect ? (
                <Check className="size-4 shrink-0" />
              ) : answered && isSelected ? (
                <X className="size-4 shrink-0" />
              ) : (
                <Circle className="size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="flex-1">{answer.label}</span>
              {editMode && isCorrect && (
                <span className="shrink-0 text-[12px] font-semibold">Correct answer</span>
              )}
            </button>
          );
        })}
      </div>

      {question.explanation && (
        <div className="px-3 pt-2 text-[14px] leading-[1.4]">
          <MathContent
            html={question.explanation}
            className={cn(
              "whitespace-pre-line",
              !selected && !editMode ? "blur-sm select-none" : "",
            )}
          />
        </div>
      )}
    </>
  );
}
