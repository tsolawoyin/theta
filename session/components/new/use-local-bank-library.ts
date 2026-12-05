"use client";

import { useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import type Bank from "@/bank/schema/bank";
import { useAuth } from "@/user/provider/user-provider";

/**
 * Loads all local banks (with hydrated node trees) from Dexie in one sweep.
 * The /new session view reads locally only, so no network requests are made.
 */
export function useLocalBankLibrary() {
  const { supabase, db } = useApp();
  const { user, loading: authLoading } = useAuth();
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    repository
      .listLocalBanks(user)
      .then(async (summaries) => {
        const loaded = await Promise.all(
          summaries.map((summary) => repository.loadLocal(summary.id, user)),
        );
        if (!active) return;

        setBanks(
          loaded
            .map((result) => result.bank)
            .filter((bank): bank is Bank => bank !== null),
        );
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setError(
          cause instanceof Error ? cause.message : "Could not read local banks",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, repository, user]);

  return { banks, loading, error };
}
