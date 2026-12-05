"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowDownToLine,
  ChevronRight,
  CloudUpload,
  Download,
  House,
  Redo2,
  Settings2,
  Share2Icon,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import Segmented from "@/components/design/segmented";
import { useActiveBank } from "@/bank/provider/bank-provider";
import type { Visibility } from "@/bank/schema/constant";
import { countQuestionInContainer } from "@/bank/helpers/container";
import { useUpdateSearchParams } from "@/hooks/useUpdatedSearchParams";
import { timeAgo } from "@/lib/utils";
import RenderContent from "@/editor/render-math";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import BankFormScreen from "./bank-form-screen";

const VISIBILITY_LABELS: Record<Visibility, string> = {
  private: "Private",
  public: "Public",
  unlisted: "Link only",
};

type OptionIcon = ComponentType<{ className?: string }>;

function OptionRow({
  icon: Icon,
  title,
  hint,
  trailing,
  disabled,
  onClick,
}: {
  icon: OptionIcon;
  title: string;
  hint?: string;
  trailing?: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-foreground">
          {title}
        </span>
        {hint && (
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            {hint}
          </span>
        )}
      </span>
      {trailing}
    </button>
  );
}

/**
 * Everything that used to crowd the bank header lives here. The sheet keeps
 * the bank's identity and description in view while offering the full action
 * list, without turning the mobile top bar into a toolbar.
 */
export default function BankOptionsSheet({
  open,
  onOpenChange,
  onExport,
  onShare,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: () => void;
  onShare: () => void;
}) {
  const {
    bank,
    currentFolder,
    setCurrentFolder,
    isOwner,
    editMode,
    setEditMode,
    hasLocalDraft,
    canUndo,
    canRedo,
    undo,
    redo,
    publish,
    publishing,
    downloadBank,
    downloading,
  } = useActiveBank();
  const { setParams } = useUpdateSearchParams();
  const router = useRouter();
  const [detailsOpen, setDetailsOpen] = useState(false);

  if (!bank) return null;

  const status = bank.isModified
    ? hasLocalDraft
      ? "Draft saved"
      : "Unpublished changes"
    : "Published";

  const closeAndRun = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  const goToRoot = () => {
    if (!currentFolder) return;
    setCurrentFolder(null);
    // Same as the root breadcrumb: a step in history, so Back returns here.
    setParams({ f: null }, { replace: false });
  };

  const handlePublish = async () => {
    const published = await publish();
    if (published) toast.success("Bank published");
    else toast.error("Could not publish the bank");
  };

  const handleDownload = async () => {
    const downloaded = await downloadBank();
    if (downloaded) toast.success("Bank saved offline");
    else toast.error("Could not save bank offline");
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full gap-0 rounded-l-2xl border-border p-0 sm:max-w-[420px]"
        >
          <SheetTitle className="sr-only">Bank options</SheetTitle>
          <SheetDescription className="sr-only">
            Bank details and actions
          </SheetDescription>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3 pt-4">
            <section className="px-3 pb-4">
              {currentFolder ? (
                <button
                  type="button"
                  onClick={() => closeAndRun(goToRoot)}
                  title="Go to bank root"
                  className="block max-w-full truncate text-left text-[17px] font-semibold tracking-tight transition-colors hover:text-primary"
                >
                  {bank.title}
                </button>
              ) : (
                <h3 className="truncate text-[17px] font-semibold tracking-tight">
                  {bank.title}
                </h3>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
                <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider">
                  {VISIBILITY_LABELS[bank.visibility]}
                </span>
                <span>Updated {timeAgo(bank.updatedAt)}</span>
                {isOwner && (
                  <span className="font-mono text-[11px]">{status}</span>
                )}
              </div>

              {bank.description ? (
                <RenderContent
                  html={bank.description}
                  className="mt-3 line-clamp-4 text-[13px] leading-relaxed text-muted-foreground"
                />
              ) : (
                <p className="mt-3 text-[13px] italic text-muted-foreground">
                  No description yet.
                </p>
              )}

              {bank.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {bank.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {isOwner && (
              <>
                <div className="mx-3 border-t border-border" />
                <section className="px-3 py-3">
                  <p className="pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Mode
                  </p>
                  <Segmented
                    ariaLabel="Bank mode"
                    className="w-full"
                    value={editMode ? "edit" : "view"}
                    onChange={(value) => setEditMode(value === "edit")}
                    options={[
                      { value: "view", label: "View" },
                      { value: "edit", label: "Edit" },
                    ]}
                  />
                </section>

                <div className="mx-3 border-t border-border" />
                <section className="py-2">
                  <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Bank
                  </p>
                  <OptionRow
                    icon={Settings2}
                    title="Edit details"
                    hint="Title, description, visibility and tags"
                    trailing={
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    }
                    onClick={() => closeAndRun(() => setDetailsOpen(true))}
                  />
                  <OptionRow
                    icon={CloudUpload}
                    title={
                      publishing
                        ? "Publishing…"
                        : status === "Published"
                          ? "Published"
                          : "Publish changes"
                    }
                    hint={
                      bank.isModified
                        ? "Save your local changes online"
                        : "No local changes to publish"
                    }
                    disabled={!bank.isModified || publishing}
                    onClick={() => void handlePublish()}
                  />
                </section>

                {editMode && (
                  <>
                    <div className="mx-3 border-t border-border" />
                    <section className="py-2">
                      <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        History
                      </p>
                      <OptionRow
                        icon={Undo2}
                        title="Undo"
                        disabled={!canUndo}
                        onClick={undo}
                      />
                      <OptionRow
                        icon={Redo2}
                        title="Redo"
                        disabled={!canRedo}
                        onClick={redo}
                      />
                    </section>
                  </>
                )}
              </>
            )}

            <div className="mx-3 border-t border-border" />
            <section className="py-2">
              <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Share &amp; export
              </p>
              {isOwner && (
                <OptionRow
                  icon={ArrowDownToLine}
                  title={downloading ? "Saving offline…" : "Save offline"}
                  hint="Download all questions to this device"
                  disabled={downloading}
                  onClick={() => void handleDownload()}
                />
              )}
              {isOwner && (
                <OptionRow
                  icon={Download}
                  title="Export"
                  hint="Download a printable copy"
                  onClick={() => closeAndRun(onExport)}
                />
              )}
              {(isOwner || bank.visibility === "public") && (
                <OptionRow
                  icon={Share2Icon}
                  title="Share"
                  hint={
                    bank.visibility === "public"
                      ? "Copy a link anyone can open"
                      : "Manage access or copy the bank link"
                  }
                  onClick={() => closeAndRun(onShare)}
                />
              )}
            </section>

            <div className="mx-3 border-t border-border" />
            <section className="py-2">
              <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Navigate
              </p>
              <OptionRow
                icon={House}
                title="Go to home"
                onClick={() => closeAndRun(() => router.push("/"))}
              />
            </section>
          </div>
        </SheetContent>
      </Sheet>

      <BankFormScreen
        oldBank={bank}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </>
  );
}
