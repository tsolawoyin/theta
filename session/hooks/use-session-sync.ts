"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState } from "react";

import { useDb, useSupabase } from "@/app/provider/app-provider";
import { useAuth } from "@/user/provider/user-provider";
import { pushSessionAggregate } from "../repository/sync-repository";
import type { SessionId } from "../schema/session";

export type SyncStatus = "idle" | "syncing" | "synced" | "error";

const DEBOUNCE_MS = 1500;

export function useSessionSync(sessionId: SessionId | null | undefined) {
  const supabase = useSupabase();
  const db = useDb();
  const { user } = useAuth();

  const [status, setStatus] = useState<SyncStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  // A signature (not just a count) so continued typing resets the debounce.
  const dirtySignature = useLiveQuery(
    async () => {
      if (!sessionId) return "";
      const [sessionRow, exams, attempts] = await Promise.all([
        db.sessions.get(sessionId),
        db.sessionExams.where("session_id").equals(sessionId).toArray(),
        db.attempts.where("session_id").equals(sessionId).toArray(),
      ]);

      return [
        ...(sessionRow?._dirty
          ? [`${sessionRow.id}:${sessionRow.updated_at}`]
          : []),
        ...exams
          .filter((row) => row._dirty)
          .map((row) => `${row.id}:${row.updated_at}`),
        ...attempts
          .filter((row) => row._dirty)
          .map((row) => `${row.id}:${row.updated_at}`),
      ]
        .sort()
        .join("|");
    },
    [db, sessionId],
    "",
  );

  useEffect(() => {
    setStatus("idle");
    setError(null);
    setLastSyncedAt(null);
  }, [sessionId]);

  const flush = useCallback(async () => {
    if (!sessionId || !user?.id) return;

    setStatus("syncing");
    setError(null);
    try {
      await pushSessionAggregate(supabase, db, sessionId);
      setStatus("synced");
      setLastSyncedAt(Date.now());
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Sync failed");
    }
  }, [db, sessionId, supabase, user?.id]);

  useEffect(() => {
    if (!dirtySignature || !sessionId || !user?.id) return;

    const timer = setTimeout(() => {
      void flush();
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [dirtySignature, sessionId, user?.id, flush]);

  return { status, error, lastSyncedAt, flush };
}
