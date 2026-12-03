"use client";

import { useCallback, useMemo, useState } from "react";

import type { QuestionId } from "@/bank/schema/constant";
import type { Question } from "@/bank/schema/question";
import {
  answeredQuestionIds,
  createAttempt,
  latestAttemptForQuestion,
  withResponse,
  type Attempt,
  type AttemptGrading,
  type AttemptId,
  type FsrsEvidence,
  type IrtEvidence,
  type QuestionResponse,
} from "@/session/schema/attempt";
import type { ExamId } from "@/session/schema/exam";
import type { SessionId } from "@/session/schema/session";

export function useAttempts(sessionId: SessionId) {
  const [attempts, setAttempts] = useState<Map<AttemptId, Attempt>>(
    () => new Map(),
  );

  const patchAttempt = useCallback(
    (attemptId: AttemptId, patch: (attempt: Attempt) => Attempt) => {
      setAttempts((current) => {
        const attempt = current.get(attemptId);
        if (!attempt) return current;

        const next = new Map(current);
        next.set(attemptId, patch(attempt));
        return next;
      });
    },
    [],
  );

  const recordResponse = useCallback(
    (examId: ExamId, question: Question, response: QuestionResponse) => {
      setAttempts((current) => {
        const existing = latestAttemptForQuestion(current, question.id);
        const attempt = existing
          ? withResponse(existing, response)
          : withResponse(
              createAttempt({
                sessionId,
                examId,
                question,
              }),
              response,
            );

        const next = new Map(current);
        next.set(attempt.id, attempt);
        return next;
      });
    },
    [sessionId],
  );

  const gradeAttempt = useCallback(
    (attemptId: AttemptId, grading: AttemptGrading) => {
      patchAttempt(attemptId, (attempt) => ({
        ...attempt,
        grading,
        updatedAt: new Date(),
      }));
    },
    [patchAttempt],
  );

  const attachIrt = useCallback(
    (attemptId: AttemptId, irt: IrtEvidence | null) => {
      patchAttempt(attemptId, (attempt) => ({
        ...attempt,
        irt,
        updatedAt: new Date(),
      }));
    },
    [patchAttempt],
  );

  const attachFsrs = useCallback(
    (attemptId: AttemptId, fsrs: FsrsEvidence | null) => {
      patchAttempt(attemptId, (attempt) => ({
        ...attempt,
        fsrs,
        updatedAt: new Date(),
      }));
    },
    [patchAttempt],
  );

  const latestForQuestion = useCallback(
    (questionId: QuestionId) => latestAttemptForQuestion(attempts, questionId),
    [attempts],
  );

  const answeredIds = useMemo(() => answeredQuestionIds(attempts), [attempts]);

  return {
    attempts,
    answeredIds,
    latestForQuestion,
    recordResponse,
    gradeAttempt,
    attachIrt,
    attachFsrs,
  };
}
