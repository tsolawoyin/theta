"use client";

import { useState } from "react";
import { ChevronRight, Folder as FolderIcon, MoreVertical } from "lucide-react";

import { useActiveBank } from "@/bank/provider/bank-provider";
import { getAllQuestionsInContainer, isFolder } from "@/bank/helpers/container";
import { getChildrenSorted } from "@/bank/helpers/node-tree";
import { useUpdateSearchParams } from "@/hooks/useUpdatedSearchParams";
import Folder from "@/bank/schema/folder";
import FolderActionsSheet from "./folder-actions-sheet";
import RenameFolderDialog from "./rename-folder-dialog";
import CreateSubfolderDialog from "./create-subfolder-dialog";
import MoveFolderDialog from "./move-folder-dialog";
import DeleteFolderDialog from "./delete-folder-dialog";

/**
 * The folder half of the unified contents list. Folders are rows in the same
 * canvas as questions — no separate cards, no hidden mobile tree.
 */
export default function InlineFolderList() {
  const {
    bank,
    currentFolder,
    setCurrentFolder,
    isOwner,
    editMode,
    isLazyMode,
    lazyItems,
  } = useActiveBank();
  const { setParams } = useUpdateSearchParams();

  const [actionsTarget, setActionsTarget] = useState<Folder | null>(null);
  const [renameTarget, setRenameTarget] = useState<Folder | null>(null);
  const [subfolderTarget, setSubfolderTarget] = useState<Folder | null>(null);
  const [moveTarget, setMoveTarget] = useState<Folder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Folder | null>(null);

  const nodes = currentFolder ? currentFolder.nodes : bank.nodes;
  const folders = (isLazyMode ? lazyItems : getChildrenSorted(nodes)).filter(isFolder);

  if (folders.length === 0) return null;

  const selectFolder = (folder: Folder) => {
    setCurrentFolder(folder);
    // Push so Back returns to the parent folder, not the previous route.
    setParams({ f: folder.id }, { replace: false });
  };

  return (
    <section className="mb-5">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Folders
        </h2>
        <span className="font-mono text-[10px] text-muted-foreground">
          {folders.length}
        </span>
      </div>

      <div className="border-t border-border">
        {folders.map((folder) => {
          const count = isLazyMode ? null : getAllQuestionsInContainer(folder).length;
          return (
            <div
              key={folder.id}
              className="group flex items-center gap-1 border-b border-border py-1.5"
            >
              <button
                type="button"
                onClick={() => selectFolder(folder)}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1.5 text-left transition-colors"
              >
                <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground transition-colors group-hover:text-primary">
                  {folder.title}
                </span>
                {count !== null && (
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {count} {count === 1 ? "question" : "questions"}
                  </span>
                )}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-60 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100" />
              </button>

              {isOwner && editMode && (
                <button
                  type="button"
                  aria-label={`More actions for ${folder.title}`}
                  onClick={() => setActionsTarget(folder)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <MoreVertical className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <FolderActionsSheet
        folder={actionsTarget}
        open={actionsTarget !== null}
        onOpenChange={(open) => {
          if (!open) setActionsTarget(null);
        }}
        onRename={(folder) => {
          setActionsTarget(null);
          setRenameTarget(folder);
        }}
        onNewSubfolder={(folder) => {
          setActionsTarget(null);
          setSubfolderTarget(folder);
        }}
        onMove={(folder) => {
          setActionsTarget(null);
          setMoveTarget(folder);
        }}
        onDelete={(folder) => {
          setActionsTarget(null);
          setDeleteTarget(folder);
        }}
      />
      <RenameFolderDialog
        folder={renameTarget}
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      />
      <CreateSubfolderDialog
        parentFolder={subfolderTarget}
        open={subfolderTarget !== null}
        onOpenChange={(open) => {
          if (!open) setSubfolderTarget(null);
        }}
      />
      <MoveFolderDialog
        folder={moveTarget}
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setMoveTarget(null);
        }}
      />
      <DeleteFolderDialog
        folder={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      />
    </section>
  );
}
