"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { useBank } from "@/bank/provider/bank-provider";
import Folder from "@/bank/schema/folder";
import {
  countQuestionInContainer,
  directQuestionIds,
  findFolder,
} from "@/bank/helpers/container";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeleteQuestionsDialogProps {
  /** Folder to clean out; null = the bank root's direct questions */
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Confirmation dialog that wipes every DIRECT question of a container.
 * Sub-folders and their questions are never touched.
 */
export default function DeleteQuestionsDialog({
  folder,
  open,
  onOpenChange,
}: DeleteQuestionsDialogProps) {
  const { bank, setBank } = useBank();

  // Re-resolve by id so counts always reflect the latest bank state.
  const resolved = useMemo(
    () => (folder && bank ? findFolder(bank.nodes, folder.id) : null),
    [folder, bank],
  );

  const containerName = resolved?.title ?? bank?.title ?? "this bank";
  const root = resolved?.nodes ?? bank?.nodes;
  const count = countQuestionInContainer(root);

  const handleDelete = () => {
    if (!bank || !root || count === 0) {
      onOpenChange(false);
      return;
    }

    setBank(bank.removeNodes({ nodeIds: directQuestionIds(root) }));
    onOpenChange(false);
    toast.success(
      `Deleted ${count} question${count === 1 ? "" : "s"} from ${containerName}`,
      { description: "Sub-folders were not affected." },
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete all questions in {containerName}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the {count} question
            {count === 1 ? "" : "s"} sitting directly in{" "}
            <strong>{containerName}</strong>. Sub-folders and their questions
            are not affected. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            onClick={handleDelete}
          >
            Delete {count} question{count === 1 ? "" : "s"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
