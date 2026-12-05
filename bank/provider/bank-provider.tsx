"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  Dispatch,
  SetStateAction,
} from "react";
import { useSearchParams } from "next/navigation";

import Bank from "../schema/bank";
import Folder from "../schema/folder";
import { Question } from "../schema/question";
import type Node from "../schema/node";
import { NodeId } from "../schema/node";
import type { Root } from "../schema/constant";
import User from "@/user/schema/user";
import { useLoadedBank } from "../hooks/use-bank";
import { useLazyBank } from "../hooks/use-lazy-bank";
import { useApp } from "@/app/provider/app-provider";
import { useAuth } from "@/user/provider/user-provider";
import { createBankRepository } from "../repository/bank-repository";
import type { BankMeta } from "../repository/bank-repository";
import { findFolder } from "../helpers/container";
import QuestionEditorScreen from "../components/bank-interface/questions/question-editor-screen";
import type { BankNodePathItem } from "../repository/bank-repository";

// Keep enough snapshots to comfortably undo a session's worth of edits without
// holding on to every intermediate keystroke forever. Snapshots are shallow:
// the bank model is immutable, so untouched branches are shared.
const MAX_HISTORY = 60;

type BankHistory = {
  past: Bank[];
  present: Bank | null;
  future: Bank[];
};

type TempQuestions = Map<NodeId, Question>;

export function saveErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    if (error.code === "40001") {
      return "This bank was changed elsewhere. Refresh and try again.";
    }
  }
  if (error instanceof Error) return error.message;
  return "Could not save the bank. Please try again.";
}

interface BankContextValue {
  bank: Bank | null;
  setBank: Dispatch<SetStateAction<Bank | null>>;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  currentFolder: Folder | null;
  isOwner: boolean;
  tempQuestions: TempQuestions | null;
  editMode: boolean;
  setEditMode: Dispatch<SetStateAction<boolean>>;
  openEditor: boolean;
  currentEditingQuestion: Question | null;
  preview: boolean;
  setPreview: Dispatch<SetStateAction<boolean>>;
  setOpenEditor: Dispatch<SetStateAction<boolean>>;
  setCurrentFolder: Dispatch<SetStateAction<Folder | null>>;
  setTempQuestions: Dispatch<SetStateAction<TempQuestions | null>>;
  createFolder: (name: string, folder: Folder | null) => void;
  setCurrentEditingQuestion: Dispatch<SetStateAction<Question | null>>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Replace the bank and clear undo history (used after a server reset). */
  resetBank: (bank: Bank) => void;
  /** Fetch the published copy, discard any local draft, and reset history. */
  resetFromServer: () => Promise<Bank | null>;
  /** Publish the current bank to Supabase, then mirror it into Dexie. */
  publish: () => Promise<Bank | null>;
  /** Delete the local draft and cache without touching Supabase. */
  removeLocalBank: () => Promise<boolean>;
  /** Permanently delete the bank on Supabase and clear its local copy. */
  deleteBank: () => Promise<boolean>;
  /** Explicitly download the full bank into local Dexie cache. */
  downloadBank: () => Promise<Bank | null>;
  downloading: boolean;
  removingLocal: boolean;
  deleting: boolean;
  saving: boolean;
  draftSaving: boolean;
  publishing: boolean;
  hasLocalDraft: boolean;
  draftSavedAt: string | null;
  saveError: string | null;
  /** Lazy folder contents for the current folder (GitHub-style loading). */
  lazyItems: Node[];
  lazyFolderLoading: boolean;
  lazyLoadingMore: boolean;
  lazyNextCursor: string | null;
  loadMoreLazy: () => Promise<void>;
  lazyPath: BankNodePathItem[];
  lazyMeta: BankMeta | null;
  lazyMetaLoading: boolean;
  isLazyMode: boolean;
}

const BankCtx = createContext<BankContextValue | null>(null);

export default function BankProvider({
  children,
  bankId,
  isEdit = true,
  isPreview = false,
}: {
  children: React.ReactNode;
  bankId: string;
  isEdit?: boolean;
  isPreview?: boolean;
}) {
  const { user } = useAuth();
  const { supabase, db } = useApp();
  const searchParams = useSearchParams();
  const repository = useMemo(
    () => createBankRepository(supabase, db),
    [supabase, db],
  );
  const [folderId, setFolderId] = useState<string | null>(() => searchParams.get("f"));

  useEffect(() => {
    setFolderId(searchParams.get("f"));
  }, [searchParams]);

  useEffect(() => {
    const sync = () => {
      setFolderId(new URLSearchParams(window.location.search).get("f"));
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("locationchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("locationchange", sync);
    };
  }, []);

  const lazy = useLazyBank(bankId, folderId);

  const [hasDraft, setHasDraft] = useState(false);
  useEffect(() => {
    if (!bankId) {
      setHasDraft(false);
      return;
    }
    let active = true;
    void db.drafts.get(bankId).then((draft) => {
      if (active) setHasDraft(Boolean(draft));
    });
    return () => {
      active = false;
    };
  }, [bankId, db]);

  // Bridge: owners/drafts keep the full in-memory bank (editing/publish needs it).
  // Non-owners use lazy folder loading only.
  const isOwnerFromMeta = Boolean(
    lazy.meta?.bank && user && lazy.meta.bank.author_id === user.id,
  );
  const enableFullLoad = isOwnerFromMeta || hasDraft;

  const {
    bank: loadedBank,
    loading: fullLoading,
    error: fullError,
    refresh,
    source: loadedSource,
    draftSavedAt: loadedDraftSavedAt,
  } = useLoadedBank(bankId, { enabled: enableFullLoad });

  const lazyShellBank = useMemo(() => {
    if (enableFullLoad || !lazy.meta) return null;
    const m = lazy.meta;
    const root: Root = new Map();
    for (const node of lazy.items) {
      root.set(node.id, node);
    }
    return new Bank({
      id: m.bank.id,
      title: m.bank.title,
      description: m.bank.description,
      tags: m.tags.map((tag) => ({ id: tag.id, name: tag.name, slug: tag.slug })),
      visibility: m.bank.visibility,
      revision: m.bank.revision,
      isModified: false,
      author:
        user?.id === m.bank.author_id
          ? user
          : new User({ id: m.bank.author_id, email: "", username: "theta user" }),
      nodes: root,
      createdAt: new Date(m.bank.created_at),
      updatedAt: new Date(m.bank.updated_at),
    });
  }, [enableFullLoad, lazy.items, lazy.meta, user]);

  const loading = enableFullLoad ? fullLoading : lazy.metaLoading;
  const error = enableFullLoad ? fullError : (lazy.metaError ?? lazy.folderError);

  const [history, setHistory] = useState<BankHistory>(() => ({
    past: [],
    present: loadedBank,
    future: [],
  }));
  const bank = enableFullLoad ? history.present : lazyShellBank;
  const bankTitle = bank?.title?.trim();

  // Local drafts and caches never reach the server, so keep the tab title in
  // sync with the bank the client actually loaded. Print has its own metadata.
  useEffect(() => {
    if (isPreview || !bankTitle) return;
    document.title = `${bankTitle} · theta`;
  }, [bankTitle, isPreview]);

  // Every mutation goes through this setter, so the previous snapshot is kept
  // for undo. It still accepts functional updates, like React's own setter.
  const setBank = useCallback((action: SetStateAction<Bank | null>) => {
    setHistory((state) => {
      const next =
        typeof action === "function"
          ? (action as (previous: Bank | null) => Bank | null)(state.present)
          : action;

      if (next === state.present) return state;
      // A different bank means we navigated/reset — don't mix histories.
      if (!next || !state.present || next.id !== state.present.id) {
        return { past: [], present: next, future: [] };
      }

      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: [],
      };
    });
  }, []);

  // Bookkeeping updates (revisions, saves) that should not be undoable.
  const replaceBank = useCallback((next: Bank | null) => {
    setHistory((state) =>
      state.present === next ? state : { ...state, present: next },
    );
  }, []);

  const undo = useCallback(() => {
    setHistory((state) => {
      if (state.past.length === 0 || !state.present) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((state) => {
      if (state.future.length === 0 || !state.present) return state;
      const [next, ...rest] = state.future;
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: rest,
      };
    });
  }, []);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const [saving, setSaving] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [removingLocal, setRemovingLocal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Once a destructive action starts, stop mirroring the current edit into a
  // fresh draft while the local cleanup and navigation are in flight.
  const suppressDraftWrites = useRef(false);
  const [hasLocalDraft, setHasLocalDraft] = useState(
    loadedSource === "draft",
  );
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(
    loadedDraftSavedAt,
  );

  useEffect(() => {
    setHasLocalDraft(loadedSource === "draft");
    setDraftSavedAt(loadedDraftSavedAt);
  }, [loadedSource, loadedDraftSavedAt]);

  const resetBank = useCallback((next: Bank) => {
    setHistory({ past: [], present: next, future: [] });
  }, []);

  const resetFromServer = useCallback(async (): Promise<Bank | null> => {
    if (!bankId) return null;
    setSaving(true);
    setSaveError(null);
    try {
      await repository.discardDraft(bankId);
      setHasLocalDraft(false);
      setDraftSavedAt(null);

      const fresh = await repository.refresh(bankId, user);
      if (fresh) resetBank(fresh);
      return fresh;
    } catch (cause) {
      setSaveError(saveErrorMessage(cause));
      return null;
    } finally {
      setSaving(false);
    }
  }, [bankId, repository, resetBank, user]);

  // Loaded bank sync: initial load / identity change resets; an edited bank
  // is never clobbered by a background refresh. This runs during render (React's
  // supported "adjust state when inputs change" pattern) so consumers never
  // paint a frame where loading is already false but history still holds the
  // old or null bank — that frame would briefly look like an access denial.
  const [syncedLoadedBank, setSyncedLoadedBank] = useState<Bank | null>(
    loadedBank,
  );
  if (syncedLoadedBank !== loadedBank) {
    setSyncedLoadedBank(loadedBank);
    if (!loadedBank) {
      setHistory((state) =>
        state.present === null ? state : { past: [], present: null, future: [] },
      );
    } else {
      setHistory((state) => {
        if (!state.present || state.present.id !== loadedBank.id) {
          return { past: [], present: loadedBank, future: [] };
        }
        if (state.present.isModified) return state;
        return { ...state, present: loadedBank };
      });
    }
  }

  const [tempQuestions, setTempQuestions] = useState<TempQuestions | null>(null);
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [currentEditingQuestion, setCurrentEditingQuestion] =
    useState<Question | null>(null);
  const [openEditor, setOpenEditor] = useState(false);
  const [editModePreference, setEditModePreference] = useState(isEdit);
  const [preview, setPreview] = useState(isPreview);

  // The URL is the source of truth for the open folder, so the in-app Back
  // button and the browser's Back both walk up the folder tree instead of
  // leaving the bank. Loading a bank always starts at the root unless the URL
  // explicitly names a folder — no auto-opening of the first folder.
  const lastFolderParam = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!bank) return;
    const f = folderId;
    if (lastFolderParam.current === f) return;
    lastFolderParam.current = f;

    setCurrentFolder(f ? findFolder(bank.nodes, f) : null);
  }, [bank, folderId]);

  // Keep the selected folder object in sync with an edited/reloaded bank.
  useEffect(() => {
    if (!bank || !currentFolder) return;
    const fresh = findFolder(bank.nodes, currentFolder.id);
    if (fresh && fresh !== currentFolder) setCurrentFolder(fresh);
    else if (!fresh) setCurrentFolder(null);
  }, [bank, currentFolder]);

  const isOwner = Boolean(bank && user && bank.author.id === user.id);
  // Owners open in Edit; everyone else is always in View. The preference is
  // gated here so a stale Edit state can never expose owner affordances.
  const editMode = isOwner && editModePreference;
  const setEditMode = useCallback<Dispatch<SetStateAction<boolean>>>(
    (action) => {
      if (!isOwner) return;
      setEditModePreference(action);
    },
    [isOwner],
  );

  const createFolder = (name: string, folder: Folder | null) => {
    setBank((current) => {
      if (!current) return current;
      return current.addNode({
        node: new Folder({
          title: name,
          bankId: current.id,
          parentId: folder?.id,
          nodes: new Map(),
        }),
        parentId: folder?.id ?? null,
      });
    });
  };

  const persistDraft = useCallback(
    async (target: Bank): Promise<void> => {
      if (!user || target.author.id !== user.id) return;
      if (suppressDraftWrites.current) return;

      setDraftSaving(true);
      setSaveError(null);
      try {
        const savedAt = await repository.saveDraft(target);
        setHasLocalDraft(true);
        setDraftSavedAt(savedAt);
      } catch (cause) {
        setSaveError(saveErrorMessage(cause));
      } finally {
        setDraftSaving(false);
      }
    },
    [repository, user],
  );

  const discardDraftLocal = useCallback(async (): Promise<void> => {
    if (!bankId) return;
    await repository.discardDraft(bankId);
    setHasLocalDraft(false);
    setDraftSavedAt(null);
  }, [bankId, repository]);

  const draftPresenceRef = useRef(hasLocalDraft);
  useEffect(() => {
    draftPresenceRef.current = hasLocalDraft;
  }, [hasLocalDraft]);

  // Drafts are automatic and device-only. Every unpublished edit is mirrored
  // into Dexie immediately; returning to the published copy clears the draft.
  useEffect(() => {
    if (suppressDraftWrites.current) return;
    if (!bank || !isOwner) return;
    if (bank.isModified) {
      void persistDraft(bank);
      return;
    }
    if (draftPresenceRef.current) void discardDraftLocal();
  }, [bank, isOwner, persistDraft, discardDraftLocal]);

  const publish = useCallback(async (): Promise<Bank | null> => {
    if (!bank || !user || bank.author.id !== user.id) return null;

    setPublishing(true);
    setSaveError(null);
    try {
      const published = await repository.publish(bank);
      replaceBank(published);
      setHasLocalDraft(false);
      setDraftSavedAt(null);
      return published;
    } catch (cause) {
      setSaveError(saveErrorMessage(cause));
      return null;
    } finally {
      setPublishing(false);
    }
  }, [bank, repository, replaceBank, user]);

  const removeLocalBank = useCallback(async (): Promise<boolean> => {
    if (!bankId) return false;

    setRemovingLocal(true);
    setSaveError(null);
    suppressDraftWrites.current = true;
    try {
      await repository.removeLocal(bankId);
      setHasLocalDraft(false);
      setDraftSavedAt(null);
      return true;
    } catch (cause) {
      suppressDraftWrites.current = false;
      setSaveError(saveErrorMessage(cause));
      return false;
    } finally {
      setRemovingLocal(false);
    }
  }, [bankId, repository]);

  const deleteBank = useCallback(async (): Promise<boolean> => {
    if (!bankId || !user) return false;

    setDeleting(true);
    setSaveError(null);
    suppressDraftWrites.current = true;
    try {
      await repository.deleteBank(bankId);
      setHasLocalDraft(false);
      setDraftSavedAt(null);
      return true;
    } catch (cause) {
      suppressDraftWrites.current = false;
      setSaveError(saveErrorMessage(cause));
      return false;
    } finally {
      setDeleting(false);
    }
  }, [bankId, repository, user]);

  const downloadBank = useCallback(async (): Promise<Bank | null> => {
    if (!bankId) return null;
    setDownloading(true);
    setSaveError(null);
    try {
      const downloaded = await repository.downloadBank(bankId, user);
      if (downloaded && enableFullLoad) replaceBank(downloaded);
      return downloaded;
    } catch (cause) {
      setSaveError(saveErrorMessage(cause));
      return null;
    } finally {
      setDownloading(false);
    }
  }, [bankId, enableFullLoad, replaceBank, repository, user]);

  // Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z (or Ctrl+Y) undo/redo bank changes. Text
  // inputs and the rich-text editor keep their own native undo, so skip them.
  useEffect(() => {
    if (!isOwner) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;

      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, [contenteditable='true'], [role='textbox']",
        )
      ) {
        return;
      }

      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOwner, undo, redo]);

  const value = useMemo(
    () => ({
      bank,
      setBank,
      loading,
      error,
      refresh,
      currentFolder,
      isOwner,
      tempQuestions,
      editMode,
      setEditMode,
      openEditor,
      currentEditingQuestion,
      preview,
      setPreview,
      setOpenEditor,
      setCurrentFolder,
      setTempQuestions,
      createFolder,
      setCurrentEditingQuestion,
      undo,
      redo,
      canUndo,
      canRedo,
      resetBank,
      resetFromServer,
      publish,
      removeLocalBank,
      deleteBank,
      downloadBank,
      downloading,
      removingLocal,
      deleting,
      saving,
      draftSaving,
      publishing,
      hasLocalDraft,
      draftSavedAt,
      saveError,
      lazyItems: lazy.items,
      lazyFolderLoading: lazy.folderLoading,
      lazyLoadingMore: lazy.loadingMore,
      lazyNextCursor: lazy.nextCursor,
      loadMoreLazy: lazy.loadMore,
      lazyPath: lazy.path,
      lazyMeta: lazy.meta,
      lazyMetaLoading: lazy.metaLoading,
      isLazyMode: !enableFullLoad,
    }),
    [
      bank,
      loading,
      error,
      refresh,
      currentFolder,
      isOwner,
      tempQuestions,
      editMode,
      setEditMode,
      openEditor,
      currentEditingQuestion,
      preview,
      tempQuestions,
      canUndo,
      canRedo,
      resetBank,
      resetFromServer,
      publish,
      removeLocalBank,
      deleteBank,
      downloadBank,
      downloading,
      removingLocal,
      deleting,
      saving,
      draftSaving,
      publishing,
      hasLocalDraft,
      draftSavedAt,
      saveError,
      lazy.items,
      lazy.folderLoading,
      lazy.loadingMore,
      lazy.nextCursor,
      lazy.loadMore,
      lazy.path,
      lazy.meta,
      lazy.metaLoading,
      enableFullLoad,
    ],
  );

  return (
    <BankCtx.Provider value={value}>
      {children}
      <QuestionEditorScreen />
    </BankCtx.Provider>
  );
}

export function useBank() {
  const ctx = useContext(BankCtx);
  if (!ctx) throw new Error("useBank must be used inside BankProvider");
  return ctx;
}

/**
 * For components that are only mounted after the bank has loaded. Keeps the
 * null check in one place while letting the rest of the UI use a non-null bank.
 */
export function useActiveBank() {
  const ctx = useBank();
  if (!ctx.bank) throw new Error("useActiveBank requires a loaded bank");
  return { ...ctx, bank: ctx.bank };
}
