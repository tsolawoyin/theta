"use client";

import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import { Root } from "@/bank/schema/constant";
import Folder from "@/bank/schema/folder";
import {
  Question,
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
} from "@/bank/schema/question";
import { ChevronRight, GripVertical, MoreVertical } from "lucide-react";
import {
  collectQuestionsInContainer,
  getAllQuestionsInContainer,
  isFolder,
} from "@/bank/helpers/container";
import { useBank } from "@/bank/provider/bank-provider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSortable } from "@dnd-kit/sortable";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface RenderFolderProps {
  children: Root;
  onSelectFolder: (folder: Folder) => void;
  onSelectQuestions: (questions: Question[]) => void;
  onDeleteAllQuestions?: (folder: Folder) => void;
  onRenameFolder?: (folder: Folder) => void;
  onDeleteFolder?: (folder: Folder) => void;
  onCreateSubfolder?: (folder: Folder) => void;
  onFolderActions?: (folder: Folder) => void;
  editMode?: boolean;
  depth?: number;
  expandedFolderIds?: Set<string>;
  /** Folder whose children are being rendered. null = bank root. */
  containerId?: string | null;
}

export default function RenderFolder({
  children,
  onSelectFolder,
  onSelectQuestions,
  onDeleteAllQuestions,
  onRenameFolder,
  onDeleteFolder,
  onCreateSubfolder,
  onFolderActions,
  editMode = false,
  depth = 0,
  expandedFolderIds,
  containerId = null,
}: RenderFolderProps) {
  const items = Array.from(children.values());
  const folders = items.filter(isFolder).sort((a, b) => a.rank.localeCompare(b.rank));

  return (
    <div className="flex flex-col">
      <SortableContext
        items={folders.map((folder) => folder.id)}
        strategy={verticalListSortingStrategy}
      >
        {folders.map((folder) => (
          <FolderRow
            key={folder.id}
            folder={folder}
            onSelectFolder={onSelectFolder}
            onSelectQuestions={onSelectQuestions}
            onDeleteAllQuestions={onDeleteAllQuestions}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
            onCreateSubfolder={onCreateSubfolder}
            onFolderActions={onFolderActions}
            editMode={editMode}
            depth={depth}
            expandedFolderIds={expandedFolderIds}
            containerId={containerId}
          />
        ))}
      </SortableContext>
    </div>
  );
}

function FolderRow({
  folder,
  onSelectFolder,
  onSelectQuestions,
  onDeleteAllQuestions,
  onRenameFolder,
  onDeleteFolder,
  onCreateSubfolder,
  onFolderActions,
  editMode,
  depth,
  expandedFolderIds,
  containerId,
}: {
  folder: Folder;
  onSelectFolder: (folder: Folder) => void;
  onSelectQuestions: (questions: Question[]) => void;
  onDeleteAllQuestions?: (folder: Folder) => void;
  onRenameFolder?: (folder: Folder) => void;
  onDeleteFolder?: (folder: Folder) => void;
  onCreateSubfolder?: (folder: Folder) => void;
  onFolderActions?: (folder: Folder) => void;
  editMode?: boolean;
  depth: number;
  expandedFolderIds?: Set<string>;
  containerId: string | null;
}) {
  const [open, setOpen] = useState(expandedFolderIds?.has(folder.id) ?? false);
  const { currentFolder } = useBank();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: folder.id,
    data: { parentId: containerId },
    disabled: !editMode,
  });
  const directQuestionCount = getAllQuestionsInContainer(folder).length;
  const selected = currentFolder?.id === folder.id;
  const hasSubfolders = Array.from(folder.nodes.values()).some(isFolder);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div
        ref={setNodeRef}
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
        }}
        className={cn(isDragging && "relative z-20 opacity-60")}
      >
        <div
          className={cn(
            "mx-2 flex items-center gap-1 rounded-lg pr-2 transition-colors hover:bg-muted/60",
            selected && "bg-muted",
          )}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
        >
          {editMode && (
            <button
              type="button"
              aria-label={`Reorder ${folder.title}`}
              {...attributes}
              {...listeners}
              className="flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </button>
          )}
          {hasSubfolders ? (
            <CollapsibleTrigger
              render={
                <button
                  type="button"
                  aria-label={open ? `Collapse ${folder.title}` : `Expand ${folder.title}`}
                  className="flex size-8 shrink-0 items-center justify-center text-muted-foreground"
                />
              }
            >
              <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
            </CollapsibleTrigger>
          ) : (
            <div className="size-8 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => onSelectFolder(folder)}
            className={cn(
              "min-w-0 flex-1 truncate py-2.5 text-left text-[14px]",
              depth === 0 ? "font-semibold" : "font-normal",
              selected && "font-semibold",
            )}
          >
            {folder.title}
          </button>

          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {directQuestionCount}
          </span>
          {editMode && (
            <button
              type="button"
              aria-label={`More actions for ${folder.title}`}
              onClick={() => onFolderActions?.(folder)}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <MoreVertical className="size-4" />
            </button>
          )}
        </div>

        {hasSubfolders && (
          <CollapsibleContent>
            <RenderFolder
              children={folder.nodes}
              onSelectFolder={onSelectFolder}
              onSelectQuestions={onSelectQuestions}
              onDeleteAllQuestions={onDeleteAllQuestions}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onCreateSubfolder={onCreateSubfolder}
              onFolderActions={onFolderActions}
              editMode={editMode}
              depth={depth + 1}
              expandedFolderIds={expandedFolderIds}
              containerId={folder.id}
            />
          </CollapsibleContent>
        )}
      </div>
    </Collapsible>
  );
}

export async function handleCopyFolderQuestion(folder: Folder) {
  const details = collectQuestionsInContainer(folder).map((question) => ({
    body: question.body,
    explanation: question.explanation ?? "",
    ...(question instanceof Choice
      ? {
          type: "choice",
          options: question.options,
          correctIndices: question.correctIndices,
          selectionMode: question.selectionMode,
        }
      : {}),
    ...(question instanceof TrueFalse
      ? {
          type: "true_false",
          isTrue: question.isTrue,
        }
      : {}),
    ...(question instanceof ShortAnswer
      ? {
          type: "short_answer",
          acceptableAnswers: question.acceptableAnswers,
        }
      : {}),
    ...(question instanceof Numeric
      ? {
          type: "numeric",
          correctValue: question.correctValue,
          tolerance: question.tolerance,
        }
      : {}),
  }));

  if (details.length === 0) {
    toast.error("No questions to copy", {
      position: "top-right",
      description: `No questions in "${folder.title}" yet`,
    });
    return;
  }

  try {
    await navigator.clipboard.writeText(JSON.stringify(details));
    toast.success(`Copied ${details.length} question${details.length === 1 ? "" : "s"}`, {
      position: "top-right",
      description: "Paste them into any bank via AI → Preview",
    });
  } catch {
    toast.error("Couldn't copy questions", {
      position: "top-right",
      description: "Clipboard access was blocked by the browser",
    });
  }
}
