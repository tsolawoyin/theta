"use client";

import { useState } from "react";
import { v4 } from "uuid";
import { Check, Plus, RotateCcw, Trash2, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { htmlToText } from "@/bank/helpers/exports";
import type { QuestionStudyProps } from "@/bank/question-types/study-registry";
import { ShortAnswer } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";

/** Normalize for comparison: strip HTML, trim, collapse whitespace, lowercase. */
function normalizeAnswer(value: string): string {
  return htmlToText(value).trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export default function ShortAnswerStudy({ question, editMode, onPatch }: QuestionStudyProps) {
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState(false);

  if (!(question instanceof ShortAnswer)) return null;

  const normalized = normalizeAnswer(draft);
  const isCorrect =
    checked &&
    normalized.length > 0 &&
    question.acceptableAnswers.some((answer) => normalizeAnswer(answer) === normalized);

  const updateAnswer = (index: number, value: string) => {
    const next = [...question.acceptableAnswers];
    next[index] = value;
    onPatch(question.patch({ acceptableAnswers: next }));
  };

  const addAnswer = () => {
    onPatch(question.patch({ acceptableAnswers: [...question.acceptableAnswers, ""] }));
  };

  const removeAnswer = (index: number) => {
    if (question.acceptableAnswers.length <= 1) return;
    onPatch(
      question.patch({
        acceptableAnswers: question.acceptableAnswers.filter((_, i) => i !== index),
      }),
    );
  };

  return (
    <>
      {editMode ? (
        <div className="flex flex-col gap-2 px-3">
          <p className="font-mono text-[12px] text-muted-foreground">
            Accepted answers · any one of these is marked correct
          </p>
          {question.acceptableAnswers.map((answer, index) => (
            <div key={`${question.id}-answer-${index}`} className="flex items-center gap-1">
              <span className="w-5 shrink-0 font-mono text-[12px] text-muted-foreground">
                {index + 1}.
              </span>
              <Input
                value={answer}
                onChange={(ev) => updateAnswer(index, ev.target.value)}
                className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-[14px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                aria-label={`Acceptable answer ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => removeAnswer(index)}
                disabled={question.acceptableAnswers.length <= 1}
                aria-label={`Delete acceptable answer ${index + 1}`}
                className="flex size-9 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={addAnswer}
            className="mt-1 h-9 gap-1.5 rounded-lg border border-border bg-background text-[13px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <Plus className="size-3.5" />
            Add acceptable answer
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 px-3">
          <Input
            value={draft}
            onChange={(ev) => {
              setDraft(ev.target.value);
              setChecked(false);
            }}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" && !checked && normalized.length > 0) {
                setChecked(true);
              }
            }}
            disabled={checked}
            placeholder="Type your answer"
            aria-label="Your answer"
            className="h-11 rounded-xl border border-border bg-card px-3 text-[14px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          />
          <div className="flex items-center gap-2">
            {checked ? (
              <button
                type="button"
                onClick={() => {
                  setDraft("");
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
                disabled={normalized.length === 0}
                onClick={() => setChecked(true)}
                className="min-h-9 rounded-xl border border-primary bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
              >
                Check answer
              </button>
            )}
            {checked && (
              <span
                className={cn(
                  "flex items-center gap-1 text-[13px] font-semibold",
                  isCorrect ? "text-correct-foreground" : "text-destructive",
                )}
              >
                {isCorrect ? <Check className="size-4" /> : <X className="size-4" />}
                {isCorrect ? "Correct" : "Not quite"}
              </span>
            )}
          </div>
          {checked && !isCorrect && (
            <p className="text-[13px] leading-[1.4] text-muted-foreground">
              Accepted:{" "}
              {question.acceptableAnswers.map((answer, index) => (
                <span key={index}>
                  {index > 0 && " · "}
                  <MathContent html={answer} className="inline" />
                </span>
              ))}
            </p>
          )}
        </div>
      )}

      {question.explanation && (
        <div className="px-3 pt-2 text-[14px] leading-[1.4]">
          <MathContent
            html={question.explanation}
            className={cn(
              "whitespace-pre-line",
              !checked && !editMode ? "blur-sm select-none" : "",
            )}
          />
        </div>
      )}
    </>
  );
}
