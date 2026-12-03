"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { useActiveBank } from "@/bank/provider/bank-provider";
import Folder from "@/bank/schema/folder";
import { getAllQuestionsInContainer, isFolder } from "@/bank/helpers/container";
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

interface DeleteFolderDialogProps {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeleteFolderDialog({
  folder,
  open,
  onOpenChange,
}: DeleteFolderDialogProps) {
  const { bank, setBank, setCurrentFolder } = useActiveBank();

  const questionCount = useMemo(() => {
    if (!folder) return 0;
    return getAllQuestionsInContainer(folder).length;
  }, [folder, bank]);

  const subfolderCount = useMemo(() => {
    if (!folder) return 0;
    let count = 0;
    for (const child of folder.nodes.values()) {
      if (isFolder(child)) count++;
    }
    return count;
  }, [folder, bank]);

  const handleDelete = () => {
    if (!folder) return;

    setBank(bank.removeNode({ nodeId: folder.id }));
    setCurrentFolder(null);
    onOpenChange(false);
    toast.success(`Deleted folder "${folder.title}"`, {
      description:
        questionCount > 0
          ? `${questionCount} question${questionCount === 1 ? "" : "s"} and ${subfolderCount} subfolder${subfolderCount === 1 ? "" : "s"} were removed.`
          : undefined,
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{folder?.title}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the folder{" "}
            <strong>{folder?.title}</strong>
            {questionCount > 0 && (
              <>
                {" "}
                and its {questionCount} question
                {questionCount === 1 ? "" : "s"}
              </>
            )}
            {subfolderCount > 0 && (
              <>
                , along with {subfolderCount} subfolder
                {subfolderCount === 1 ? "" : "s"} and their contents
              </>
            )}
            . This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            onClick={handleDelete}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
