"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fetchAll } from "@/lib/fetch-all";

import { useDb, useSupabase } from "@/app/provider/app-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import { useAuth } from "@/user/provider/user-provider";

export interface AutoDownloadOwnBanksState {
  loading: boolean;
  error: string | null;
  syncedBankIds: string[];
}

/**
 * Auto-downloads every bank owned by the active user from Supabase into Dexie.
 *
 * - Triggered once an authenticated `user` is present (not on a timer).
 * - Runs once per user id; logs out / logs in resets it.
 * - Banks are processed sequentially to avoid holding many large banks in
 *   memory at once. `createBankRepository.refresh` fetches + caches one bank;
 *   `fetchRows` chunks `.in(...)` lists for banks with 4k+ nodes.
 * - A failure on one bank does not abort the rest.
 */
export function useAutoDownloadOwnBanks(): AutoDownloadOwnBanksState {
  const supabase = useSupabase();
  const db = useDb();
  const { user, loading: authLoading } = useAuth();

  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const userId = user?.id ?? null;
  const startedFor = useRef<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncedBankIds, setSyncedBankIds] = useState<string[]>([]);

  useEffect(() => {
    if (authLoading) return;

    // No active user -> nothing to download; reset so a later login re-runs.
    if (!userId) {
      startedFor.current = null;
      return;
    }

    // Already started for this user.
    if (startedFor.current === userId) return;
    startedFor.current = userId;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSyncedBankIds([]);

    void (async () => {
      try {
        const banks = await fetchAll<{ id: string }>((from, to) =>
          supabase
            .schema("qbase")
            .from("banks")
            .select("id")
            .eq("author_id", userId)
            .order("id")
            .range(from, to),
        );
        
        const synced: string[] = [];

        for (const bank of banks) {
          if (cancelled) return;
          try {
            await repository.refresh(bank.id, user);
            synced.push(bank.id);
            if (!cancelled) setSyncedBankIds([...synced]);
          } catch (cause) {
            // Keep going; one bad bank shouldn't block the rest.
            console.error("Failed to download bank", bank.id, cause);
          }
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not download banks.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, userId, user, supabase, repository]);

  return { loading, error, syncedBankIds };
}
