import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pencil, Trash2, Check, CopyIcon, MoreVertical, ChevronDown } from "lucide-react";
import { useActiveBank } from "@/bank/provider/bank-provider";
import { useState } from "react";
import { toast } from "sonner";
import { cn, timeAgo } from "@/lib/utils";
import MathContent from "@/editor/render-math";
import { questionStudyFor } from "@/bank/question-types/study-registry";
import { questionTypeFor, questionTypeLabel } from "@/bank/question-types";
import { questionCardMeta, questionCopyText } from "@/bank/question-types/text";
import { choiceInstruction } from "@/bank/helpers/exports";
import { Question } from "@/bank/schema/question";

const actionButtonClass =
  "flex size-9 items-center justify-center rounded-lg text-muted-foreground opacity-100 transition-all hover:bg-muted hover:text-foreground md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100";

const menuItemClass = "min-h-11 gap-2 px-2.5 py-2 text-[14px]";

export function RenderQuestion({
  question,
  index,
}: {
  question: Question;
  index: number;
}) {
  const {
    bank,
    setBank,
    isOwner,
    tempQuestions,
    setTempQuestions,
    editMode,
    setCurrentEditingQuestion,
    setOpenEditor,
    preview,
  } = useActiveBank();

  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const Study = questionStudyFor(questionTypeFor(question));
  const cardMeta = questionCardMeta(question, { revealAnswer: editMode });
  const instruction = choiceInstruction(question);

  const patchQuestion = (next: Question) => {
    if (!isOwner) return;
    if (tempQuestions?.has(next.id)) {
      const copyMap = new Map(tempQuestions);
      copyMap.set(next.id, next);
      setTempQuestions(copyMap);
      return;
    }
    setBank(bank.patchNode({ nodeId: next.id, patch: next }));
  };

  const handleDeleteQuestion = () => {
    if (!isOwner) return;
    if (tempQuestions?.has(question.id)) {
      const copyMap = new Map(tempQuestions);
      copyMap.delete(question.id);
      setTempQuestions(copyMap);
      return;
    }

    setBank(bank.removeNode({ nodeId: question.id }));
  };

  const handleCopy = async (ev: React.MouseEvent) => {
    ev.stopPropagation();
    await navigator.clipboard.writeText(questionCopyText(question));
    toast.success("Copied", { position: "top-center" });
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <article className="group border-b border-border py-2.5 transition-colors last:border-b-0">
      <div className="flex items-start gap-2 px-1 sm:px-2">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setExpanded((value) => !value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setExpanded((value) => !value);
            }
          }}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg py-1 text-left"
        >
          <span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground/70">
            {String(index).padStart(2, "0")}
          </span>

          <div className="min-w-0 flex-1">
            <div className="block text-[15px] font-medium leading-[1.5] text-foreground transition-colors group-hover:text-primary">
              <MathContent html={question.body} className="whitespace-pre-line" />
            </div>
            {instruction && (
              <p className="mt-0.5 text-[12px] font-medium text-primary">{instruction}</p>
            )}

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
              <span className="uppercase tracking-wider">
                {questionTypeLabel(question)}
              </span>
              {cardMeta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="min-w-0 truncate">{cardMeta}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span
                className="whitespace-nowrap"
                title={`Last edited ${new Date(question.updatedAt).toLocaleString()}`}
              >
                {bank.revision > 1
                  ? `v${bank.revision} · ${timeAgo(question.updatedAt)}`
                  : timeAgo(question.updatedAt)}
              </span>
            </div>
          </div>

          <ChevronDown
            className={cn(
              "mt-1 size-4 shrink-0 text-muted-foreground transition-transform md:hidden",
              expanded && "rotate-180",
            )}
          />
        </div>

        {(!preview || (isOwner && editMode)) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={`More actions for question ${index}`}
                  title="More actions"
                  className={actionButtonClass}
                />
              }
            >
              <MoreVertical className="size-[18px]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44 p-1.5">
              {isOwner && editMode && (
                <DropdownMenuItem
                  className={menuItemClass}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setCurrentEditingQuestion(question);
                    setOpenEditor(true);
                  }}
                >
                  <Pencil className="size-4" />
                  Edit
                </DropdownMenuItem>
              )}
              {!preview && (
                <DropdownMenuItem className={menuItemClass} onClick={handleCopy}>
                  {copied ? (
                    <Check className="size-4" />
                  ) : (
                    <CopyIcon className="size-4" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </DropdownMenuItem>
              )}
              {isOwner && editMode && (
                <DropdownMenuItem
                  variant="destructive"
                  className={menuItemClass}
                  onClick={handleDeleteQuestion}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {expanded && (
        <div className="pb-2 pl-9 pr-1 sm:pl-10">
          {Study ? (
            <Study question={question} editMode={editMode} onPatch={patchQuestion} />
          ) : (
            <>
              <p className="text-[13px] text-muted-foreground">
                {editMode
                  ? "This question type can't be edited in this build."
                  : "This question type is read-only in this build."}
              </p>
              {question.explanation && (
                <div className="pt-2 text-[14px] leading-[1.5]">
                  <MathContent html={question.explanation} className="whitespace-pre-line" />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}

export default function RenderQuestions({ questions }: { questions: Question[] }) {
  return (
    <div className="flex flex-col">
      {questions.map((question, index) => (
        <RenderQuestion
          key={question.id}
          question={question}
          index={index + 1}
        />
      ))}
    </div>
  );
}
