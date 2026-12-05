import { htmlToText } from "@/bank/helpers/exports";
import type { LocalSessionAttempt } from "@/lib/dexie/db";
import {
  ChoiceAttempt,
  NumericAttempt,
  ShortAnswerAttempt,
  TrueFalseAttempt,
  type AttemptQuestionType,
  type SessionAttempt,
} from "../schema/attempt";

/**
 * Evidence means the user actually did something with the question:
 * answered, interacted with the answer input, or flagged it.
 *
 * Merely seeing a question (or a placeholder created at submit time for the
 * reveal UI) is not evidence and must not be synced.
 */
export function answerHasEvidence(
  questionType: AttemptQuestionType,
  answer: unknown,
): boolean {
  if (!answer || typeof answer !== "object") return false;
  const payload = answer as Record<string, unknown>;

  switch (questionType) {
    case "choice":
      return (
        Array.isArray(payload.selectedOptionIds) &&
        payload.selectedOptionIds.length > 0
      );
    case "true_false":
      return typeof payload.value === "boolean";
    case "short_answer":
      return (
        typeof payload.text === "string" &&
        htmlToText(payload.text).trim().length > 0
      );
    case "numeric":
      return typeof payload.value === "number";
  }
}

export function hasAttemptEvidence(attempt: SessionAttempt): boolean {
  if (attempt.flagged) return true;
  if (attempt.firstAnsweredAt !== null) return true;
  if (attempt.lastInteractedAt !== null) return true;

  if (attempt instanceof ChoiceAttempt) {
    return answerHasEvidence("choice", {
      selectedOptionIds: attempt.selectedOptionIds,
    });
  }
  if (attempt instanceof TrueFalseAttempt) {
    return answerHasEvidence("true_false", { value: attempt.value });
  }
  if (attempt instanceof ShortAnswerAttempt) {
    return answerHasEvidence("short_answer", { text: attempt.text });
  }
  if (attempt instanceof NumericAttempt) {
    return answerHasEvidence("numeric", { value: attempt.value });
  }
  return false;
}

export function hasAttemptRowEvidence(row: LocalSessionAttempt): boolean {
  if (row.flagged) return true;
  if (row.first_answered_at !== null) return true;
  if (row.last_interacted_at !== null) return true;
  return answerHasEvidence(row.question_type, row.answer);
}
