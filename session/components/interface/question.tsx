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
  onChange: (attempt: SessionAttempt) => void;
  className?: string;
}

export default function Question({
  question,
  attempt,
  sessionId,
  examId,
  userId,
  onChange,
  className,
}: QuestionProps) {
  const presentedAt = attempt?.presentedAt ?? Date.now();

  const type = (() => {
    if (question instanceof Choice) {
      return (
        <ChoiceQuestion
          key={question.id}
          question={question}
          attempt={attempt instanceof ChoiceAttempt ? attempt : undefined}
          onChange={(selectedOptionIds) => {
            const now = Date.now();
            return onChange(
              new ChoiceAttempt({
                id: attempt?.id,
                userId,
                sessionId,
                examId,
                questionId: question.id,
                questionVersion: 1,
                questionType: "choice",
                presentedAt,
                submittedAt: attempt?.submittedAt ?? null,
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
                presentedAt,
                submittedAt: attempt?.submittedAt ?? null,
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

  return (
    <section className={cn("flex flex-col", className)}>
      <MathContent
        html={question.body}
        className="text-2xl font-semibold leading-[1.2] tracking-tight text-foreground"
      />
      {type}
    </section>
  );
}
