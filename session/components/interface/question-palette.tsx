"use client";

import { Flag } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import type { QuestionId } from "@/bank/schema/constant";
import type { SessionAttempt } from "@/session/schema/attempt";
import type { ExamId } from "@/session/schema/exam";
import type Session from "@/session/schema/session";

function shortLabel(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "EXM";
  return trimmed.slice(0, 3).toUpperCase();
}

export default function QuestionPalette({
  open,
  onOpenChange,
  session,
  onNavigate,
  getAttempt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: Session;
  onNavigate: (session: Session) => void;
  getAttempt: (examId: ExamId, questionId: QuestionId) => SessionAttempt | undefined;
}) {
  const exams = [...session.exams.values()];
  const activeExam = session.exams.get(session.currentExamId);
  if (!activeExam) return null;

  const currentIndex = activeExam.questionIds.indexOf(
    activeExam.currentQuestionId,
  );
  const currentNumber = currentIndex >= 0 ? currentIndex + 1 : 1;

  const jumpTo = (index: number) => {
    onNavigate(session.jumpTo(index));
    onOpenChange(false);
  };

  const goToExam = (examId: ExamId) => {
    if (examId === session.currentExamId) return;
    onNavigate(session.goToExam(examId));
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent className="max-h-[calc(100dvh-6rem)] rounded-t-[28px] border-border bg-background">
        <DrawerTitle className="sr-only">Question palette</DrawerTitle>
        <DrawerDescription className="sr-only">
          Jump to a question in the current exam.
        </DrawerDescription>

        <div className="flex min-h-0 flex-1 flex-col px-5 pt-3 pb-5">
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
              {activeExam.name}
            </h2>
            <p className="text-[13px] text-muted-foreground">
              {activeExam.questionIds.length} questions
            </p>
          </div>

          {exams.length > 1 && (
            <div
              role="tablist"
              aria-label="Exams"
              className="mt-3 grid grid-cols-4 gap-1.5"
            >
              {exams.map((exam) => {
                const active = exam.id === session.currentExamId;
                return (
                  <button
                    key={exam.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => goToExam(exam.id)}
                    className={cn(
                      "min-h-11 rounded-xl border text-[13px] font-bold tracking-[0.04em] transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/60",
                    )}
                  >
                    {shortLabel(exam.name)}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-3.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-3.5 rounded-[5px] border border-border bg-card" />
              Not answered
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3.5 rounded-[5px] bg-primary ring-2 ring-background ring-offset-2 ring-offset-primary/40" />
              Current
            </span>
            <span className="flex items-center gap-1.5">
              <Flag className="size-3.5 text-destructive" aria-hidden="true" />
              Flagged
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-6 gap-2 overflow-y-auto pb-1">
            {activeExam.questionIds.map((questionId, index) => {
              const isCurrent = index === currentIndex;
              const isFlagged = !!getAttempt(activeExam.id, questionId)?.flagged;
              const number = index + 1;

              return (
                <button
                  key={questionId}
                  type="button"
                  aria-label={`Question ${number}${isCurrent ? ", current" : ""}${isFlagged ? ", flagged" : ""}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => jumpTo(index)}
                  className={cn(
                    "relative min-h-12 rounded-[14px] text-base font-bold transition-colors",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground hover:bg-muted/60",
                  )}
                >
                  {number}
                  {isFlagged && (
                    <Flag
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1 right-1 size-3",
                        isCurrent
                          ? "text-primary-foreground/90 fill-current"
                          : "text-destructive fill-current",
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-4 h-14 shrink-0 rounded-[18px] text-base font-bold"
          >
            Back to question {currentNumber}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
