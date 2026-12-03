"use client";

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

interface DeleteSelectedQuestionsDialogProps {
  count: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

/** Confirmation for deleting a hand-picked set of questions. */
export default function DeleteSelectedQuestionsDialog({
  count,
  open,
  onOpenChange,
  onConfirm,
}: DeleteSelectedQuestionsDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete {count} selected question{count === 1 ? "" : "s"}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The selected question{count === 1 ? "" : "s"} will be permanently
            removed from this bank. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            onClick={() => {
              onConfirm();
              // AlertDialogAction is a plain Button in Base UI, so it does not
              // close the dialog for us.
              onOpenChange(false);
            }}
          >
            Delete {count} question{count === 1 ? "" : "s"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
