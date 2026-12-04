import { useCallback, useEffect, useState } from "react";

import type { QuestionId } from "@/bank/schema/constant";
import {
  ChoiceAttempt,
  NumericAttempt,
  ShortAnswerAttempt,
  TrueFalseAttempt,
  type SessionAttempt,
} from "../schema/attempt";
import type { ExamId } from "../schema/exam";
import type { SessionId } from "../schema/session";

export type AttemptKey = `${ExamId}:${QuestionId}`;
type AttemptMap = Map<AttemptKey, SessionAttempt>;

export function makeAttemptKey(
  examId: ExamId,
  questionId: QuestionId,
): AttemptKey {
  return `${examId}:${questionId}`;
}

export function withSubmittedAt(attempt: SessionAttempt, submittedAt: number): SessionAttempt {
  const common = {
    id: attempt.id,
    userId: attempt.userId,
    sessionId: attempt.sessionId,
    examId: attempt.examId,
    questionId: attempt.questionId,
    questionVersion: attempt.questionVersion,
    sessionMode: attempt.sessionMode,
    immediateFeedback: attempt.immediateFeedback,
    presentedAt: attempt.presentedAt,
    submittedAt,
    firstAnsweredAt: attempt.firstAnsweredAt,
    lastInteractedAt: attempt.lastInteractedAt,
    flagged: attempt.flagged,
  };

  if (attempt instanceof ChoiceAttempt) {
    return new ChoiceAttempt({
      ...common,
      questionType: "choice",
      selectedOptionIds: attempt.selectedOptionIds,
      optionOrderShown: attempt.optionOrderShown,
    });
  }

  if (attempt instanceof TrueFalseAttempt) {
    return new TrueFalseAttempt({
      ...common,
      questionType: "true_false",
      value: attempt.value,
    });
  }

  if (attempt instanceof ShortAnswerAttempt) {
    return new ShortAnswerAttempt({
      ...common,
      questionType: "short_answer",
      text: attempt.text,
    });
  }

  return new NumericAttempt({
    ...common,
    questionType: "numeric",
    value: attempt.value,
  });
}

export function useAttempts(sessionId: SessionId | null | undefined) {
  const [attempts, setAttempts] = useState<AttemptMap>(new Map());

  // Attempts belong to a session; clear local state when the session changes.
  useEffect(() => {
    // This one is clear
    setAttempts(new Map());
  }, [sessionId]);

  const getAttempt = useCallback(
    (examId: ExamId, questionId: QuestionId) => {
      return attempts.get(makeAttemptKey(examId, questionId));
    },
    [attempts],
  );

  const upsertAttempt = useCallback((attempt: SessionAttempt) => {
    // Everything is happening inside a setAttempts, which makes things quite interesting and cool.
    setAttempts((prev) => {
      // copy old attempts map
      const next = new Map(prev);
      // set the new attempt on it
      next.set(makeAttemptKey(attempt.examId, attempt.questionId), attempt);
      // and return
      return next;
    });
  }, []);

  const setSessionAttempts = useCallback((nextAttempts: SessionAttempt[]) => {
    setAttempts(
      new Map(
        nextAttempts.map((attempt) => [
          makeAttemptKey(attempt.examId, attempt.questionId),
          attempt,
        ]),
      ),
    );
  }, []);

  const clearAttempts = useCallback(() => {
    setAttempts(new Map());
  }, []);

  const submitAllUnsubmitted = useCallback((submittedAt: number = Date.now()) => {
    setAttempts((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const [key, attempt] of next) {
        if (attempt.submittedAt === null) {
          next.set(key, withSubmittedAt(attempt, submittedAt));
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  return {
    attempts,
    getAttempt,
    upsertAttempt,
    setSessionAttempts,
    clearAttempts,
    submitAllUnsubmitted,
  };
}

// Backward-compatible name for the earlier stub.
export const useAttempt = useAttempts;
