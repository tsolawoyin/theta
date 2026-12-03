"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { AlertCircle, ChevronDown } from "lucide-react";

import FullScreenOverlay from "@/components/design/full-screen-overlay";
import StepCard from "@/components/design/step-card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import MathContent from "@/editor/render-math";
import { answerLabel, htmlToText } from "@/bank/helpers/exports";
import { buildAiPrompt } from "@/bank/helpers/prompt-builder";
import { useBank } from "@/bank/provider/bank-provider";
import { questionFormFor, type QuestionFormProps } from "@/bank/question-types/form-registry";
import {
  IMPLEMENTED_QUESTION_TYPES,
  questionTypeFor,
  questionTypeLabel,
  type QuestionType,
} from "@/bank/question-types";
import {
  Choice,
  Numeric,
  Question,
  ShortAnswer,
  TrueFalse,
} from "@/bank/schema/question";
import type { NodeId } from "@/bank/schema/node";
import { cn } from "@/lib/utils";

type EditorMode = "ai" | "manual";
type EditorStep = "form" | "review";

type ReviewIssue = "type" | "stem" | "options" | "answer" | "fields";
type ReviewIssues = Record<string, ReviewIssue[]>;

type PreviewResult = {
  issues: ReviewIssues;
  sourceTypes: Record<string, string>;
};

type AiQuestion = {
  type?: unknown;
  body?: unknown;
  /** Legacy stem field, still accepted but no longer generated. */
  content?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  correctAnswers?: unknown;
  correctIndices?: unknown;
  acceptableAnswers?: unknown;
  answers?: unknown;
  correctValue?: unknown;
  tolerance?: unknown;
  isTrue?: unknown;
  explanation?: unknown;
  selectionMode?: unknown;
  selection_mode?: unknown;
};

/**
 * The question editor: a full-screen takeover that holds the whole
 * "add a question" journey — the AI paste flow, the manual form and the
 * review of what was pasted.
 */
export default function QuestionEditorScreen() {
  const {
    openEditor,
    setOpenEditor,
    currentEditingQuestion,
    setCurrentEditingQuestion,
    setTempQuestions,
  } = useBank();
  const targetName = useTargetName();

  const [mode, setMode] = useState<EditorMode>("manual");
  const [step, setStep] = useState<EditorStep>("form");
  const [questionType, setQuestionType] = useState<QuestionType>("choice");
  const [reviewIssues, setReviewIssues] = useState<ReviewIssues>({});
  const [sourceTypes, setSourceTypes] = useState<Record<string, string>>({});
  const [reviewEditingId, setReviewEditingId] = useState<NodeId | null>(null);

  // Every open starts on the plain form. Paste-from-AI is an alternate path,
  // not the default front door.
  useEffect(() => {
    if (!openEditor) return;
    toast.dismiss();
    setStep("form");
    setMode("manual");
    setReviewIssues({});
    setSourceTypes({});
    setReviewEditingId(null);
  }, [openEditor]);

  // Leaving the flow by Back, Cancel or Escape discards an uncommitted AI
  // preview. A successful add clears the same staging area before closing.
  const clearStagedQuestions = useCallback(() => {
    setTempQuestions(null);
    setReviewIssues({});
    setSourceTypes({});
    setReviewEditingId(null);
  }, [setTempQuestions]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) clearStagedQuestions();
      setOpenEditor(nextOpen);
    },
    [clearStagedQuestions, setOpenEditor],
  );

  const handleBackFromReview = useCallback(() => {
    if (reviewEditingId) {
      setReviewEditingId(null);
      return;
    }
    clearStagedQuestions();
    setStep("form");
  }, [clearStagedQuestions, reviewEditingId]);

  const title =
    step === "review"
      ? reviewEditingId
        ? "Edit imported question"
        : "Review"
      : mode === "ai"
        ? "Paste from AI"
        : currentEditingQuestion
          ? "Edit question"
          : "New question";

  const handleFormDone = (close: boolean) => {
    if (close) setOpenEditor(false);
    else setCurrentEditingQuestion(null);
  };

  return (
    <FullScreenOverlay open={openEditor} onOpenChange={handleOpenChange} label={title}>
      <div className="flex h-full min-h-0 flex-col bg-background">
        <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 pt-5 sm:px-5 md:px-6 lg:px-8 xl:px-10">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold leading-6">{title}</h2>
            {step !== "review" && !currentEditingQuestion && (
              <p className="mt-0.5 truncate font-mono text-[12px] text-muted-foreground">
                Adding to: {targetName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (step === "review") handleBackFromReview();
              else handleOpenChange(false);
            }}
            className="-mr-2 flex min-h-11 shrink-0 items-center px-2 text-[15px] text-foreground"
          >
            {step === "review" ? "Back" : "Cancel"}
          </button>
        </header>

        {step === "review" ? (
          <ReviewStep
            reviewIssues={reviewIssues}
            setReviewIssues={setReviewIssues}
            sourceTypes={sourceTypes}
            setSourceTypes={setSourceTypes}
            editingId={reviewEditingId}
            setEditingId={setReviewEditingId}
          />
        ) : (
          <>
            {!currentEditingQuestion && (
              <div className="shrink-0 px-4 pt-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
                <div className="mx-auto flex w-full max-w-3xl flex-wrap items-end justify-between gap-x-4 gap-y-3">
                  <div className="min-w-0">
                    <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Question type
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      {IMPLEMENTED_QUESTION_TYPES.map((type) => {
                        const active = type === questionType;
                        return (
                          <button
                            key={type}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setQuestionType(type)}
                            className={cn(
                              "min-h-9 border-b-2 px-1.5 text-[14px] transition-colors",
                              active
                                ? "border-foreground font-semibold text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {questionTypeLabel(type)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode(mode === "ai" ? "manual" : "ai")}
                    className="min-h-9 rounded-lg px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {mode === "ai" ? "Manual form →" : "Paste from AI →"}
                  </button>
                </div>
              </div>
            )}

            {mode === "ai" ? (
              <AiStep
                questionType={questionType}
                onPreviewed={(result) => {
                  setReviewIssues(result.issues);
                  setSourceTypes(result.sourceTypes);
                  setReviewEditingId(null);
                  setStep("review");
                }}
              />
            ) : (
              <QuestionFormStep questionType={questionType} onDone={handleFormDone} />
            )}
          </>
        )}
      </div>
    </FullScreenOverlay>
  );
}

function useTargetName() {
  const { bank, currentFolder } = useBank();
  return currentFolder?.title ?? bank?.title ?? "this bank";
}

/* ------------------------------------------------------------------ */
/* Manual form dispatch                                                */
/* ------------------------------------------------------------------ */

function QuestionFormStep({
  onDone,
  questionType,
}: QuestionFormProps & { questionType: QuestionType }) {
  const { currentEditingQuestion } = useBank();
  // Editing locks the type: the selector is hidden and the existing question
  // decides which form opens.
  const type: QuestionType = currentEditingQuestion
    ? questionTypeFor(currentEditingQuestion)
    : questionType;
  const Form = questionFormFor(type);

  if (!Form) return <UnsupportedQuestionForm type={type} onDone={onDone} />;

  return <Form key={currentEditingQuestion?.id ?? `new-${questionType}`} onDone={onDone} />;
}

function UnsupportedQuestionForm({
  type,
  onDone,
}: {
  type: QuestionType;
  onDone: (close: boolean) => void;
}) {
  return (
    <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 border border-warning-foreground bg-warning p-4 text-[14px] leading-[1.5]">
        <p>Editing {type} questions is not available yet.</p>
        <Button type="button" onClick={() => onDone(true)} className="w-full">
          Close
        </Button>
      </div>
    </div>
  );
}

function extractJsonCandidates(raw: string): string[] {
  const trimmed = raw.trim();
  const fenced = [...trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((match) =>
    match[1].trim(),
  );
  return fenced.length > 0 ? fenced : [trimmed];
}

/**
 * AI answers arrive as a fenced JSON block (or bare JSON with a bit of
 * chatty preamble). Pull the array out of whatever shape was pasted.
 */
function parseQuestions(raw: string): AiQuestion[] {
  const candidates = extractJsonCandidates(raw);
  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { questions?: unknown })?.questions)
          ? ((parsed as { questions: unknown[] }).questions)
          : [parsed];

      if (!list.every((item) => item && typeof item === "object" && !Array.isArray(item))) {
        throw new Error("Invalid question list");
      }
      return list as AiQuestion[];
    } catch (error) {
      lastError = error;
    }
  }

  // Last resort: a fence may contain commentary around the JSON array.
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(raw.slice(start, end + 1));
      if (Array.isArray(parsed)) return parsed as AiQuestion[];
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Invalid question list");
}

function normalizeAiQuestionType(value: unknown): QuestionType | null {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
  if (
    raw === "choice" ||
    raw === "mcq" ||
    raw === "multiple-choice" ||
    raw === "multiple-response" ||
    raw === "mr"
  ) {
    return "choice";
  }
  if (raw === "true-false" || raw === "truefalse" || raw === "tf") return "true_false";
  if (raw === "short-answer" || raw === "shortanswer" || raw === "sa") return "short_answer";
  if (raw === "numeric" || raw === "number") return "numeric";
  return null;
}

function parseBooleanAnswer(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return null;
}

function parseStrictNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) return Number(trimmed);
  }
  return NaN;
}

function readQuestionBody(item: AiQuestion): string {
  if (typeof item.body === "string") return item.body;
  if (typeof item.content === "string") return item.content;
  return "";
}

function blankQuestionForType(
  type: QuestionType,
  common: { bankId: string; parentId?: string; body: string; explanation?: string },
): Question {
  if (type === "choice") {
    return new Choice({ ...common, options: [], correctIndices: [], selectionMode: "one" });
  }
  if (type === "true_false") return new TrueFalse({ ...common, isTrue: false });
  if (type === "short_answer") return new ShortAnswer({ ...common, acceptableAnswers: [] });
  return new Numeric({ ...common, correctValue: 0, tolerance: 0 });
}

function AiStep({
  questionType,
  onPreviewed,
}: {
  questionType: QuestionType;
  onPreviewed: (result: PreviewResult) => void;
}) {
  const { bank, currentFolder, setTempQuestions } = useBank();
  const targetName = useTargetName();
  const [raw, setRaw] = useState("");
  const [topic, setTopic] = useState(targetName);

  const handleCreatePrompt = async () => {
    // The paste flow needs the answer as text, so the prompt asks for a
    // fenced JSON block instead of a downloadable file.
    const prompt = buildAiPrompt({
      topic,
      questionType,
      canCreateDownloadableFile: false,
    });
    await navigator.clipboard.writeText(prompt);
    toast.success("Prompt copied", { position: "top-right" });
  };

  const handlePreview = () => {
    if (!bank) return;

    try {
      const parsed = parseQuestions(raw);
      const questions: Question[] = [];
      const issues: ReviewIssues = {};
      const sourceTypes: Record<string, string> = {};

      const flag = (question: Question, issue: ReviewIssue) => {
        const current = issues[question.id] ?? [];
        if (!current.includes(issue)) issues[question.id] = [...current, issue];
      };

      for (const item of parsed) {
        const body = readQuestionBody(item);
        const common = {
          bankId: bank.id,
          parentId: currentFolder?.id,
          body,
          explanation: typeof item.explanation === "string" ? item.explanation : undefined,
        };

        const rawType = typeof item.type === "string" ? item.type.trim() : "";
        const detected = normalizeAiQuestionType(item.type);
        const type = detected ?? questionType;
        const normalizedRawType = rawType.toLowerCase().replace(/[\s_]+/g, "-");
        let question: Question;

        if (type === "true_false") {
          const isTrue =
            parseBooleanAnswer(item.isTrue) ?? parseBooleanAnswer(item.correctAnswer);
          question = new TrueFalse({ ...common, isTrue: isTrue ?? false });
          if (isTrue === null) flag(question, "answer");
        } else if (type === "choice") {
          const options = Array.isArray(item.options)
            ? item.options.map((option) => String(option))
            : [];
          const usableOptions = options.filter((option) => htmlToText(option).trim());
          const correctIndices: number[] = [];
          let hadInvalidIndex = false;

          const addIndex = (value: unknown) => {
            if (typeof value === "number" && Number.isInteger(value)) {
              if (value >= 0 && value < options.length) correctIndices.push(value);
              else hadInvalidIndex = true;
              return;
            }
            if (typeof value === "string" && /^\d+$/.test(value.trim())) {
              const index = Number(value);
              if (index >= 0 && index < options.length) {
                correctIndices.push(index);
                return;
              }
            }
            const byText = options.indexOf(String(value));
            if (byText >= 0) correctIndices.push(byText);
            else hadInvalidIndex = true;
          };

          if (Array.isArray(item.correctIndices)) {
            item.correctIndices.forEach(addIndex);
          } else if (Array.isArray(item.correctAnswers)) {
            item.correctAnswers.forEach(addIndex);
          } else if (item.correctAnswer !== undefined && item.correctAnswer !== null) {
            if (String(item.correctAnswer).trim()) addIndex(item.correctAnswer);
          }

          const unique = [...new Set(correctIndices)].sort((a, b) => a - b);
          const sm = item.selectionMode ?? item.selection_mode;
          const selectionMode: "one" | "any" =
            sm === "any"
              ? "any"
              : sm === "one"
                ? "one"
                : normalizedRawType === "multiple-response" || normalizedRawType === "mr"
                  ? "any"
                  : unique.length > 1
                    ? "any"
                    : "one";

          question = new Choice({
            ...common,
            options,
            correctIndices: unique,
            selectionMode,
          });

          if (options.length < 2 || usableOptions.length < 2) flag(question, "options");
          if (options.length > 6 || hadInvalidIndex) flag(question, "fields");
          if (selectionMode === "one" && unique.length !== 1) flag(question, "answer");
        } else if (type === "short_answer") {
          const sourceAnswers = Array.isArray(item.acceptableAnswers)
            ? item.acceptableAnswers
            : Array.isArray(item.answers)
              ? item.answers
              : [];
          const acceptableAnswers = [
            ...new Set(
              sourceAnswers
                .map((answer) => String(answer))
                .filter((answer) => htmlToText(answer).trim()),
            ),
          ];
          question = new ShortAnswer({ ...common, acceptableAnswers });
          if (acceptableAnswers.length === 0) flag(question, "answer");
        } else if (type === "numeric") {
          const correctValue = parseStrictNumber(item.correctValue);
          const hasTolerance =
            item.tolerance !== undefined &&
            item.tolerance !== null &&
            String(item.tolerance).trim() !== "";
          const tolerance = hasTolerance ? parseStrictNumber(item.tolerance) : 0;

          question = new Numeric({
            ...common,
            correctValue: Number.isFinite(correctValue) ? correctValue : 0,
            tolerance: Number.isFinite(tolerance) && tolerance >= 0 ? tolerance : 0,
          });
          if (!Number.isFinite(correctValue)) flag(question, "answer");
          if (!Number.isFinite(tolerance) || tolerance < 0) flag(question, "fields");
        } else {
          question = blankQuestionForType(type, common);
          flag(question, "type");
          flag(question, "answer");
        }

        if (!htmlToText(body).trim()) flag(question, "stem");
        if (!detected) flag(question, "type");

        sourceTypes[question.id] = rawType;
        questions.push(question);
      }

      setTempQuestions(new Map(questions.map((question) => [question.id, question])));
      onPreviewed({ issues, sourceTypes });
    } catch {
      toast.error("Parse error", {
        position: "top-right",
        description:
          "The structure pasted is not formatted correctly. Generate again with your AI and paste back.",
      });
    }
  };

  return (
    <>
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-[14px]">
          <StepCard number={1} title="Copy the prompt">
            <label htmlFor="ai-topic" className="text-[13px] text-muted-foreground">
              Topic
            </label>
            <Input
              id="ai-topic"
              value={topic}
              onChange={(ev) => setTopic(ev.target.value)}
              className="h-11 rounded-xl border border-input bg-card px-4 text-[15px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            />
            <Button
              type="button"
              variant="outline"
              disabled={!topic}
              onClick={handleCreatePrompt}
              className="flex h-11 items-center justify-center rounded-xl border border-primary/40 bg-background text-[13px] font-semibold text-primary transition-colors hover:bg-accent/50"
            >
              Copy prompt
            </Button>
            <p className="text-[13px] leading-[1.45] text-muted-foreground">
              Paste it into Claude or ChatGPT. Add question count, difficulty, or a file to base
              questions on in that chat.
            </p>
          </StepCard>

          <StepCard number={2} title="Paste what the AI gives you">
            <Textarea
              value={raw}
              onChange={(ev) => setRaw(ev.target.value)}
              placeholder="Paste the response here"
              className="h-[150px] resize-none rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            />
          </StepCard>
        </div>
      </div>

      <footer className="flex shrink-0 flex-col gap-2 border-t border-border bg-background px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          <Button
            type="button"
            disabled={!raw.trim()}
            onClick={handlePreview}
            className="h-11 w-full rounded-xl bg-primary text-[14px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Preview questions
          </Button>
        </div>
      </footer>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Review                                                              */
/* ------------------------------------------------------------------ */

type ReviewStepProps = {
  reviewIssues: ReviewIssues;
  setReviewIssues: Dispatch<SetStateAction<ReviewIssues>>;
  sourceTypes: Record<string, string>;
  setSourceTypes: Dispatch<SetStateAction<Record<string, string>>>;
  editingId: NodeId | null;
  setEditingId: Dispatch<SetStateAction<NodeId | null>>;
};

const ISSUE_ORDER: ReviewIssue[] = ["type", "stem", "options", "answer", "fields"];

const ISSUE_LABELS: Record<ReviewIssue, string> = {
  type: "Needs type",
  stem: "Needs stem",
  options: "Check options",
  answer: "Needs answer",
  fields: "Check fields",
};

/** Recheck the live staged question so edits and type changes stay honest. */
function issuesForQuestion(question: Question, flagged: ReviewIssue[] = []): ReviewIssue[] {
  const found = new Set<ReviewIssue>(flagged);

  if (!htmlToText(question.body).trim()) found.add("stem");

  if (question instanceof Choice) {
    const usableOptions = question.options.filter((option) => htmlToText(option).trim());
    if (question.options.length < 2 || usableOptions.length < 2) found.add("options");
    if (
      question.correctIndices.some(
        (index) => !Number.isInteger(index) || index < 0 || index >= question.options.length,
      )
    ) {
      found.add("fields");
    }
    if (question.selectionMode === "one" && question.correctIndices.length !== 1) {
      found.add("answer");
    }
  } else if (question instanceof ShortAnswer) {
    const answers = question.acceptableAnswers.filter((answer) => htmlToText(answer).trim());
    if (answers.length === 0) found.add("answer");
  } else if (question instanceof Numeric) {
    if (!Number.isFinite(question.correctValue)) found.add("answer");
    if (!Number.isFinite(question.tolerance) || question.tolerance < 0) found.add("fields");
  }

  return ISSUE_ORDER.filter((issue) => found.has(issue));
}

function reviewDetail(question: Question): string {
  if (question instanceof Choice) {
    const answer = question.correctIndices.length
      ? `Answer ${answerLabel(question)}`
      : question.selectionMode === "one"
        ? "Answer not set"
        : "No answers selected";
    return `${question.options.length} options · ${question.isSingleAnswer ? "single choice" : "multiple response"} · ${answer}`;
  }
  if (question instanceof TrueFalse) {
    return `Answer ${answerLabel(question)}`;
  }
  if (question instanceof ShortAnswer) {
    const answers = question.acceptableAnswers
      .map((answer) => htmlToText(answer))
      .filter(Boolean);
    return answers.length ? `Answer ${answers.join(", ")}` : "No accepted answers";
  }
  if (question instanceof Numeric) {
    const value = Number.isFinite(question.correctValue) ? question.correctValue : "—";
    return `Answer ${value}${question.tolerance ? ` ± ${question.tolerance}` : ""}`;
  }
  return "Review answer";
}

function StatusChips({ issues }: { issues: ReviewIssue[] }) {
  if (issues.length === 0) {
    return (
      <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        Ready
      </span>
    );
  }

  return (
    <>
      {issues.slice(0, 2).map((issue) => (
        <span
          key={issue}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
        >
          <AlertCircle className="size-3" aria-hidden="true" />
          {ISSUE_LABELS[issue]}
        </span>
      ))}
      {issues.length > 2 ? (
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          +{issues.length - 2}
        </span>
      ) : null}
    </>
  );
}

function TypePicker({
  value,
  onSelect,
}: {
  value: QuestionType;
  onSelect: (type: QuestionType) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Type
            </span>
            {questionTypeLabel(value)}
            <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
          </button>
        }
      />
      <DropdownMenuContent
        align="end"
        data-overlay-focus-exempt=""
        className="min-w-44 p-1.5"
      >
        {IMPLEMENTED_QUESTION_TYPES.map((type) => (
          <DropdownMenuItem
            key={type}
            className="min-h-9 px-2.5 text-[13px]"
            onClick={() => onSelect(type)}
          >
            {questionTypeLabel(type)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function questionWithType(question: Question, type: QuestionType): Question {
  const common = {
    id: question.id,
    bankId: question.bankId,
    parentId: question.parentId ?? undefined,
    rank: question.rank,
    createdAt: question.createdAt,
    body: question.body,
    explanation: question.explanation ?? undefined,
  };

  if (type === "choice") {
    return new Choice({ ...common, options: [], correctIndices: [], selectionMode: "one" });
  }
  if (type === "true_false") return new TrueFalse({ ...common, isTrue: false });
  if (type === "short_answer") return new ShortAnswer({ ...common, acceptableAnswers: [] });
  return new Numeric({ ...common, correctValue: 0, tolerance: 0 });
}

export function ReviewStep({
  reviewIssues,
  setReviewIssues,
  sourceTypes,
  setSourceTypes,
  editingId,
  setEditingId,
}: ReviewStepProps) {
  const { tempQuestions, setTempQuestions, bank, currentFolder, setBank, setOpenEditor } =
    useBank();

  const questions = useMemo(
    () =>
      Array.from(tempQuestions?.values() ?? []).filter(
        (question): question is Question => question instanceof Question,
      ),
    [tempQuestions],
  );
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const getIssues = (question: Question) =>
    issuesForQuestion(question, reviewIssues[question.id] ?? []);
  const isSelected = (question: Question) =>
    selected[question.id] ?? getIssues(question).length === 0;

  const included = questions.filter(isSelected);
  const attentionCount = questions.filter((question) => getIssues(question).length > 0).length;
  const editingIndex = questions.findIndex((question) => question.id === editingId);
  const editingQuestion = editingIndex >= 0 ? questions[editingIndex] : null;

  const saveStagedQuestion = (next: Question) => {
    setTempQuestions((prev) => {
      if (!prev) return prev;
      const updated = new Map(prev);
      updated.set(next.id, next);
      return updated;
    });
    setReviewIssues((prev) => {
      const updated = { ...prev };
      delete updated[next.id];
      return updated;
    });
    setSourceTypes((prev) => ({ ...prev, [next.id]: questionTypeFor(next) }));
    setSelected((prev) => ({ ...prev, [next.id]: true }));
  };

  const convertStagedQuestion = (nextType: QuestionType) => {
    if (!editingQuestion || questionTypeFor(editingQuestion) === nextType) return;

    const next = questionWithType(editingQuestion, nextType);
    setTempQuestions((prev) => {
      if (!prev) return prev;
      const updated = new Map(prev);
      updated.set(next.id, next);
      return updated;
    });
    setReviewIssues((prev) => ({ ...prev, [next.id]: ["answer"] }));
    setSourceTypes((prev) => ({ ...prev, [next.id]: nextType }));
    setSelected((prev) => ({ ...prev, [next.id]: false }));
  };

  const addQuestions = () => {
    if (!bank || included.length === 0) return;

    const invalid = included.filter((question) => getIssues(question).length > 0);
    if (invalid.length > 0) {
      toast.error("Fix questions marked for attention before adding them", {
        position: "top-right",
      });
      return;
    }

    setBank((prev) =>
      prev
        ? prev.addNodes({
            nodes: included,
            parentId: currentFolder?.id ?? null,
          })
        : prev,
    );
    setTempQuestions(null);
    setReviewIssues({});
    setSourceTypes({});
    setEditingId(null);
    setOpenEditor(false);
    toast.success(`Added ${included.length} ${included.length === 1 ? "question" : "questions"}`, {
      position: "top-right",
    });
  };

  if (editingQuestion) {
    const type = questionTypeFor(editingQuestion);
    const Form = questionFormFor(type);

    return (
      <>
        <div className="shrink-0 border-b border-border px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Question {editingIndex + 1} of {questions.length}
              </p>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                {htmlToText(editingQuestion.body) || "Untitled question"}
              </p>
            </div>
            <TypePicker value={type} onSelect={convertStagedQuestion} />
          </div>
        </div>

        {Form ? (
          <Form
            key={`${editingQuestion.id}-${type}`}
            question={editingQuestion}
            onSave={saveStagedQuestion}
            onDone={() => setEditingId(null)}
            footer={{ primaryLabel: "Save changes", showSecondary: false }}
          />
        ) : (
          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
            <div className="mx-auto w-full max-w-3xl border border-warning-foreground bg-warning p-4 text-[14px] leading-[1.5]">
              Editing {type} questions is not available yet. Choose another type to continue.
            </div>
          </div>
        )}
      </>
    );
  }

  if (questions.length === 0) {
    return (
      <>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
          <div className="mx-auto w-full max-w-3xl border-t border-border py-16 text-center">
            <span className="mx-auto flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground">
              <AlertCircle className="size-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-[22px] font-semibold tracking-tight">
              No questions found.
            </h3>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
              The paste didn&apos;t include a question list. Go back and try again.
            </p>
          </div>
        </div>

        <footer className="flex shrink-0 border-t border-border bg-background px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
          <div className="mx-auto w-full max-w-3xl">
            <Button
              type="button"
              disabled
              className="h-11 w-full rounded-xl bg-primary text-[14px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Add 0 questions
            </Button>
          </div>
        </footer>
      </>
    );
  }

  return (
    <>
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-3xl">
          <div className="border-b border-border pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Import inbox
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-muted px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {questions.length} found
                </span>
                {attentionCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    <AlertCircle className="size-3" aria-hidden="true" />
                    {attentionCount === 1
                      ? "1 needs attention"
                      : `${attentionCount} need attention`}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
              Only checked questions will be added. Open a row to edit it with the full question
              form.
            </p>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {questions.map((question, index) => {
              const issues = getIssues(question);
              const sourceType = sourceTypes[question.id];
              const needsType = issues.includes("type");

              return (
                <div key={question.id} className="flex gap-2 sm:gap-3">
                  <label className="-ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      checked={isSelected(question)}
                      onChange={(event) =>
                        setSelected((prev) => ({
                          ...prev,
                          [question.id]: event.target.checked,
                        }))
                      }
                      aria-label={`Include question ${index + 1}`}
                      className="size-4 accent-primary"
                    />
                  </label>

                  <div className="min-w-0 flex-1 py-3">
                    <div className="flex items-start gap-3">
                      <span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground/80">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MathContent
                          html={question.body}
                          className="text-[15px] font-medium leading-snug text-foreground"
                        />
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
                          <span className="font-mono text-[10px] uppercase tracking-wider">
                            {questionTypeLabel(question)}
                          </span>
                          <span aria-hidden="true" className="text-muted-foreground/50">
                            ·
                          </span>
                          <span className="min-w-0 truncate">{reviewDetail(question)}</span>
                          {needsType && sourceType ? (
                            <>
                              <span aria-hidden="true" className="text-muted-foreground/50">
                                ·
                              </span>
                              <span className="min-w-0 truncate">Source: {sourceType}</span>
                            </>
                          ) : null}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <StatusChips issues={issues} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingId(question.id)}
                        className="ml-auto flex min-h-9 shrink-0 items-center rounded-lg px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {needsType ? "Choose type" : "Edit"}
                        <span aria-hidden="true" className="ml-1">
                          ›
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="flex shrink-0 border-t border-border bg-background px-4 py-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto w-full max-w-3xl">
          <Button
            type="button"
            disabled={included.length === 0}
            onClick={addQuestions}
            className="h-11 w-full rounded-xl bg-primary text-[14px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Add {included.length} {included.length === 1 ? "question" : "questions"}
          </Button>
          {attentionCount > 0 ? (
            <p className="mt-1.5 text-center text-[12px] text-muted-foreground">
              Needs-attention rows are unchecked by default.
            </p>
          ) : null}
        </div>
      </footer>
    </>
  );
}
