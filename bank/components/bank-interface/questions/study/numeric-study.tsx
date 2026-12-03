"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import type { QuestionStudyProps } from "@/bank/question-types/study-registry";
import { Numeric } from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";

export default function NumericStudy({ question, editMode, onPatch }: QuestionStudyProps) {
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState(false);
  // Keep the edit fields as strings so intermediate states like "28." don't
  // get reset to a parsed number on every keystroke.
  const [valueDraft, setValueDraft] = useState(
    question instanceof Numeric ? String(question.correctValue) : "",
  );
  const [toleranceDraft, setToleranceDraft] = useState(
    question instanceof Numeric ? String(question.tolerance) : "0",
  );

  if (!(question instanceof Numeric)) return null;

  const parsed = draft.trim() === "" ? NaN : Number(draft);
  const isCorrect =
    checked &&
    Number.isFinite(parsed) &&
    Math.abs(parsed - question.correctValue) <= question.tolerance;

  return (
    <>
      {editMode ? (
        <div className="grid grid-cols-1 gap-2 px-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 font-mono text-[12px] text-muted-foreground">Correct value</p>
            <Input
              type="number"
              step="any"
              value={valueDraft}
              onChange={(ev) => {
                const raw = ev.target.value;
                setValueDraft(raw);
                const parsed = raw === "" ? NaN : Number(raw);
                if (Number.isFinite(parsed)) onPatch(question.patch({ correctValue: parsed }));
              }}
              className="h-10 rounded-lg border border-border bg-card px-3 text-[14px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              aria-label="Correct value"
            />
          </div>
          <div>
            <p className="mb-1 font-mono text-[12px] text-muted-foreground">
              Tolerance (0 = exact)
            </p>
            <Input
              type="number"
              step="any"
              min="0"
              value={toleranceDraft}
              onChange={(ev) => {
                const raw = ev.target.value;
                setToleranceDraft(raw);
                const parsed = raw === "" ? 0 : Number(raw);
                if (Number.isFinite(parsed) && parsed >= 0) {
                  onPatch(question.patch({ tolerance: parsed }));
                }
              }}
              className="h-10 rounded-lg border border-border bg-card px-3 text-[14px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              aria-label="Tolerance"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 px-3">
          <Input
            type="number"
            step="any"
            value={draft}
            onChange={(ev) => {
              setDraft(ev.target.value);
              setChecked(false);
            }}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" && !checked && Number.isFinite(parsed)) {
                setChecked(true);
              }
            }}
            disabled={checked}
            placeholder="Type your numeric answer"
            aria-label="Your numeric answer"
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
                disabled={!Number.isFinite(parsed)}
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
              Correct answer:{" "}
              <span className="font-semibold text-foreground">
                {question.correctValue}
                {question.tolerance > 0 && ` ± ${question.tolerance}`}
              </span>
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
