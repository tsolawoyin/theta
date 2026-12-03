"use client";

import { useEffect, useMemo, useState } from "react";
import { FolderIcon, Home } from "lucide-react";
import { toast } from "sonner";

import { useBank } from "@/bank/provider/bank-provider";
import type { FolderId, Root } from "@/bank/schema/constant";
import Folder from "@/bank/schema/folder";
import { findFolder, isFolder } from "@/bank/helpers/container";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface MoveFolderDialogProps {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Destination = {
  id: FolderId | null;
  name: string;
  depth: number;
  isCurrent: boolean;
};

function collectDestinations(
  root: Root,
  movingFolderId: string,
  currentParentId: FolderId | null,
  depth: number,
  out: Destination[],
) {
  for (const child of root.values()) {
    if (!isFolder(child)) continue;
    // Skip the moving folder and, by not descending into it, its descendants.
    if (child.id === movingFolderId) continue;

    out.push({
      id: child.id,
      name: child.title,
      depth,
      isCurrent: currentParentId === child.id,
    });
    collectDestinations(
      child.nodes,
      movingFolderId,
      currentParentId,
      depth + 1,
      out,
    );
  }
}

/** Picks a new parent for a folder — the bank root or another folder. */
export default function MoveFolderDialog({
  folder,
  open,
  onOpenChange,
}: MoveFolderDialogProps) {
  const { bank, setBank } = useBank();
  const [destinationId, setDestinationId] = useState<
    FolderId | null | undefined
  >(undefined);

  const movingFolder = useMemo(
    () => (folder && bank ? findFolder(bank.nodes, folder.id) : null),
    [folder, bank],
  );

  const destinations = useMemo(() => {
    if (!bank || !movingFolder) return [];

    const out: Destination[] = [
      {
        id: null,
        name: "Bank root",
        depth: 0,
        isCurrent: movingFolder.parentId === null,
      },
    ];

    collectDestinations(
      bank.nodes,
      movingFolder.id,
      movingFolder.parentId,
      0,
      out,
    );

    return out;
  }, [bank, movingFolder]);

  useEffect(() => {
    if (open) setDestinationId(undefined);
  }, [open]);

  const handleMove = () => {
    if (!bank || !movingFolder || destinationId === undefined) return;

    const targetName =
      destinationId === null
        ? "Bank root"
        : (findFolder(bank.nodes, destinationId)?.title ?? "folder");

    const next = bank.moveNode({
      nodeId: movingFolder.id,
      toParentId: destinationId,
    });
    if (next === bank) {
      toast.error("Couldn't move folder", {
        description: "That location is not available.",
      });
      return;
    }

    setBank(next);
    onOpenChange(false);
    toast.success(`Moved “${movingFolder.title}” to ${targetName}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move “{movingFolder?.title}”</DialogTitle>
          <DialogDescription>
            Choose where this folder and everything inside it should live.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[min(50vh,320px)] overflow-y-auto border border-border bg-background p-1">
          {destinations.map((destination) => {
            const selected = destinationId === destination.id;
            const isRoot = destination.id === null;

            return (
              <button
                key={destination.id ?? "root"}
                type="button"
                disabled={destination.isCurrent}
                onClick={() => setDestinationId(destination.id)}
                className={cn(
                  "flex w-full items-center gap-2 py-2 pr-2 text-left text-[14px] transition-colors",
                  selected ? "bg-accent text-foreground" : "hover:bg-muted",
                  destination.isCurrent &&
                    "cursor-not-allowed text-muted-foreground opacity-60",
                )}
                style={{ paddingLeft: `${destination.depth * 16 + 8}px` }}
              >
                {isRoot ? (
                  <Home className="size-4 shrink-0" />
                ) : (
                  <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {destination.name}
                </span>
                {destination.isCurrent && (
                  <span className="shrink-0 font-mono text-[11px]">
                    Current
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={destinationId === undefined}
            onClick={handleMove}
          >
            Move here
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
