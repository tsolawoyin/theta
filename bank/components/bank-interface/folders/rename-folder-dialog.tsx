"use client";

import { useEffect, useState } from "react";
import { useActiveBank } from "@/bank/provider/bank-provider";
import Folder from "@/bank/schema/folder";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface RenameFolderDialogProps {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function RenameFolderDialog({
  folder,
  open,
  onOpenChange,
}: RenameFolderDialogProps) {
  const { bank, setBank } = useActiveBank();
  const [name, setName] = useState("");

  useEffect(() => {
    if (open && folder) {
      setName(folder.title);
    }
  }, [open, folder]);

  const handleRename = () => {
    if (!folder) return;
    if (!name.trim()) {
      toast.error("Enter a folder name", { position: "top-center" });
      return;
    }
    if (name.trim() === folder.title) {
      onOpenChange(false);
      return;
    }
    setBank(
      bank.patchNode({
        nodeId: folder.id,
        patch: folder.patch({ title: name.trim() }),
      }),
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Rename folder</DialogTitle>
          <DialogDescription>Enter a new name for this folder</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label htmlFor="rename-folder">Name</Label>
            <Input
              id="rename-folder"
              name="folder name"
              placeholder="Folder name"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") handleRename();
              }}
              autoFocus
            />
          </Field>
        </FieldGroup>
        <DialogFooter className="flex">
          <div className="flex justify-between">
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button onClick={handleRename}>Rename</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
