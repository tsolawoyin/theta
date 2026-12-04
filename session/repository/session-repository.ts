import type { QbaseDatabase } from "@/lib/dexie/db";
import Session, { type SessionId } from "../schema/session";
import Exam from "../schema/exam";
import { enqueueLocalWrite } from "./local-writes";

export function saveSession(
  db: QbaseDatabase,
  session: Session,
  userId: string,
) {
  const now = new Date().toISOString();
  const exams = [...session.exams.values()];

  return enqueueLocalWrite(async () => {
    await db.transaction("rw", db.sessions, db.sessionExams, async () => {
      await db.sessions.put({
        id: session.id,
        user_id: userId,
        mode: session.mode,
        immediate_feedback: session.immediateFeedback,
        duration_seconds: session.durationSeconds,
        current_exam_id: session.currentExamId,
        created_at: new Date(session.createdAt).toISOString(),
        submitted_at: session.submittedAt
          ? new Date(session.submittedAt).toISOString()
          : null,
        updated_at: now,
        _dirty: true,
      });

      await db.sessionExams.where("session_id").equals(session.id).delete();
      await db.sessionExams.bulkPut(
        exams.map((exam, position) => ({
          id: exam.id,
          session_id: session.id,
          name: exam.name,
          question_ids: [...exam.questionIds],
          current_question_id: exam.currentQuestionId,
          position,
          created_at: now,
          updated_at: now,
          _dirty: true,
        })),
      );
    });
  });
}

export async function loadSession(
  db: QbaseDatabase,
  id: SessionId,
): Promise<Session | null> {
  const row = await db.sessions.get(id);
  if (!row) return null;

  const examRows = await db.sessionExams
    .where("session_id")
    .equals(id)
    .sortBy("position");

  const exams = new Map(
    examRows.map((e) => [
      e.id,
      new Exam({
        id: e.id,
        sessionId: e.session_id,
        name: e.name,
        questionIds: e.question_ids,
        currentQuestionId: e.current_question_id ?? undefined,
      }),
    ]),
  );

  if (exams.size === 0) return null;

  const base = {
    id: row.id,
    exams,
    currentExamId: row.current_exam_id ?? undefined,
    immediateFeedback: row.immediate_feedback,
    createdAt: new Date(row.created_at).getTime(),
    submittedAt: row.submitted_at ? new Date(row.submitted_at).getTime() : null,
  };

  if (row.mode === "study") {
    return new Session({ ...base, mode: "study", durationSeconds: null });
  }

  return new Session({
    ...base,
    mode: "exam",
    durationSeconds: row.duration_seconds ?? 0,
  });
}
