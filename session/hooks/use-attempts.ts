import { useCallback, useEffect, useState } from "react";

import type { QuestionId } from "@/bank/schema/constant";
import type { SessionAttempt } from "../schema/attempt";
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

  // Yeah, we can definitely extend this

  return {
    attempts,
    getAttempt,
    upsertAttempt,
    setSessionAttempts,
    clearAttempts,
  };
}

// Backward-compatible name for the earlier stub.
export const useAttempt = useAttempts;
