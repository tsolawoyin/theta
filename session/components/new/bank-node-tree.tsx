"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import type { PracticeFolder } from "@/session/schema/practice";
import { Checkbox } from "@/components/ui/checkbox";

type BankNodeTreeProps = {
  folders: readonly PracticeFolder[];
  depth?: number;
  bankSelected: boolean;
  selectedFolderIds: ReadonlySet<string>;
  onToggleFolderSelection: (folderId: string) => void;
};

/** Keep long folder lists readable; the rest sit behind an explicit reveal. */
const FOLDER_PREVIEW_LIMIT = 6;

function FolderNodeRow({
  folder,
  depth,
  bankSelected,
  selectedFolderIds,
  onToggleFolderSelection,
}: {
  folder: PracticeFolder;
  depth: number;
  bankSelected: boolean;
  selectedFolderIds: ReadonlySet<string>;
  onToggleFolderSelection: (folderId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const hasSubfolders = folder.children.length > 0;
  const selected = bankSelected || selectedFolderIds.has(folder.id);

  return (
    <div>
      <div
        className="flex min-h-[52px] items-center gap-3 pr-3.5 text-[15px] hover:bg-muted/40"
        style={{ paddingLeft: depth * 16 + 14 }}
      >
        <Checkbox
          checked={selected}
          disabled={bankSelected}
          onCheckedChange={() => onToggleFolderSelection(folder.id)}
          aria-label={`Select ${folder.title || "folder"}`}
        />

        {hasSubfolders ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex min-w-0 flex-1 items-center gap-3 self-stretch text-left"
            aria-expanded={open}
          >
            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
              {folder.title || "Untitled folder"}
            </span>
            {open ? (
              <ChevronDown className="size-[18px] shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" />
            )}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center self-stretch">
            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
              {folder.title || "Untitled folder"}
            </span>
          </div>
        )}
      </div>

      {hasSubfolders && open && (
        <div
          className="border-l border-border/60"
          style={{ marginLeft: depth * 16 + 16 }}
        >
          <BankNodeTree
            folders={folder.children}
            depth={depth + 1}
            bankSelected={bankSelected}
            selectedFolderIds={selectedFolderIds}
            onToggleFolderSelection={onToggleFolderSelection}
          />
        </div>
      )}
    </div>
  );
}

export default function BankNodeTree({
  folders,
  depth = 0,
  bankSelected,
  selectedFolderIds,
  onToggleFolderSelection,
}: BankNodeTreeProps) {
  const [showAll, setShowAll] = useState(false);

  if (folders.length === 0) {
    return (
      <p className="px-3.5 py-3 text-sm text-muted-foreground">
        No sub-concepts in this bank.
      </p>
    );
  }

  const hasHiddenFolders = folders.length > FOLDER_PREVIEW_LIMIT;
  const visibleFolders =
    showAll || !hasHiddenFolders
      ? folders
      : folders.slice(0, FOLDER_PREVIEW_LIMIT);

  return (
    <div className="divide-y divide-border/60">
      {visibleFolders.map((folder) => (
        <FolderNodeRow
          key={folder.id}
          folder={folder}
          depth={depth}
          bankSelected={bankSelected}
          selectedFolderIds={selectedFolderIds}
          onToggleFolderSelection={onToggleFolderSelection}
        />
      ))}

      {hasHiddenFolders && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="flex w-full items-center gap-1.5 py-3 pr-3.5 text-left text-sm font-semibold text-primary transition-colors hover:bg-muted/40"
          style={{ paddingLeft: depth * 16 + 14 }}
        >
          Show {folders.length - FOLDER_PREVIEW_LIMIT} more
          <ChevronDown className="size-4" />
        </button>
      )}
    </div>
  );
}
