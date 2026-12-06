"use client";

import { Check, X } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { choiceInstruction } from "@/bank/helpers/exports";
import { Choice } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
import type { ChoiceAttempt } from "@/session/schema/attempt";

const OPTION_LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

type ChoiceFeedback = {
  show: boolean;
  correctIndices: number[];
};

export default function ChoiceQuestion({
  question,
  attempt,
  locked = false,
  feedback,
  optionOrderShown,
  onChange,
}: {
  question: Choice;
  attempt?: ChoiceAttempt;
  locked?: boolean;
  feedback?: ChoiceFeedback;
  /** Mapping: displayed position -> canonical option index. Identity if absent. */
  optionOrderShown?: number[];
  /** Emits canonical option indices. */
  onChange: (selectedOptionIds: number[]) => void;
}) {
  const isSingle = question.selectionMode === "one";
  const instruction = choiceInstruction(question);
  const pickedCanonical =
    isSingle && attempt?.selectedOptionIds.length
      ? attempt.selectedOptionIds[0]
      : null;
  const selectedCanonical = new Set(
    isSingle ? [] : (attempt?.selectedOptionIds ?? []),
  );
  const showFeedback = feedback?.show ?? false;
  const correctSet = new Set(feedback?.correctIndices ?? []);

  if (question.options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No options available.</p>
    );
  }

  const displayOrder =
    optionOrderShown && optionOrderShown.length === question.options.length
      ? optionOrderShown
      : question.options.map((_, i) => i);

  const renderOption = (
    canonicalIndex: number,
    displayedPos: number,
    input: React.ReactNode,
  ) => {
    const option = question.options[canonicalIndex];
    const id = `${question.id}-option-${canonicalIndex}`;
    const active = isSingle
      ? pickedCanonical === canonicalIndex
      : selectedCanonical.has(canonicalIndex);
    const label = OPTION_LABELS[displayedPos] ?? String(displayedPos + 1);
    const isCorrectOption = correctSet.has(canonicalIndex);
    const isWrongSelection = showFeedback && active && !isCorrectOption;
    const isCorrectSelection = showFeedback && active && isCorrectOption;
    const isMissedCorrect = showFeedback && !active && isCorrectOption;

    return (
      <label
        key={id}
        htmlFor={id}
        className={cn(
          "flex min-h-15 items-center gap-3 rounded-[18px] border bg-card text-left px-3.5 text-lg transition-colors",
          !showFeedback && "cursor-pointer",
          showFeedback && "cursor-default",
          !showFeedback && active && "border-primary bg-primary/10",
          !showFeedback && !active && "border-border hover:bg-muted/40",
          (isCorrectSelection || isMissedCorrect) &&
            "border-success/60 bg-success-soft text-foreground",
          isWrongSelection &&
            "border-destructive/60 bg-destructive-soft text-foreground",
          showFeedback &&
            !isCorrectSelection &&
            !isMissedCorrect &&
            !isWrongSelection &&
            "border-border opacity-[0.55]",
        )}
      >
        {input}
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
            label
          )}
        </span>
        <MathContent html={option} className="min-w-0 flex-1 py-3.5" />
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
  };

  return (
    <div className="mt-5 flex flex-col gap-2.5">
      {!isSingle && instruction ? (
        <p className="text-[13px] font-semibold text-primary">{instruction}</p>
      ) : null}
      {isSingle ? (
        <RadioGroup
          aria-label="Answer options"
          value={pickedCanonical === null ? "" : String(pickedCanonical)}
          onValueChange={(next) => !locked && onChange([Number(next)])}
          disabled={locked}
          className="gap-2.5"
        >
          {displayOrder.map((canonicalIndex, displayedPos) =>
            renderOption(
              canonicalIndex,
              displayedPos,
              <RadioGroupItem
                id={`${question.id}-option-${canonicalIndex}`}
                value={String(canonicalIndex)}
                className="sr-only absolute"
              />,
            ),
          )}
        </RadioGroup>
      ) : (
        <div
          role="group"
          aria-label={
            instruction ? `Answer options. ${instruction}` : "Answer options"
          }
          className="flex flex-col gap-2.5"
        >
          {displayOrder.map((canonicalIndex, displayedPos) => {
            const id = `${question.id}-option-${canonicalIndex}`;
            return renderOption(
              canonicalIndex,
              displayedPos,
              <Checkbox
                id={id}
                checked={selectedCanonical.has(canonicalIndex)}
                disabled={locked}
                onCheckedChange={(checked) => {
                  if (locked) return;
                  const next = new Set(selectedCanonical);
                  if (checked) next.add(canonicalIndex);
                  else next.delete(canonicalIndex);
                  onChange([...next].sort((a, b) => a - b));
                }}
                className="sr-only absolute"
              />,
            );
          })}
        </div>
      )}
    </div>
  );
}
