"use client";

import { useMemo, useState } from "react";
import { FileText, FileJson, Printer, Table2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBank } from "@/bank/provider/bank-provider";
import {
  downloadText,
  questionsIn,
  slugify,
  toAnkiCsv,
  toJson,
  toMarkdown,
} from "@/bank/helpers/exports";
import { cn } from "@/lib/utils";

/** Scope of an export: the folder being viewed, or the whole bank. */
type Scope = "folder" | "bank";

export default function ExportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { bank, currentFolder, isOwner } = useBank();
  const [scope, setScope] = useState<Scope>("bank");
  const [includeAnswers, setIncludeAnswers] = useState(true);

  const container = scope === "folder" && currentFolder ? currentFolder : bank;
  const questions = useMemo(
    () => (container ? questionsIn(container) : []),
    [container],
  );
  const name = scope === "folder" && currentFolder ? currentFolder.title : bank?.title;
  const base = slugify(`${bank?.title ?? "bank"}${scope === "folder" ? `-${name ?? "folder"}` : ""}`);

  const run = (kind: "anki" | "markdown" | "json") => {
    if (!bank || !questions.length) {
      toast.error("Nothing to export here");
      return;
    }

    if (kind === "anki") {
      downloadText(
        `${base}-anki.csv`,
        "text/csv",
        toAnkiCsv(questions, slugify(bank.title)),
      );
    } else if (kind === "markdown") {
      downloadText(
        `${base}.md`,
        "text/markdown",
        toMarkdown(bank, questions, { includeAnswers }),
      );
    } else {
      downloadText(`${base}.json`, "application/json", toJson(bank, questions));
    }
    toast.success(`Exported ${questions.length} questions`);
    onOpenChange(false);
  };

  const print = () => {
    if (!bank || !questions.length) {
      toast.error("Nothing to print here");
      return;
    }
    const params = new URLSearchParams({
      print: "1",
      answers: includeAnswers ? "1" : "0",
    });
    if (scope === "folder" && currentFolder) {
      params.set("folder", currentFolder.id);
    }
    onOpenChange(false);
    window.open(`/bank/${bank.id}/print?${params}`, "_blank", "noopener");
  };

  if (!bank || !isOwner) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showOverlay={false}
        className="w-[calc(100%-2rem)] max-w-[420px] gap-4 rounded-2xl p-5 sm:max-w-[460px] md:max-w-[520px] lg:max-w-[560px]"
      >
        <DialogHeader className="gap-1">
          <DialogTitle className="text-[18px] font-semibold">Export</DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            {questions.length} question{questions.length === 1 ? "" : "s"} ready
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Include
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <ScopeButton
              active={scope === "bank"}
              onClick={() => setScope("bank")}
              label="Whole bank"
              hint={`${questionsIn(bank).length} questions`}
            />
            <ScopeButton
              active={scope === "folder"}
              onClick={() => setScope("folder")}
              disabled={!currentFolder}
              label={currentFolder ? currentFolder.title : "This folder"}
              hint={currentFolder ? "Current folder" : "Open a folder first"}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="flex items-center gap-2.5 text-[14px]">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(event) => setIncludeAnswers(event.target.checked)}
              className="size-[18px] accent-primary"
            />
            Include answers in Markdown &amp; print
          </label>
          {isOwner && (
            <p className="pl-[28px] text-[12px] text-muted-foreground">
              Anki CSV and JSON always include answers.
            </p>
          )}
        </div>

        <div className="flex flex-col divide-y divide-border border-t border-border">
          <ExportRow
            icon={<Printer className="size-4" />}
            title="Print / Save as PDF"
            hint="Opens a clean printable page"
            onClick={print}
          />
          <ExportRow
            icon={<FileText className="size-4" />}
            title="Markdown"
            hint="Readable text with options"
            onClick={() => run("markdown")}
          />
          {isOwner && (
            <>
              <ExportRow
                icon={<Table2 className="size-4" />}
                title="Anki CSV"
                hint="Front, back and tags for Anki"
                onClick={() => run("anki")}
              />
              <ExportRow
                icon={<FileJson className="size-4" />}
                title="JSON"
                hint="Full backup you can re-import"
                onClick={() => run("json")}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScopeButton({
  active,
  onClick,
  label,
  hint,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  hint: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex min-h-[52px] min-w-0 flex-col items-start gap-0.5 rounded-xl border border-border px-3 py-2.5 text-left transition-colors disabled:opacity-50",
        active ? "bg-muted" : "bg-transparent hover:bg-muted",
      )}
    >
      <span className="w-full truncate text-[13px] font-semibold">{label}</span>
      <span className="w-full truncate font-mono text-[11px] text-muted-foreground">
        {hint}
      </span>
    </button>
  );
}

function ExportRow({
  icon,
  title,
  hint,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[52px] items-center gap-3 px-1 py-2.5 text-left transition-colors hover:bg-muted"
    >
      <span className="text-foreground">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{title}</span>
        <span className="block text-[12px] text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}
