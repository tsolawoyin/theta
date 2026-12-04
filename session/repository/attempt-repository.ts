import type { QbaseDatabase, LocalSessionAttempt } from "@/lib/dexie/db";
import type { SessionId } from "../schema/session";
import { enqueueLocalWrite } from "./local-writes";
import {
  ChoiceAttempt,
  NumericAttempt,
  ShortAnswerAttempt,
  TrueFalseAttempt,
  type SessionAttempt,
} from "../schema/attempt";

function toRow(attempt: SessionAttempt): LocalSessionAttempt {
  const base = {
    id: attempt.id,
    user_id: attempt.userId,
    session_id: attempt.sessionId,
    exam_id: attempt.examId,
    question_id: attempt.questionId,
    question_version: attempt.questionVersion,
    question_type: attempt.questionType,
    session_mode: attempt.sessionMode,
    immediate_feedback: attempt.immediateFeedback,
    presented_at: attempt.presentedAt ? new Date(attempt.presentedAt).toISOString() : null,
    submitted_at: attempt.submittedAt ? new Date(attempt.submittedAt).toISOString() : null,
    first_answered_at: attempt.firstAnsweredAt ? new Date(attempt.firstAnsweredAt).toISOString() : null,
    last_interacted_at: attempt.lastInteractedAt ? new Date(attempt.lastInteractedAt).toISOString() : null,
    flagged: attempt.flagged,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _dirty: true,
  };

  if (attempt instanceof ChoiceAttempt) {
    return { ...base, answer: { selectedOptionIds: attempt.selectedOptionIds } };
  }
  if (attempt instanceof TrueFalseAttempt) {
    return { ...base, answer: { value: attempt.value } };
  }
  if (attempt instanceof ShortAnswerAttempt) {
    return { ...base, answer: { text: attempt.text } };
  }
  return { ...base, answer: { value: (attempt as NumericAttempt).value } };
}

function fromRow(row: LocalSessionAttempt): SessionAttempt {
  const base = {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    examId: row.exam_id,
    questionId: row.question_id,
    questionVersion: row.question_version,
    sessionMode: row.session_mode,
    immediateFeedback: row.immediate_feedback,
    presentedAt: row.presented_at ? new Date(row.presented_at).getTime() : Date.now(),
    submittedAt: row.submitted_at ? new Date(row.submitted_at).getTime() : null,
    firstAnsweredAt: row.first_answered_at ? new Date(row.first_answered_at).getTime() : null,
    lastInteractedAt: row.last_interacted_at ? new Date(row.last_interacted_at).getTime() : null,
    flagged: row.flagged,
  };

  const answer = (row.answer ?? {}) as Record<string, unknown>;

  if (row.question_type === "choice") {
    return new ChoiceAttempt({
      ...base,
      questionType: "choice",
      selectedOptionIds: Array.isArray(answer.selectedOptionIds)
        ? (answer.selectedOptionIds as number[])
        : [],
    });
  }
  if (row.question_type === "true_false") {
    return new TrueFalseAttempt({
      ...base,
      questionType: "true_false",
      value: typeof answer.value === "boolean" ? answer.value : null,
    });
  }
  if (row.question_type === "short_answer") {
    return new ShortAnswerAttempt({
      ...base,
      questionType: "short_answer",
      text: typeof answer.text === "string" ? answer.text : "",
    });
  }
  return new NumericAttempt({
    ...base,
    questionType: "numeric",
    value: typeof answer.value === "number" ? answer.value : null,
  });
}

export function saveAttempt(db: QbaseDatabase, attempt: SessionAttempt) {
  return enqueueLocalWrite(async () => {
    await db.attempts.put(toRow(attempt));
  });
}

export function saveAttempts(db: QbaseDatabase, attempts: SessionAttempt[]) {
  if (attempts.length === 0) return Promise.resolve();
  return enqueueLocalWrite(async () => {
    await db.attempts.bulkPut(attempts.map(toRow));
  });
}

export async function loadAttempts(
  db: QbaseDatabase,
  sessionId: SessionId,
): Promise<SessionAttempt[]> {
  const rows = await db.attempts.where("session_id").equals(sessionId).toArray();
  return rows.map(fromRow);
}
