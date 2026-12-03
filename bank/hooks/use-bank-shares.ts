"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import {
  createBankRepository,
  type ShareUser,
} from "@/bank/repository/bank-repository";

/** Turn Supabase's errors into guidance the author can act on. */
function shareErrorMessage(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : "Could not update sharing";

  if (/foreign key/i.test(message)) return "Publish this bank before sharing it.";
  if (/row-level security/i.test(message)) {
    return "Only the bank author can manage sharing.";
  }
  return message;
}

/**
 * Owns the async state behind the share dialog. Shares are separate from the
 * bank aggregate: they aren't drafts, don't change the bank's revision, and
 * don't go through publish(), so this stays out of BankProvider.
 *
 * Pass a null bankId while the dialog is closed to avoid loading on mount.
 */
export function useBankShares(bankId: string | null) {
  const { supabase, db } = useApp();
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const [shares, setShares] = useState<ShareUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShareUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!bankId) return;

    let active = true;
    setLoading(true);
    setError(null);

    repository
      .listShares(bankId)
      .then((rows) => {
        if (!active) return;
        setShares(rows);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(shareErrorMessage(cause));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bankId, repository]);

  // Debounced so typing doesn't fire an RPC per keystroke.
  useEffect(() => {
    const needle = query.trim();
    if (!needle) {
      setResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);

    const timer = setTimeout(() => {
      repository
        .searchUsers(needle)
        .then((rows) => {
          if (!active) return;
          setResults(rows);
          setSearching(false);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setError(shareErrorMessage(cause));
          setSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, repository]);

  const add = useCallback(
    async (user: ShareUser): Promise<boolean> => {
      if (!bankId) return false;

      setBusyIds((ids) => new Set(ids).add(user.id));
      setError(null);

      try {
        await repository.shareBank(bankId, [user.id]);
        setShares((current) =>
          current.some((share) => share.id === user.id)
            ? current
            : [...current, user],
        );
        return true;
      } catch (cause: unknown) {
        setError(shareErrorMessage(cause));
        return false;
      } finally {
        setBusyIds((ids) => {
          const next = new Set(ids);
          next.delete(user.id);
          return next;
        });
      }
    },
    [bankId, repository],
  );

  const remove = useCallback(
    async (userId: string): Promise<boolean> => {
      if (!bankId) return false;

      setBusyIds((ids) => new Set(ids).add(userId));
      setError(null);

      try {
        await repository.revokeShare(bankId, userId);
        setShares((current) => current.filter((share) => share.id !== userId));
        return true;
      } catch (cause: unknown) {
        setError(shareErrorMessage(cause));
        return false;
      } finally {
        setBusyIds((ids) => {
          const next = new Set(ids);
          next.delete(userId);
          return next;
        });
      }
    },
    [bankId, repository],
  );

  return {
    shares,
    loading,
    error,
    query,
    setQuery,
    results,
    searching,
    busyIds,
    add,
    remove,
  };
}
