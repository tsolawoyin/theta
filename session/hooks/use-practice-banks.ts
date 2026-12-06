"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import { createPracticeBankRepository } from "@/session/repository/practice-bank-repository";
import type { PracticeBank } from "@/session/schema/practice";
import { useAuth } from "@/user/provider/user-provider";

/**
 * Network-only practice tree for /session/new. Reads the user's allowlisted
 * banks from `list_practice_banks`; never touches Dexie.
 */
export function usePracticeBanks() {
  const { supabase } = useApp();
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const repository = useMemo(
    () => createPracticeBankRepository(supabase),
    [supabase],
  );

  const [banks, setBanks] = useState<PracticeBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }

    if (!userId) {
      setBanks([]);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    repository
      .listPracticeBanks()
      .then((next) => {
        if (!active) return;
        setBanks(next);
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load practice banks",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, repository, userId, reloadKey]);

  return { banks, loading, error, refetch };
}
