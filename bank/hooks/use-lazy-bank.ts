"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useApp } from "@/app/provider/app-provider";
import { createBankRepository } from "@/bank/repository/bank-repository";
import type { BankMeta, FolderChild, BankNodePathItem } from "@/bank/repository/bank-repository";
import Folder from "@/bank/schema/folder";
import type Node from "@/bank/schema/node";
import { Choice, Numeric, ShortAnswer, TrueFalse } from "@/bank/schema/question";
import { useAuth } from "@/user/provider/user-provider";

export function folderChildToNode(child: FolderChild): Node {
  const common = {
    id: child.node.id,
    bankId: child.node.bank_id,
    parentId: child.node.parent_id ?? undefined,
    rank: child.node.rank,
    createdAt: new Date(child.node.created_at),
    updatedAt: new Date(child.node.updated_at),
  };

  if (child.kind === "folder") {
    return new Folder({
      ...common,
      title: child.folder.title,
      nodes: new Map(),
    });
  }

  const q = child.question;
  if (q.type === "choice" && child.choice) {
    return new Choice({
      ...common,
      body: q.body,
      explanation: q.explanation ?? undefined,
      options: child.choice.options,
      correctIndices: child.choice.correct_indices,
      selectionMode: child.choice.selection_mode as "one" | "any",
    });
  }
  if (q.type === "true_false" && child.trueFalse) {
    return new TrueFalse({
      ...common,
      body: q.body,
      explanation: q.explanation ?? undefined,
      isTrue: child.trueFalse.is_true,
    });
  }
  if (q.type === "short_answer" && child.shortAnswer) {
    return new ShortAnswer({
      ...common,
      body: q.body,
      explanation: q.explanation ?? undefined,
      acceptableAnswers: child.shortAnswer.acceptable_answers,
    });
  }
  if (q.type === "numeric" && child.numeric) {
    return new Numeric({
      ...common,
      body: q.body,
      explanation: q.explanation ?? undefined,
      correctValue: child.numeric.correct_value,
      tolerance: child.numeric.tolerance,
    });
  }

  // Fallback for malformed rows; should not happen with valid data.
  return new ShortAnswer({
    ...common,
    body: q.body,
    explanation: q.explanation ?? undefined,
    acceptableAnswers: [],
  });
}

/**
 * Lazy bank loader: fetches bank metadata and only the current folder's
 * direct children. Used for GitHub-style folder navigation.
 */
export function useLazyBank(bankId: string | null, folderId: string | null) {
  const { supabase, db } = useApp();
  const { loading: authLoading } = useAuth();
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );

  const [meta, setMeta] = useState<BankMeta | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [items, setItems] = useState<Node[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [folderLoading, setFolderLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [folderError, setFolderError] = useState<string | null>(null);

  const [path, setPath] = useState<BankNodePathItem[]>([]);
  const [pathLoading, setPathLoading] = useState(false);

  // Cache loaded folder pages in-memory for instant back/forward.
  const cacheRef = useRef(new Map<string, { items: Node[]; nextCursor: string | null }>());

  const cacheKey = (bId: string, fId: string | null) => `${bId}::${fId ?? "root"}`;

  useEffect(() => {
    if (authLoading) {
      setMetaLoading(true);
      return;
    }
    if (!bankId) {
      setMeta(null);
      setMetaError(null);
      setMetaLoading(false);
      return;
    }

    let active = true;
    setMetaLoading(true);
    setMetaError(null);
    repository
      .getBankMeta(bankId)
      .then((result) => {
        if (!active) return;
        setMeta(result);
        setMetaLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setMetaError(cause instanceof Error ? cause.message : "Failed to load bank");
        setMetaLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, bankId, repository]);

  useEffect(() => {
    if (authLoading) return;
    if (!bankId) {
      setItems([]);
      setNextCursor(null);
      setFolderError(null);
      setFolderLoading(false);
      return;
    }

    const key = cacheKey(bankId, folderId);
    const cached = cacheRef.current.get(key);
    if (cached) {
      setItems(cached.items);
      setNextCursor(cached.nextCursor);
      setFolderError(null);
      setFolderLoading(false);
      return;
    }

    let active = true;
    setFolderLoading(true);
    setFolderError(null);
    setItems([]);
    setNextCursor(null);

    repository
      .listFolderChildren({ bankId, parentId: folderId, limit: 50 })
      .then((page) => {
        if (!active) return;
        const nodes = page.items.map(folderChildToNode);
        cacheRef.current.set(key, { items: nodes, nextCursor: page.nextCursor });
        setItems(nodes);
        setNextCursor(page.nextCursor);
        setFolderLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setFolderError(cause instanceof Error ? cause.message : "Failed to load folder");
        setFolderLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, bankId, folderId, repository]);

  useEffect(() => {
    if (!bankId || !folderId) {
      setPath([]);
      setPathLoading(false);
      return;
    }

    let active = true;
    setPathLoading(true);
    repository
      .getFolderPath(bankId, folderId)
      .then((result) => {
        if (!active) return;
        setPath(result);
        setPathLoading(false);
      })
      .catch(() => {
        if (!active) return;
        // Breadcrumb failure shouldn't block content.
        setPath([]);
        setPathLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bankId, folderId, repository]);

  const loadMore = useCallback(async () => {
    if (!bankId || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await repository.listFolderChildren({
        bankId,
        parentId: folderId,
        limit: 50,
        cursor: nextCursor,
      });
      const nodes = page.items.map(folderChildToNode);
      setItems((prev) => {
        const merged = [...prev, ...nodes];
        cacheRef.current.set(cacheKey(bankId, folderId), {
          items: merged,
          nextCursor: page.nextCursor,
        });
        return merged;
      });
      setNextCursor(page.nextCursor);
    } catch (cause) {
      setFolderError(cause instanceof Error ? cause.message : "Failed to load more");
    } finally {
      setLoadingMore(false);
    }
  }, [bankId, folderId, loadingMore, nextCursor, repository]);

  const refreshFolder = useCallback(() => {
    if (!bankId) return;
    cacheRef.current.delete(cacheKey(bankId, folderId));
    // trigger effect by resetting state; simplest is to set cursor/items and let caller remount.
    // We'll just refetch directly.
    setFolderLoading(true);
    setFolderError(null);
    repository
      .listFolderChildren({ bankId, parentId: folderId, limit: 50 })
      .then((page) => {
        const nodes = page.items.map(folderChildToNode);
        cacheRef.current.set(cacheKey(bankId, folderId), { items: nodes, nextCursor: page.nextCursor });
        setItems(nodes);
        setNextCursor(page.nextCursor);
        setFolderLoading(false);
      })
      .catch((cause) => {
        setFolderError(cause instanceof Error ? cause.message : "Failed to load folder");
        setFolderLoading(false);
      });
  }, [bankId, folderId, repository]);

  return {
    meta,
    metaLoading,
    metaError,
    items,
    nextCursor,
    folderLoading,
    loadingMore,
    folderError,
    path,
    pathLoading,
    loadMore,
    refreshFolder,
  };
}
