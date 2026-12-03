import Folder from "@/bank/schema/folder";
import { useBank } from "@/bank/provider/bank-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PropsWithChildren, useEffect, useState } from "react";
import { toast } from "sonner";

type Props = PropsWithChildren<{
  folder: Folder | null;
  className?: string;
}>;

export default function CreateFolder({
  children,
  folder = null,
  className,
}: Props) {
  const { createFolder } = useBank();

  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);

  // Every new dialog session should start with an empty name — including
  // when the previous folder was just created and another one is needed.
  useEffect(() => {
    if (!open) setName("");
  }, [open]);

  const handleCreateFolder = () => {
    if (!name.trim()) {
      toast.error("Enter folder name", {
        position: "top-center",
      });
      return;
    }
    createFolder(name, folder);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* render: the trigger *is* the element we pass, so we never nest a
          button inside a button (which React flags as a hydration error). */}
      <DialogTrigger
        render={children as React.ReactElement}
        className={className}
        onClick={(ev) => ev.stopPropagation()}
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Folder name</DialogTitle>
          <DialogDescription>New folder name</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label htmlFor="name-1">Name</Label>
            <Input
              id="name-1"
              name="folder name"
              placeholder="Folder name"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter className="flex">
          <div className="flex justify-between">
            <DialogClose render={<Button variant="outline" />}>
              Close
            </DialogClose>
            <Button onClick={handleCreateFolder}>Create</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
