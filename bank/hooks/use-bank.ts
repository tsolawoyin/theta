"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import type Bank from "@/bank/schema/bank";
import { useAuth } from "@/user/provider/user-provider";

/**
 * Loads a bank into a hydrated domain tree. The automatic local draft wins
 * over both the Dexie cache and Supabase, so a background refresh can never
 * clobber unpublished work.
 */
export function useLoadedBank(bankId: string | null, options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const { supabase, db } = useApp();
  const { user, loading: authLoading } = useAuth();
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const [bank, setBank] = useState<Bank | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"draft" | "cache" | "server" | null>(
    null,
  );
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!bankId) return;
    try {
      setError(null);
      setBank(await repository.refresh(bankId, user));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Failed to refresh bank",
      );
    }
  }, [bankId, repository, user]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    // Auth starts as null even when a session exists. Don't decide the bank is
    // unavailable until the session check has finished.
    if (authLoading) {
      setLoading(true);
      return;
    }

    if (!bankId) {
      setBank(null);
      setError(null);
      setSource(null);
      setDraftSavedAt(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    repository
      .load(bankId, user)
      .then((loaded) => {
        if (!active) return;
        setBank(loaded.bank);
        setSource(loaded.source);
        setDraftSavedAt(loaded.draftSavedAt);
        setLoading(false);

        // Only a stale local cache needs a background refresh. Drafts are
        // intentionally device-only, and a server load is already fresh.
        if (loaded.source === "cache") {
          repository
            .refresh(bankId, user)
            .then((fresh) => {
              if (active) setBank(fresh);
            })
            .catch(() => {
              // A background refresh failure must not hide a cached bank.
            });
        }
      })
      .catch((cause) => {
        if (!active) return;
        setError(
          cause instanceof Error ? cause.message : "Failed to load bank",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, bankId, enabled, repository, user]);

  return {
    bank,
    loading,
    error,
    refresh,
    source,
    draftSavedAt,
  };
}
