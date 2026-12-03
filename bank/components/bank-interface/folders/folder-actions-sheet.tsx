"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActiveBank } from "@/bank/provider/bank-provider";
import {
  findContainer,
  getAllQuestionsInContainer,
  isFolder,
} from "@/bank/helpers/container";
import { getChildrenSorted } from "@/bank/helpers/node-tree";
import Folder from "@/bank/schema/folder";
import { handleCopyFolderQuestion } from "./render-folder";

export default function FolderActionsSheet({
  folder,
  open,
  onOpenChange,
  onRename,
  onNewSubfolder,
  onMove,
  onDelete,
}: {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRename: (folder: Folder) => void;
  onNewSubfolder: (folder: Folder) => void;
  onMove: (folder: Folder) => void;
  onDelete: (folder: Folder) => void;
}) {
  const { bank, setBank } = useActiveBank();
  if (!folder) return null;
  const count = getAllQuestionsInContainer(folder).length;

  const siblings = findContainer(bank.nodes, folder.parentId);
  const folderIds = siblings
    ? getChildrenSorted(siblings)
        .filter(isFolder)
        .map((child) => child.id)
    : [];
  const index = folderIds.indexOf(folder.id);
  const canMoveUp = index > 0;
  const canMoveDown = index >= 0 && index < folderIds.length - 1;

  const moveUp = () => {
    if (!canMoveUp) return;
    const next = bank.moveNode({
      nodeId: folder.id,
      toParentId: folder.parentId,
      beforeId: folderIds[index - 1],
    });
    if (next !== bank) setBank(next);
    onOpenChange(false);
  };

  const moveDown = () => {
    if (!canMoveDown) return;
    const next = bank.moveNode({
      nodeId: folder.id,
      toParentId: folder.parentId,
      beforeId: folderIds[index + 2] ?? undefined,
    });
    if (next !== bank) setBank(next);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="left-0 right-0 top-auto bottom-0 translate-x-0 translate-y-0 max-w-full w-full rounded-t-2xl border-x-0 border-b-0 p-0 gap-0 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom sm:max-w-full"
      >
        <div className="mx-auto w-full max-w-[390px] px-5 pb-5 pt-2">
          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-muted-foreground/30" />
          <DialogHeader className="mb-2 text-left">
            <DialogTitle className="text-[17px] font-semibold">{folder.title}</DialogTitle>
            <p className="font-mono text-[12px] text-muted-foreground">
              Folder · {count} Q
            </p>
          </DialogHeader>
          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => onRename(folder)}
              className="flex min-h-[52px] items-center rounded-lg border-b border-border px-2 text-left text-[15px] transition-colors hover:bg-muted/50"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => onNewSubfolder(folder)}
              className="flex min-h-[52px] items-center rounded-lg border-b border-border px-2 text-left text-[15px] transition-colors hover:bg-muted/50"
            >
              New subfolder
            </button>
            <div className="flex items-stretch gap-2 border-b border-border py-2">
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={moveUp}
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-40"
              >
                Move up
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={moveDown}
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-40"
              >
                Move down
              </button>
            </div>
            <button
              type="button"
              onClick={() => onMove(folder)}
              className="flex min-h-[52px] items-center rounded-lg border-b border-border px-2 text-left text-[15px] transition-colors hover:bg-muted/50"
            >
              Move to…
            </button>
            <button
              type="button"
              onClick={async () => {
                onOpenChange(false);
                await handleCopyFolderQuestion(folder);
              }}
              className="flex min-h-[52px] items-center rounded-lg border-b border-border px-2 text-left text-[15px] transition-colors hover:bg-muted/50"
            >
              Copy all questions
            </button>
            <button
              type="button"
              onClick={() => onDelete(folder)}
              className="flex min-h-[52px] flex-col items-start justify-center rounded-lg border-b border-border px-2 text-left text-[15px] text-destructive transition-colors hover:bg-destructive/10"
            >
              Delete folder
              <span className="text-[12px] text-muted-foreground">
                Also deletes its {count} questions
              </span>
            </button>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="mt-3 min-h-11 w-full rounded-xl border-border bg-background text-[14px] font-semibold"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
