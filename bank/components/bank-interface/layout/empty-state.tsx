import { FilePlus, FileText, FolderPlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useBank } from "@/bank/provider/bank-provider";
import CreateFolder from "../folders/create-folder-dialog";

export function EmptyBankState({
  className,
  info,
}: {
  className?: string;
  info?: string;
}) {
  const {
    currentFolder,
    isOwner,
    editMode,
    setCurrentEditingQuestion,
    setOpenEditor,
  } = useBank();

  const isRoot = !currentFolder;
  const heading =
    info ||
    (isRoot
      ? isOwner
        ? "Your bank is ready"
        : "No questions yet"
      : "This folder is empty");
  const description = isOwner
    ? isRoot
      ? "Add your first question, or create a folder to organize the bank as it grows."
      : `Add a question to ${currentFolder?.title ?? "this folder"}, or create a subfolder to keep things tidy.`
    : isRoot
      ? "This bank doesn’t have any questions yet."
      : `There’s nothing in ${currentFolder?.title ?? "this folder"} yet.`;
  const addLabel = isRoot ? "Add first question" : "Add question";
  const folderLabel = isRoot ? "New folder" : "New subfolder";
  const Icon = isOwner ? FilePlus : FileText;

  return (
    <section className={cn("py-8", className)}>
      <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </div>

      <h2 className="mt-4 text-[18px] font-semibold tracking-tight">
        {heading}
      </h2>
      <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
        {description}
      </p>

      {isOwner && editMode ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={() => {
              setCurrentEditingQuestion(null);
              setOpenEditor(true);
            }}
            className="h-10 gap-1.5 rounded-xl px-4 text-[13px] font-semibold"
          >
            <Plus className="size-4" />
            {addLabel}
          </Button>
          <CreateFolder folder={currentFolder}>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-1.5 rounded-xl border-border bg-background px-4 text-[13px] font-semibold"
            >
              <FolderPlus className="size-4" />
              {folderLabel}
            </Button>
          </CreateFolder>
        </div>
      ) : isOwner ? (
        <p className="mt-4 text-[13px] text-muted-foreground">
          Switch to Edit mode to add questions.
        </p>
      ) : (
        <p className="mt-4 text-[13px] text-muted-foreground">
          Only the bank owner can add questions.
        </p>
      )}
    </section>
  );
}
