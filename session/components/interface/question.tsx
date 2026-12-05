"use client";

import { htmlToText } from "@/bank/helpers/exports";
import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
  type Question as QuestionModel,
} from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle } from "lucide-react";

import {
  ChoiceAttempt,
  NumericAttempt,
  ShortAnswerAttempt,
  TrueFalseAttempt,
  type SessionAttempt,
} from "@/session/schema/attempt";
import { gradeAttempt } from "@/session/lib/grade";
import type { SessionMode } from "@/session/schema/session";
import ChoiceQuestion from "./question-types/choice-question";
import NumericQuestion from "./question-types/numeric-question";
import ShortAnswerQuestion from "./question-types/short-answer-question";
import TrueFalseQuestion from "./question-types/true-false-question";

interface QuestionProps {
  question: QuestionModel;
  attempt?: SessionAttempt;
  sessionId: string;
  examId: string;
  userId: string;
  sessionMode: SessionMode;
  immediateFeedback: boolean;
  sessionSubmittedAt: number | null;
  onChange: (attempt: SessionAttempt) => void;
  className?: string;
  /** Mapping from displayed option index to canonical option index. */
  optionOrderShown?: number[];
}

export default function Question({
  question,
  attempt,
  sessionId,
  examId,
  userId,
  sessionMode,
  immediateFeedback,
  sessionSubmittedAt,
  onChange,
  className,
  optionOrderShown,
}: QuestionProps) {
  const presentedAt = attempt?.presentedAt ?? Date.now();
  const locked = attempt?.submittedAt != null || sessionSubmittedAt != null;
  const isExamImmediate = sessionMode === "exam" && immediateFeedback;

  const showFeedback =
    attempt?.submittedAt != null &&
    (immediateFeedback || sessionSubmittedAt != null);
  const grade = showFeedback && attempt ? gradeAttempt(question, attempt) : null;

  const type = (() => {
    if (question instanceof Choice) {
      return (
        <ChoiceQuestion
          key={question.id}
          question={question}
          attempt={attempt instanceof ChoiceAttempt ? attempt : undefined}
          locked={locked}
          optionOrderShown={optionOrderShown}
          feedback={
            showFeedback
              ? { show: true, correctIndices: question.correctIndices }
              : undefined
          }
          onChange={(selectedOptionIds) => {
            const now = Date.now();
            const shouldCommit =
              isExamImmediate && question.selectionMode === "one";
            return onChange(
              new ChoiceAttempt({
                id: attempt?.id,
                userId,
                sessionId,
                examId,
                questionId: question.id,
                questionVersion: 1,
                questionType: "choice",
                sessionMode,
                immediateFeedback,
                presentedAt,
                submittedAt: shouldCommit
                  ? now
                  : (attempt?.submittedAt ?? null),
                firstAnsweredAt:
                  attempt?.firstAnsweredAt ??
                  (selectedOptionIds.length > 0 ? now : null),
                lastInteractedAt: now,
                flagged: attempt?.flagged ?? false,
                selectedOptionIds,
              }),
            );
          }}
        />
      );
    }

    if (question instanceof TrueFalse) {
      return (
        <TrueFalseQuestion
          key={question.id}
          question={question}
          attempt={attempt instanceof TrueFalseAttempt ? attempt : undefined}
          locked={locked}
          feedback={
            showFeedback
              ? { show: true, correctValue: question.isTrue }
              : undefined
          }
          onChange={(value) => {
            const now = Date.now();
            return onChange(
              new TrueFalseAttempt({
                id: attempt?.id,
                userId,
                sessionId,
                examId,
                questionId: question.id,
                questionVersion: 1,
                questionType: "true_false",
                sessionMode,
                immediateFeedback,
                presentedAt,
                submittedAt: isExamImmediate
                  ? now
                  : (attempt?.submittedAt ?? null),
                firstAnsweredAt: attempt?.firstAnsweredAt ?? now,
                lastInteractedAt: now,
                flagged: attempt?.flagged ?? false,
                value,
              }),
            );
          }}
        />
      );
    }

    if (question instanceof ShortAnswer) {
      return (
        <ShortAnswerQuestion
          key={question.id}
          question={question}
          attempt={
            attempt instanceof ShortAnswerAttempt ? attempt : undefined
          }
          locked={locked}
          feedback={
            showFeedback ? { show: true, correct: grade?.correct ?? false } : undefined
          }
          onChange={(text) => {
            const now = Date.now();
            return onChange(
              new ShortAnswerAttempt({
                id: attempt?.id,
                userId,
                sessionId,
                examId,
                questionId: question.id,
                questionVersion: 1,
                questionType: "short_answer",
                sessionMode,
                immediateFeedback,
                presentedAt,
                submittedAt: attempt?.submittedAt ?? null,
                firstAnsweredAt:
                  attempt?.firstAnsweredAt ??
                  (htmlToText(text).trim() ? now : null),
                lastInteractedAt: now,
                flagged: attempt?.flagged ?? false,
                text,
              }),
            );
          }}
        />
      );
    }

    if (question instanceof Numeric) {
      return (
        <NumericQuestion
          key={question.id}
          question={question}
          attempt={attempt instanceof NumericAttempt ? attempt : undefined}
          locked={locked}
          feedback={
            showFeedback ? { show: true, correct: grade?.correct ?? false } : undefined
          }
          onChange={(value) => {
            const now = Date.now();
            return onChange(
              new NumericAttempt({
                id: attempt?.id,
                userId,
                sessionId,
                examId,
                questionId: question.id,
                questionVersion: 1,
                questionType: "numeric",
                sessionMode,
                immediateFeedback,
                presentedAt,
                submittedAt: attempt?.submittedAt ?? null,
                firstAnsweredAt:
                  attempt?.firstAnsweredAt ?? (value !== null ? now : null),
                lastInteractedAt: now,
                flagged: attempt?.flagged ?? false,
                value,
              }),
            );
          }}
        />
      );
    }

    return null;
  })();

  const isChoiceLike =
    question instanceof Choice || question instanceof TrueFalse;
  const hasExplanation = (() => {
    const html = question.explanation;
    if (!html) return false;
    if (/<(img|hr|iframe|math|svg|video|audio|figure)\b/i.test(html)) return true;
    const text = html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .trim();
    return text.length > 0;
  })();

  const correctAnswerText = (() => {
    if (!showFeedback || grade?.correct) return null;
    if (question instanceof ShortAnswer) {
      return question.acceptableAnswers[0] ?? null;
    }
    if (question instanceof Numeric) {
      const tolerance = question.tolerance ?? 0;
      return tolerance > 0
        ? `${question.correctValue} (±${tolerance})`
        : String(question.correctValue);
    }
    return null;
  })();

  return (
    <section className={cn("flex flex-col", className)}>
      <MathContent
        html={question.body}
        className="text-2xl font-semibold leading-[1.2] tracking-tight text-foreground"
      />

      {showFeedback && !isChoiceLike && (
        <div
          className={cn(
            "mt-4 flex items-start gap-3 rounded-[18px] border px-4 py-3",
            grade?.correct
              ? "border-success/30 bg-success-soft text-success-soft-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
          role="status"
          aria-live="polite"
        >
          <div
            className={cn(
              "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
              grade?.correct
                ? "bg-success text-success-foreground"
                : "bg-destructive text-destructive-foreground",
            )}
          >
            {grade?.correct ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <XCircle className="size-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-6">
              {grade?.label ?? "Submitted"}
            </p>
            {correctAnswerText ? (
              <div className="mt-1 text-sm text-foreground/80">
                <span className="font-medium">Correct answer: </span>
                <MathContent
                  html={correctAnswerText}
                  className="mt-0.5 text-sm leading-relaxed text-foreground/90"
                />
              </div>
            ) : null}
          </div>
        </div>
      )}

      {type}

      {showFeedback && hasExplanation && (
        <div className="mt-4 rounded-[20px] border border-border bg-card px-4 py-4">
          <p className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground">
            WHY
          </p>
          <MathContent
            html={question.explanation ?? ""}
            className="mt-2 text-[15px] leading-relaxed text-foreground"
          />
        </div>
      )}
    </section>
  );
}
