"use client";

import { useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import { createBankRepository, type LocalBankSummary } from "@/bank/repository/bank-repository";
import { useAuth } from "@/user/provider/user-provider";

/** Reads the device-local bank library without hitting the network. */
export function useLocalBanks() {
  const { supabase, db } = useApp();
  const { user, loading: authLoading } = useAuth();
  const repository = useMemo(() => createBankRepository(supabase, db), [supabase, db]);

  const [banks, setBanks] = useState<LocalBankSummary[]>([]);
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
      .then((result) => {
        if (!active) return;
        setBanks(result);
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Could not read local banks");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, repository, user]);

  return { banks, loading, error };
}
