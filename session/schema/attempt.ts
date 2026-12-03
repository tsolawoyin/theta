import { v4 } from "uuid";

import { questionTypeFor, type QuestionType } from "@/bank/question-types";
import type { QuestionId } from "@/bank/schema/constant";
import type { Question } from "@/bank/schema/question";
import type { ExamId } from "./exam";
import type { SessionId } from "./session";

export type AttemptId = string;

export type ChoiceOneResponse = {
  kind: "choice-one";
  optionIndex: number;
};

export type ChoiceAnyResponse = {
  kind: "choice-any";
  optionIndices: number[];
};

export type ChoiceResponse = ChoiceOneResponse | ChoiceAnyResponse;

export type TrueFalseResponse = {
  kind: "true-false";
  value: boolean;
};

export type ShortAnswerResponse = {
  kind: "short-answer";
  text: string;
};

export type NumericResponse = {
  kind: "numeric";
  raw: string;
  value: number | null;
};

export type QuestionResponse =
  | ChoiceResponse
  | TrueFalseResponse
  | ShortAnswerResponse
  | NumericResponse;

export type GradingMethod = "exact" | "tolerance" | "set-overlap" | "manual";

export type FsrsState = "new" | "learning" | "review" | "relearning";
export type FsrsRating = 1 | 2 | 3 | 4;

/** IRT evidence is a snapshot; the ability estimate itself lives elsewhere. */
export interface IrtEvidence {
  item: {
    a: number;
    b: number;
    c: number;
  };
  thetaBefore: number;
  probabilityCorrect: number;
  scoredResponse: 0 | 1;
  thetaAfter?: number;
}

/** FSRS evidence is a review snapshot, not the canonical card state. */
export interface FsrsEvidence {
  rating: FsrsRating | null;
  cardStateBefore: FsrsState;
  cardStateAfter: FsrsState;
  scheduledDays: number | null;
  dueAt: Date | null;
  reviewLogId?: string;
}

export interface AttemptTiming {
  firstViewedAt: Date | null;
  lastViewedAt: Date | null;
  timeSpentMs: number;
  responseLatencyMs: number | null;
}

export interface AttemptGrading {
  score: number | null;
  isCorrect: boolean | null;
  method: GradingMethod | null;
  gradedAt: Date | null;
}

export interface Attempt {
  id: AttemptId;

  sessionId: SessionId;
  examId: ExamId;
  questionId: QuestionId;
  questionType: QuestionType;
  questionVersion?: string;

  attemptNumber: number;
  supersedes?: AttemptId | null;

  response: QuestionResponse | null;

  createdAt: Date;
  startedAt: Date;
  answeredAt: Date | null;
  updatedAt: Date;

  timing: AttemptTiming;
  grading: AttemptGrading;

  irt: IrtEvidence | null;
  fsrs: FsrsEvidence | null;
}

interface CreateAttemptParams {
  sessionId: SessionId;
  examId: ExamId;
  question: Question;
  questionVersion?: string;
  attemptNumber?: number;
  startedAt?: Date;
}

export function createAttempt({
  sessionId,
  examId,
  question,
  questionVersion,
  attemptNumber = 1,
  startedAt = new Date(),
}: CreateAttemptParams): Attempt {
  return {
    id: v4(),
    sessionId,
    examId,
    questionId: question.id,
    questionType: questionTypeFor(question),
    questionVersion,
    attemptNumber,
    supersedes: null,
    response: null,
    createdAt: startedAt,
    startedAt,
    answeredAt: null,
    updatedAt: startedAt,
    timing: {
      firstViewedAt: startedAt,
      lastViewedAt: startedAt,
      timeSpentMs: 0,
      responseLatencyMs: null,
    },
    grading: {
      score: null,
      isCorrect: null,
      method: null,
      gradedAt: null,
    },
    irt: null,
    fsrs: null,
  };
}

/** Changing a response invalidates any grade or algorithm evidence on it. */
export function withResponse(
  attempt: Attempt,
  response: QuestionResponse,
  at = new Date(),
): Attempt {
  return {
    ...attempt,
    response,
    answeredAt: attempt.answeredAt ?? at,
    updatedAt: at,
    timing: {
      ...attempt.timing,
      lastViewedAt: at,
      responseLatencyMs:
        attempt.timing.firstViewedAt === null
          ? null
          : at.getTime() - attempt.timing.firstViewedAt.getTime(),
    },
    grading: {
      score: null,
      isCorrect: null,
      method: null,
      gradedAt: null,
    },
    irt: null,
    fsrs: null,
  };
}

export function isAnswered(attempt: Attempt): boolean {
  return attempt.response !== null;
}

export function latestAttemptForQuestion(
  attempts: ReadonlyMap<AttemptId, Attempt>,
  questionId: QuestionId,
): Attempt | null {
  let latest: Attempt | null = null;

  for (const attempt of attempts.values()) {
    if (attempt.questionId !== questionId) continue;
    if (
      latest === null ||
      attempt.attemptNumber > latest.attemptNumber ||
      (attempt.attemptNumber === latest.attemptNumber &&
        attempt.updatedAt.getTime() > latest.updatedAt.getTime())
    ) {
      latest = attempt;
    }
  }

  return latest;
}

export function answeredQuestionIds(
  attempts: ReadonlyMap<AttemptId, Attempt>,
): Set<QuestionId> {
  const answered = new Set<QuestionId>();
  for (const attempt of attempts.values()) {
    if (isAnswered(attempt)) answered.add(attempt.questionId);
  }
  return answered;
}
