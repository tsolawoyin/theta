"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { isFolder } from "@/bank/helpers/container";
import { getChildrenSorted } from "@/bank/helpers/node-tree";
import type { Root } from "@/bank/schema/constant";
import type Folder from "@/bank/schema/folder";
import { Checkbox } from "@/components/ui/checkbox";

type BankNodeTreeProps = {
  nodes: Root;
  depth?: number;
  bankSelected: boolean;
  selectedFolderIds: ReadonlySet<string>;
  onToggleFolderSelection: (folderId: string) => void;
};

function FolderNodeRow({
  folder,
  depth,
  bankSelected,
  selectedFolderIds,
  onToggleFolderSelection,
}: {
  folder: Folder;
  depth: number;
  bankSelected: boolean;
  selectedFolderIds: ReadonlySet<string>;
  onToggleFolderSelection: (folderId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const children = getChildrenSorted(folder.nodes).filter(isFolder);
  const hasSubfolders = children.length > 0;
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
            nodes={folder.nodes}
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
  nodes,
  depth = 0,
  bankSelected,
  selectedFolderIds,
  onToggleFolderSelection,
}: BankNodeTreeProps) {
  const folders = getChildrenSorted(nodes).filter(isFolder);

  if (folders.length === 0) {
    return (
      <p className="px-3.5 py-3 text-sm text-muted-foreground">
        No sub-concepts in this bank.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/60">
      {folders.map((folder) => (
        <FolderNodeRow
          key={folder.id}
          folder={folder}
          depth={depth}
          bankSelected={bankSelected}
          selectedFolderIds={selectedFolderIds}
          onToggleFolderSelection={onToggleFolderSelection}
        />
      ))}
    </div>
  );
}
