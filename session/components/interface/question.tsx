"use client";

import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
  type Question as QuestionModel,
} from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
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
}: QuestionProps) {
  const presentedAt = attempt?.presentedAt ?? Date.now();
  const locked = attempt?.submittedAt != null;
  const isExamImmediate = sessionMode === "exam" && immediateFeedback;

  const type = (() => {
    if (question instanceof Choice) {
      return (
        <ChoiceQuestion
          key={question.id}
          question={question}
          attempt={attempt instanceof ChoiceAttempt ? attempt : undefined}
          locked={locked}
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
                optionOrderShown: question.options.map((_, index) => index),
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
                  attempt?.firstAnsweredAt ?? (text.trim() ? now : null),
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

  const showFeedback =
    attempt?.submittedAt != null &&
    (immediateFeedback || sessionSubmittedAt != null);
  const grade = showFeedback && attempt ? gradeAttempt(question, attempt) : null;

  return (
    <section className={cn("flex flex-col", className)}>
      <MathContent
        html={question.body}
        className="text-2xl font-semibold leading-[1.2] tracking-tight text-foreground"
      />
      {type}

      {showFeedback && (
        <div
          className={cn(
            "mt-5 rounded-[18px] border px-4 py-3 text-sm",
            grade?.correct
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
        >
          <p className="font-semibold">{grade?.label ?? "Submitted"}</p>
          {question.explanation && (
            <MathContent
              html={question.explanation}
              className="mt-2 text-sm leading-relaxed text-foreground/90"
            />
          )}
        </div>
      )}
    </section>
  );
}
