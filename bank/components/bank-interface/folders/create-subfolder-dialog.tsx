"use client";

import { useEffect, useState } from "react";

import { useBank } from "@/bank/provider/bank-provider";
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

interface CreateSubfolderDialogProps {
  parentFolder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateSubfolderDialog({
  parentFolder,
  open,
  onOpenChange,
}: CreateSubfolderDialogProps) {
  const { createFolder } = useBank();
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) {
      setName("");
    }
  }, [open]);

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error("Enter a folder name", { position: "top-center" });
      return;
    }
    createFolder(name.trim(), parentFolder);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New subfolder</DialogTitle>
          <DialogDescription>
            Create a folder inside &ldquo;{parentFolder?.title}&rdquo;
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label htmlFor="subfolder-name">Name</Label>
            <Input
              id="subfolder-name"
              name="folder name"
              placeholder="Folder name"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") handleCreate();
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
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
