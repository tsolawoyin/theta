import { useActiveBank } from "@/bank/provider/bank-provider";
import { EmptyBankState } from "./empty-state";
import {
  ChevronLeft,
  FolderPlus,
  Info,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { isFolder, isQuestion, collectFolderPath } from "@/bank/helpers/container";
import RenderQuestions from "../questions/question";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Folder from "@/bank/schema/folder";
import DeleteQuestionsDialog from "../dialogs/delete-container-questions-dialog";
import ShareDialog from "../dialogs/share-dialog";
import ExportDialog from "../dialogs/export-dialog";
import SearchDialog from "../dialogs/search-dialog";
import BankOptionsSheet from "./bank-options-sheet";
import CreateFolder from "../folders/create-folder-dialog";
import InlineFolderList from "../folders/inline-folder-list";
import { useUpdateSearchParams } from "@/hooks/useUpdatedSearchParams";
import { cn } from "@/lib/utils";

const iconButtonClass =
  "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

const searchButtonClass =
  "flex h-9 items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 text-left text-[13px] text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-muted";

const SearchButton = ({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) => (
  <button type="button" onClick={onClick} className={cn(searchButtonClass, className)}>
    <Search className="size-4 shrink-0" />
    <span className="truncate">Search questions…</span>
  </button>
);

/**
 * A quiet header: back and options share the nav line, search sits inline on
 * desktop and gets its own full-width row on mobile. Mode lives in the options
 * sheet; quick actions appear only when an owner is in Edit mode.
 */
const EditorHeader = () => {
  const {
    bank,
    currentFolder,
    isOwner,
    editMode,
    setEditMode,
    setCurrentFolder,
    setCurrentEditingQuestion,
    setOpenEditor,
  } = useActiveBank();
  const router = useRouter();
  const { setParams } = useUpdateSearchParams();

  const path = collectFolderPath(bank.nodes, currentFolder);

  const goToFolder = (folder: Folder | null) => {
    if ((folder?.id ?? null) === (currentFolder?.id ?? null)) return;
    setCurrentFolder(folder);
    // Push an entry so Back pops up through the folder tree instead of
    // jumping straight to the previous route.
    setParams({ f: folder?.id ?? null }, { replace: false });
  };

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/banks");
  };

  const startNewQuestion = () => {
    setEditMode(true);
    setCurrentEditingQuestion(null);
    setOpenEditor(true);
  };

  const [openShare, setOpenShare] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openSearch, setOpenSearch] = useState(false);
  const [openOptions, setOpenOptions] = useState(false);

  return (
    <header className="shrink-0 border-b border-border px-4 pb-3 pt-[calc(0.75rem+var(--safe-area-top,0px))] sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="ml-1 flex size-11 shrink-0 items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:size-auto sm:min-h-11 sm:px-2.5"
        >
          <ChevronLeft className="size-5" />
          <span className="hidden text-[13px] font-medium sm:inline">
            Back
          </span>
        </button>

        <SearchButton
          onClick={() => setOpenSearch(true)}
          className="hidden min-w-0 flex-1 md:flex md:max-w-sm"
        />

        <button
          type="button"
          onClick={() => setOpenOptions(true)}
          aria-label="Bank options"
          aria-haspopup="dialog"
          className={cn(iconButtonClass, "ml-auto md:ml-0")}
        >
          <MoreHorizontal className="size-[18px]" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1 overflow-hidden font-mono text-[11px] text-muted-foreground"
          >
            <button
              type="button"
              onClick={() => goToFolder(null)}
              className="max-w-[45%] shrink-0 truncate rounded transition-colors hover:text-foreground"
              title={bank.title}
            >
              <span className="text-foreground">{bank.title}</span>
            </button>
            {path.map((folder, index) => (
              <span key={folder.id} className="flex min-w-0 items-center gap-1">
                <span aria-hidden="true" className="shrink-0 text-muted-foreground/60">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => goToFolder(folder)}
                  aria-current={index === path.length - 1 ? "page" : undefined}
                  className={cn(
                    "min-w-0 truncate rounded transition-colors hover:text-foreground",
                    index === path.length - 1 && "text-foreground",
                  )}
                  title={folder.title}
                >
                  {folder.title}
                </button>
              </span>
            ))}
          </nav>
          <h1 className="mt-0.5 truncate text-[20px] font-semibold leading-tight tracking-tight sm:text-[22px]">
            {currentFolder ? currentFolder.title : bank.title}
          </h1>
        </div>

        {isOwner && editMode && (
          <div className="flex shrink-0 items-center gap-0.5">
            <CreateFolder folder={currentFolder}>
              <button
                type="button"
                aria-label="New folder"
                title="New folder"
                className={cn(iconButtonClass, "size-10")}
              >
                <FolderPlus className="size-[18px]" />
              </button>
            </CreateFolder>
            <button
              type="button"
              onClick={startNewQuestion}
              aria-label="New question"
              title="New question"
              className={cn(iconButtonClass, "size-10")}
            >
              <Plus className="size-[18px]" />
            </button>
          </div>
        )}
      </div>

      <SearchButton
        onClick={() => setOpenSearch(true)}
        className="mt-3 w-full md:hidden"
      />

      <ShareDialog open={openShare} onOpenChange={setOpenShare} />
      <ExportDialog open={openExport} onOpenChange={setOpenExport} />
      <SearchDialog open={openSearch} onOpenChange={setOpenSearch} />
      <BankOptionsSheet
        open={openOptions}
        onOpenChange={setOpenOptions}
        onExport={() => setOpenExport(true)}
        onShare={() => setOpenShare(true)}
      />
    </header>
  );
};

const PreviewHint = () => (
  <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-muted/40 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
    <Info className="mt-0.5 size-4 shrink-0" />
    <p>
      You&apos;re previewing this bank. Publish it when you want to share your
      changes.
    </p>
  </div>
);

const PanelContent = ({ onDeleteAll }: { onDeleteAll: () => void }) => {
  const { bank, currentFolder, editMode } = useActiveBank();

  const containerNodes = currentFolder ? currentFolder.nodes : bank.nodes;
  const hasFolders = Array.from(containerNodes.values()).some(isFolder);
  const questions = Array.from(containerNodes.values())
    .filter((child) => isQuestion(child))
    .sort((a, b) => a.rank.localeCompare(b.rank));

  if (!hasFolders && questions.length === 0) {
    return <EmptyBankState />;
  }

  return (
    <div>
      <InlineFolderList />

      {questions.length > 0 && (
        <section>
          <div className="mb-1 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Questions
              </h2>
              <span className="font-mono text-[10px] text-muted-foreground">
                {questions.length}
              </span>
            </div>
            {editMode && (
              <button
                type="button"
                onClick={onDeleteAll}
                className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-3" />
                Delete all
              </button>
            )}
          </div>
          <div className="border-t border-border">
            <RenderQuestions questions={questions} />
          </div>
        </section>
      )}
    </div>
  );
};

export default function Panel() {
  const { currentFolder, preview } = useActiveBank();
  const [deleteTarget, setDeleteTarget] = useState<Folder | null | undefined>(
    undefined,
  );

  return (
    <main className="flex h-svh min-h-0 flex-col overflow-hidden bg-background">
      <EditorHeader />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-4 sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="mx-auto w-full max-w-5xl">
          {preview && <PreviewHint />}
          <PanelContent
            onDeleteAll={() => setDeleteTarget(currentFolder ?? null)}
          />
        </div>
      </div>

      <DeleteQuestionsDialog
        folder={deleteTarget ?? null}
        open={deleteTarget !== undefined}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(undefined);
        }}
      />
    </main>
  );
}
