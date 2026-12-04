import { useCallback, useEffect, useState } from "react";

import { useDb } from "@/app/provider/app-provider";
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
import { loadAttempts, saveAttempt, saveAttempts } from "../repository/attempt-repository";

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
  const db = useDb();
  const [attempts, setAttempts] = useState<AttemptMap>(new Map());

  const reloadAttempts = useCallback(async () => {
    if (!sessionId) return;
    const loaded = await loadAttempts(db, sessionId);
    setAttempts(
      new Map(
        loaded.map((attempt) => [
          makeAttemptKey(attempt.examId, attempt.questionId),
          attempt,
        ]),
      ),
    );
  }, [db, sessionId]);

  useEffect(() => {
    let cancelled = false;
    setAttempts(new Map());
    reloadAttempts().catch((error) => {
      if (!cancelled) console.error("Failed to load attempts", error);
    });

    return () => {
      cancelled = true;
    };
  }, [reloadAttempts]);

  const getAttempt = useCallback(
    (examId: ExamId, questionId: QuestionId) => {
      return attempts.get(makeAttemptKey(examId, questionId));
    },
    [attempts],
  );

  const upsertAttempt = useCallback(
    (attempt: SessionAttempt) => {
      setAttempts((prev) => {
        const next = new Map(prev);
        next.set(makeAttemptKey(attempt.examId, attempt.questionId), attempt);
        return next;
      });
      void saveAttempt(db, attempt).catch((error) => {
        console.error("Failed to save attempt", error);
      });
    },
    [db],
  );

  const setSessionAttempts = useCallback(
    (nextAttempts: SessionAttempt[]) => {
      setAttempts(
        new Map(
          nextAttempts.map((attempt) => [
            makeAttemptKey(attempt.examId, attempt.questionId),
            attempt,
          ]),
        ),
      );
      void saveAttempts(db, nextAttempts).catch((error) => {
        console.error("Failed to save attempts", error);
      });
    },
    [db],
  );

  const clearAttempts = useCallback(() => {
    setAttempts(new Map());
  }, []);

  const submitAllUnsubmitted = useCallback(
    (submittedAt: number = Date.now()) => {
      setAttempts((prev) => {
        let changed = false;
        const next = new Map(prev);
        const changedAttempts: SessionAttempt[] = [];
        for (const [key, attempt] of next) {
          if (attempt.submittedAt === null) {
            const submitted = withSubmittedAt(attempt, submittedAt);
            next.set(key, submitted);
            changedAttempts.push(submitted);
            changed = true;
          }
        }
        if (changedAttempts.length > 0) {
          void saveAttempts(db, changedAttempts).catch((error) => {
            console.error("Failed to save submitted attempts", error);
          });
        }
        return changed ? next : prev;
      });
    },
    [db],
  );

  return {
    attempts,
    getAttempt,
    upsertAttempt,
    setSessionAttempts,
    clearAttempts,
    submitAllUnsubmitted,
    reloadAttempts,
  };
}

// Backward-compatible name for the earlier stub.
export const useAttempt = useAttempts;
