"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useSupabase } from "@/app/provider/app-provider";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { usePracticeBanks } from "@/session/hooks/use-practice-banks";
import {
  createPracticeBankRepository,
  type CreatePracticeExam,
} from "@/session/repository/practice-bank-repository";
import { useAuth } from "@/user/provider/user-provider";
import BankList from "./bank-list";
import PracticeSkeleton from "./practice-skeleton";
import {
  buildPracticeSpecs,
  capQuestionCount,
  MAX_QUESTIONS_PER_EXAM,
} from "./selection";

const DEFAULT_DURATION_MINUTES = 10;
const DEFAULT_QUESTION_COUNT = 10;

function toPositiveInt(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function maxQuestionsForExam(available: number): number {
  return Math.min(available, MAX_QUESTIONS_PER_EXAM);
}

export default function NewSession() {
  const supabase = useSupabase();
  const router = useRouter();
  const { user } = useAuth();
  const { banks, loading, error, refetch } = usePracticeBanks();

  const repository = useMemo(
    () => createPracticeBankRepository(supabase),
    [supabase],
  );

  const [expandedBankIds, setExpandedBankIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedBankIds, setSelectedBankIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [timed, setTimed] = useState(false);
  const [immediateFeedback, setImmediateFeedback] = useState(false);
  const [durationInput, setDurationInput] = useState(
    String(DEFAULT_DURATION_MINUTES),
  );
  const [questionCountByBankId, setQuestionCountByBankId] = useState<
    Record<string, string>
  >({});
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleBank = (bankId: string) => {
    setExpandedBankIds((current) => {
      const next = new Set(current);
      if (next.has(bankId)) next.delete(bankId);
      else next.add(bankId);
      return next;
    });
  };

  const toggleBankSelection = (bankId: string) => {
    setSelectedBankIds((current) => {
      const next = new Set(current);
      if (next.has(bankId)) next.delete(bankId);
      else next.add(bankId);
      return next;
    });
  };

  const toggleFolderSelection = (folderId: string) => {
    setSelectedFolderIds((current) => {
      const next = new Set(current);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  const examSpecs = useMemo(
    () =>
      buildPracticeSpecs(banks, {
        bankIds: selectedBankIds,
        folderIds: selectedFolderIds,
      }),
    [banks, selectedBankIds, selectedFolderIds],
  );

  const countEntries = useMemo(
    () =>
      examSpecs.map((spec) => {
        const raw =
          questionCountByBankId[spec.bankId] ??
          String(
            Math.min(
              DEFAULT_QUESTION_COUNT,
              maxQuestionsForExam(spec.availableCount),
            ),
          );
        return {
          spec,
          raw,
          requested: toPositiveInt(raw),
          numeric: Number(raw),
        };
      }),
    [examSpecs, questionCountByBankId],
  );

  const setCountInput = (bankId: string, value: string) => {
    setQuestionCountByBankId((current) => ({ ...current, [bankId]: value }));
  };

  const totalQuestionCount = examSpecs.reduce(
    (sum, spec) => sum + spec.availableCount,
    0,
  );
  const totalSelectedQuestionCount = countEntries.reduce(
    (sum, entry) =>
      sum + capQuestionCount(entry.requested ?? 0, entry.spec.availableCount),
    0,
  );
  const duration = toPositiveInt(durationInput);

  const examCountInvalid = countEntries.some(
    (entry) => entry.requested === null,
  );
  const examCountOverMax = countEntries.some(
    (entry) =>
      Number.isFinite(entry.numeric) && entry.numeric > MAX_QUESTIONS_PER_EXAM,
  );
  const examCountOverAvailable = countEntries.some(
    (entry) =>
      Number.isFinite(entry.numeric) &&
      entry.numeric > entry.spec.availableCount,
  );

  let examValidationMessage: string | null = null;
  if (!user) examValidationMessage = "Sign in to create a session.";
  else if (totalQuestionCount === 0)
    examValidationMessage = "Select topics to practice.";
  else if (examCountInvalid)
    examValidationMessage =
      "Enter a question count of at least 1 for each exam.";
  else if (examCountOverMax)
    examValidationMessage =
      "You can't request more than 100 questions per exam.";
  else if (examCountOverAvailable)
    examValidationMessage =
      "You can't request more questions than are available.";
  else if (totalSelectedQuestionCount === 0)
    examValidationMessage = "Select at least 1 question.";

  const durationValidationMessage =
    timed && duration === null
      ? "Enter a duration of at least 1 minute."
      : null;

  const canCreate =
    !loading &&
    !isPending &&
    !examValidationMessage &&
    !durationValidationMessage;

  const create = () => {
    if (!canCreate || !user?.id) return;

    const exams: CreatePracticeExam[] = [];
    for (const entry of countEntries) {
      const count = capQuestionCount(
        entry.requested ?? 0,
        entry.spec.availableCount,
      );
      if (count < 1) {
        setErrorMessage("Select at least 1 question.");
        return;
      }
      exams.push({
        bank_id: entry.spec.bankId,
        folder_ids: entry.spec.folderIds,
        count,
      });
    }

    if (exams.length === 0) {
      setErrorMessage("Select at least 1 question.");
      return;
    }

    setErrorMessage(null);
    startTransition(async () => {
      try {
        const sessionId = await repository.createPracticeSession({
          mode: timed ? "exam" : "study",
          immediateFeedback,
          durationSeconds: timed
            ? (duration ?? DEFAULT_DURATION_MINUTES) * 60
            : null,
          exams,
        });
        router.push(`/session/${sessionId}`);
      } catch (cause) {
        console.error("Failed to create session", cause);
        setErrorMessage(
          cause instanceof Error
            ? cause.message
            : "Could not create the session. Please try again.",
        );
      }
    });
  };

  if (loading && banks.length === 0) {
    return <PracticeSkeleton />;
  }

  if (error && banks.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 pt-6 pb-28 sm:pt-10">
        <header className="mb-3.5">
          <h1 className="text-[32px] font-bold tracking-[-0.7px] text-foreground">
            Practice
          </h1>
        </header>

        <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Could not load practice banks
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" className="mt-4" onClick={refetch}>
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-5 pt-6 pb-28 sm:pt-10">
        <header className="mb-3.5">
          <h1 className="text-[32px] font-bold tracking-[-0.7px] text-foreground">
            Practice
          </h1>
        </header>

        <section>
          <BankList
            banks={banks}
            expandedBankIds={expandedBankIds}
            onToggleBank={toggleBank}
            selectedBankIds={selectedBankIds}
            selectedFolderIds={selectedFolderIds}
            onToggleBankSelection={toggleBankSelection}
            onToggleFolderSelection={toggleFolderSelection}
          />
        </section>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-foreground">
                {totalSelectedQuestionCount > 0
                  ? `${examSpecs.length} ${
                      examSpecs.length === 1 ? "exam" : "exams"
                    }`
                  : "Select topics to practice"}
              </p>
            </div>
            <Button
              type="button"
              className="h-14 min-w-[150px] rounded-[18px] px-6 text-base font-bold"
              disabled={totalSelectedQuestionCount === 0}
              onClick={() => setSettingsOpen(true)}
            >
              Continue
              <ArrowRight className="size-[18px]" />
            </Button>
          </div>
        </div>

        <Drawer
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          showSwipeHandle
        >
          <DrawerContent className="max-h-[calc(100dvh-4rem)] rounded-t-[28px] border-border bg-background">
            <DrawerHeader className="px-5 pt-3 pb-0 text-left">
              <DrawerTitle className="text-[22px] font-semibold tracking-tight text-foreground">
                Practice settings
              </DrawerTitle>
            </DrawerHeader>

            <div className="space-y-5 overflow-y-auto px-5 pb-2 pt-4">
              <div className="space-y-3">
                <p className="text-sm font-semibold text-foreground">Exams</p>
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  {countEntries.map(({ spec, raw }) => (
                    <div
                      key={spec.bankId}
                      className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium text-foreground">
                          {spec.name}
                        </p>
                        {/* <p className="text-xs text-muted-foreground">
                          {spec.availableCount} available
                        </p> */}
                      </div>
                      <div className="w-24 shrink-0">
                        <Label
                          htmlFor={`count-${spec.bankId}`}
                          className="sr-only"
                        >
                          Questions for {spec.name}
                        </Label>
                        <input
                          id={`count-${spec.bankId}`}
                          type="number"
                          min={1}
                          max={maxQuestionsForExam(spec.availableCount)}
                          value={raw}
                          onChange={(event) =>
                            setCountInput(spec.bankId, event.target.value)
                          }
                          onBlur={() => {
                            const value = Math.floor(Number(raw));
                            if (!Number.isFinite(value) || value < 1) {
                              setCountInput(spec.bankId, "1");
                              return;
                            }
                            setCountInput(
                              spec.bankId,
                              String(
                                Math.min(
                                  value,
                                  maxQuestionsForExam(spec.availableCount),
                                ),
                              ),
                            );
                          }}
                          className="h-11 w-full rounded-[14px] border border-border bg-background px-3 text-sm font-medium text-foreground outline-none"
                          aria-label={`Number of questions for ${spec.name}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {examValidationMessage && (
                  <p role="status" className="text-sm text-destructive">
                    {examValidationMessage}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-foreground">
                  Show answers
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    className="h-12 w-full rounded-[14px] text-sm font-semibold"
                    aria-pressed={immediateFeedback}
                    variant={immediateFeedback ? "default" : "outline"}
                    onClick={() => setImmediateFeedback(true)}
                  >
                    After each question
                  </Button>
                  <Button
                    type="button"
                    className="h-12 w-full rounded-[14px] text-sm font-semibold"
                    aria-pressed={!immediateFeedback}
                    variant={!immediateFeedback ? "default" : "outline"}
                    onClick={() => setImmediateFeedback(false)}
                  >
                    At the end
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-foreground">
                  Time limit
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    className="h-12 w-full rounded-[14px] text-sm font-semibold"
                    aria-pressed={!timed}
                    variant={!timed ? "default" : "outline"}
                    onClick={() => setTimed(false)}
                  >
                    Off (Study)
                  </Button>
                  <Button
                    type="button"
                    className="h-12 w-full rounded-[14px] text-sm font-semibold"
                    aria-pressed={timed}
                    variant={timed ? "default" : "outline"}
                    onClick={() => setTimed(true)}
                  >
                    On (Exam)
                  </Button>
                </div>

                <AnimatePresence initial={false}>
                  {timed && (
                    <motion.div
                      key="duration"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 pt-1">
                        <Label
                          htmlFor="practice-duration"
                          className="text-sm font-semibold text-foreground"
                        >
                          Duration (minutes)
                        </Label>
                        <input
                          id="practice-duration"
                          type="number"
                          min={1}
                          value={durationInput}
                          onChange={(event) =>
                            setDurationInput(event.target.value)
                          }
                          className="h-12 w-full rounded-[14px] border border-border bg-card px-3 text-sm font-medium text-foreground outline-none"
                        />
                        {durationValidationMessage && (
                          <p role="status" className="text-sm text-destructive">
                            {durationValidationMessage}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {errorMessage && (
                  <p role="status" className="text-sm text-destructive">
                    {errorMessage}
                  </p>
                )}
              </div>
            </div>

            <DrawerFooter className="px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                className="h-14 w-full rounded-[18px] text-lg font-semibold"
                onClick={create}
                disabled={!canCreate}
                aria-busy={isPending}
              >
                {isPending ? (
                  <>
                    <LoaderCircle className="size-[18px] animate-spin" />
                    Starting practice…
                  </>
                ) : (
                  <>
                    Start practice
                    <ArrowRight className="size-[18px]" />
                  </>
                )}
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </main>
    </>
  );
}
