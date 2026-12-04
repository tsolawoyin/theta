import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  QbaseDatabase,
  LocalSession,
  LocalSessionAttempt,
  LocalSessionExam,
} from "@/lib/dexie/db";
import type { Database } from "@/lib/supabase/database.types";
import { hasAttemptRowEvidence } from "../lib/attempt-evidence";
import type { SessionId } from "../schema/session";
import { enqueueLocalWrite, waitForLocalWrites } from "./local-writes";

type Supabase = SupabaseClient<Database>;

export type SessionPushResult = {
  sessions: number;
  exams: number;
  attempts: number;
};

function toSessionInsert(row: LocalSession) {
  return {
    id: row.id,
    user_id: row.user_id,
    mode: row.mode,
    immediate_feedback: row.immediate_feedback,
    duration_seconds: row.duration_seconds,
    current_exam_id: row.current_exam_id,
    created_at: row.created_at,
    submitted_at: row.submitted_at,
    updated_at: row.updated_at,
  };
}

function toSessionExamInsert(row: LocalSessionExam) {
  return {
    id: row.id,
    session_id: row.session_id,
    name: row.name,
    question_ids: row.question_ids,
    current_question_id: row.current_question_id,
    position: row.position,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function toAttemptInsert(row: LocalSessionAttempt) {
  return {
    id: row.id,
    user_id: row.user_id,
    session_id: row.session_id,
    exam_id: row.exam_id,
    question_id: row.question_id,
    question_version: row.question_version,
    question_type: row.question_type,
    session_mode: row.session_mode,
    immediate_feedback: row.immediate_feedback,
    presented_at: row.presented_at,
    submitted_at: row.submitted_at,
    first_answered_at: row.first_answered_at,
    last_interacted_at: row.last_interacted_at,
    flagged: row.flagged,
    answer: row.answer,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * One push per session at a time. Repeated calls (debounce + submit boundary)
 * share the same in-flight promise, so writes are idempotent and never race.
 */
const inFlightPushes = new Map<SessionId, Promise<SessionPushResult>>();

export function pushSessionAggregate(
  supabase: Supabase,
  db: QbaseDatabase,
  sessionId: SessionId,
): Promise<SessionPushResult> {
  const existing = inFlightPushes.get(sessionId);
  if (existing) return existing;

  const push = pushSessionAggregateNow(supabase, db, sessionId).finally(() => {
    inFlightPushes.delete(sessionId);
  });
  inFlightPushes.set(sessionId, push);
  return push;
}

async function pushSessionAggregateNow(
  supabase: Supabase,
  db: QbaseDatabase,
  sessionId: SessionId,
): Promise<SessionPushResult> {
  // Writes enqueued before this flush must be visible to the push.
  await waitForLocalWrites();

  const sessionRow = await db.sessions.get(sessionId);
  if (!sessionRow) return { sessions: 0, exams: 0, attempts: 0 };

  const examRows = await db.sessionExams
    .where("session_id")
    .equals(sessionId)
    .toArray();
  const attemptRows = await db.attempts
    .where("session_id")
    .equals(sessionId)
    .toArray();

  // Option B: pure seen/unseen placeholders are local-only review state.
  const evidencedAttempts = attemptRows.filter(hasAttemptRowEvidence);

  const { error: sessionError } = await supabase
    .schema("session")
    .from("sessions")
    .upsert(toSessionInsert(sessionRow), { onConflict: "id" });
  if (sessionError) {
    throw new Error(`Failed to sync session: ${sessionError.message}`);
  }

  if (examRows.length > 0) {
    const { error } = await supabase
      .schema("session")
      .from("session_exams")
      .upsert(examRows.map(toSessionExamInsert), { onConflict: "id" });
    if (error) {
      throw new Error(`Failed to sync session exams: ${error.message}`);
    }
  }

  if (evidencedAttempts.length > 0) {
    const { error } = await supabase
      .schema("session")
      .from("attempts")
      .upsert(evidencedAttempts.map(toAttemptInsert), { onConflict: "id" });
    if (error) {
      throw new Error(`Failed to sync attempts: ${error.message}`);
    }
  }

  // Mark local rows clean. Compare updated_at so a write that landed while the
  // network call was in flight stays dirty and gets picked up by the next push.
  const syncedAt = new Date().toISOString();
  await enqueueLocalWrite(async () => {
    await db.transaction("rw", db.sessions, db.sessionExams, db.attempts, async () => {
      const currentSession = await db.sessions.get(sessionId);
      if (currentSession?.updated_at === sessionRow.updated_at) {
        await db.sessions.update(sessionId, {
          _dirty: false,
          _syncedAt: syncedAt,
        });
      }

      for (const row of examRows) {
        const current = await db.sessionExams.get(row.id);
        if (current?.updated_at === row.updated_at) {
          await db.sessionExams.update(row.id, {
            _dirty: false,
            _syncedAt: syncedAt,
          });
        }
      }

      // Empty placeholders are intentionally not pushed but are still clean
      // locally; otherwise the debounce would never settle.
      for (const row of attemptRows) {
        const current = await db.attempts.get(row.id);
        if (current?.updated_at === row.updated_at) {
          await db.attempts.update(row.id, {
            _dirty: false,
            _syncedAt: syncedAt,
          });
        }
      }
    });
  });

  return {
    sessions: 1,
    exams: examRows.length,
    attempts: evidencedAttempts.length,
  };
}

/**
 * Local-first hydration: only pull when there is no local copy, or when the
 * local copy has no pending writes. Remote rows are merged into Dexie so
 * local-only review placeholders are preserved.
 */
export async function pullSessionAggregate(
  supabase: Supabase,
  db: QbaseDatabase,
  sessionId: SessionId,
  userId: string,
): Promise<boolean> {
  await waitForLocalWrites();

  const [localSession, localExams, localAttempts] = await Promise.all([
    db.sessions.get(sessionId),
    db.sessionExams.where("session_id").equals(sessionId).toArray(),
    db.attempts.where("session_id").equals(sessionId).toArray(),
  ]);

  const hasLocalChanges =
    !!localSession?._dirty ||
    localExams.some((row) => row._dirty) ||
    localAttempts.some((row) => row._dirty);
  if (hasLocalChanges) return false;

  const { data: sessionRow, error: sessionError } = await supabase
    .schema("session")
    .from("sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (sessionError) {
    throw new Error(`Failed to fetch session: ${sessionError.message}`);
  }
  if (!sessionRow) return false;

  const [examsResult, attemptsResult] = await Promise.all([
    supabase
      .schema("session")
      .from("session_exams")
      .select("*")
      .eq("session_id", sessionId),
    supabase
      .schema("session")
      .from("attempts")
      .select("*")
      .eq("session_id", sessionId),
  ]);
  if (examsResult.error) {
    throw new Error(`Failed to fetch session exams: ${examsResult.error.message}`);
  }
  if (attemptsResult.error) {
    throw new Error(`Failed to fetch attempts: ${attemptsResult.error.message}`);
  }

  const syncedAt = new Date().toISOString();
  const remoteExams = examsResult.data ?? [];
  const remoteAttempts = attemptsResult.data ?? [];

  await enqueueLocalWrite(async () => {
    await db.transaction("rw", db.sessions, db.sessionExams, db.attempts, async () => {
      await db.sessions.put({ ...sessionRow, _dirty: false, _syncedAt: syncedAt });

      if (remoteExams.length > 0) {
        await db.sessionExams.bulkPut(
          remoteExams.map((row) => ({
            ...row,
            _dirty: false,
            _syncedAt: syncedAt,
          })),
        );
      }
      await db.sessionExams
        .where("session_id")
        .equals(sessionId)
        .modify({ _dirty: false, _syncedAt: syncedAt });

      if (remoteAttempts.length > 0) {
        await db.attempts.bulkPut(
          remoteAttempts.map((row) => ({
            ...row,
            _dirty: false,
            _syncedAt: syncedAt,
          })),
        );
      }
      await db.attempts
        .where("session_id")
        .equals(sessionId)
        .modify({ _dirty: false, _syncedAt: syncedAt });
    });
  });

  return true;
}
