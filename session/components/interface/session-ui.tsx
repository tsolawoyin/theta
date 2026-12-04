"use client";

import { Flag } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
} from "@/bank/schema/question";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ChoiceAttempt,
  NumericAttempt,
  ShortAnswerAttempt,
  TrueFalseAttempt,
} from "@/session/schema/attempt";
import { useSession } from "@/session/provider/session-provider";
import { useAuth } from "@/user/provider/user-provider";
import ExamTabs from "./exam-tabs";
import Navigation from "./navigation";
import Question from "./question";
import QuestionPalette from "./question-palette";
import SessionHeader from "./session-header";

export default function SessionUI() {
  const {
    session,
    setSession,
    questions,
    loading,
    getAttempt,
    upsertAttempt,
  } = useSession();
  const { user } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (!session) return;

    const exam = session.exams.get(session.currentExamId);
    if (!exam) return;

    const question = questions.find((q) => q.id === exam.currentQuestionId);
    if (!question) return;

    if (getAttempt(session.currentExamId, question.id)) return;

    const base = {
      userId: user?.id ?? "",
      sessionId: session.id,
      examId: session.currentExamId,
      questionId: question.id,
      questionVersion: 1,
      presentedAt: Date.now(),
      submittedAt: null,
      firstAnsweredAt: null,
      lastInteractedAt: null,
      flagged: false,
    } as const;

    if (question instanceof Choice) {
      upsertAttempt(
        new ChoiceAttempt({
          ...base,
          questionType: "choice",
          selectedOptionIds: [],
          optionOrderShown: question.options.map((_, index) => index),
        }),
      );
      return;
    }

    if (question instanceof TrueFalse) {
      upsertAttempt(
        new TrueFalseAttempt({
          ...base,
          questionType: "true_false",
          value: null,
        }),
      );
      return;
    }

    if (question instanceof ShortAnswer) {
      upsertAttempt(
        new ShortAnswerAttempt({
          ...base,
          questionType: "short_answer",
          text: "",
        }),
      );
      return;
    }

    if (question instanceof Numeric) {
      upsertAttempt(
        new NumericAttempt({
          ...base,
          questionType: "numeric",
          value: null,
        }),
      );
    }
  }, [getAttempt, questions, session, upsertAttempt, user?.id]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5 text-sm text-muted-foreground">
        Loading session...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5 text-sm text-muted-foreground">
        Session not found.
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5 text-sm text-muted-foreground">
        No questions available.
      </div>
    );
  }

  const exam = session.exams.get(session.currentExamId);
  if (!exam) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5 text-sm text-muted-foreground">
        No active exam.
      </div>
    );
  }

  const exams = [...session.exams.values()];
  const currentQuestion =
    questions.find((question) => question.id === exam.currentQuestionId) ??
    questions[0];
  const position = exam.questionIds.indexOf(currentQuestion.id);
  const questionNumber = position >= 0 ? position + 1 : 1;
  // Get attempt for the current question. Interesting.
  const attempt = getAttempt(session.currentExamId, currentQuestion.id);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-background px-5 pt-3 pb-3">
      <SessionHeader session={session} />

      <ExamTabs
        exams={exams}
        activeId={session.currentExamId}
        onSelect={(examId) => setSession(session.goToExam(examId))}
        className="mt-3"
      />

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-muted-foreground">
          {exam.name} · Question {questionNumber} of {exam.questionIds.length}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Flag this question"
          aria-pressed={!!attempt?.flagged}
          className={cn(
            "-mr-2.5 size-11 rounded-full",
            attempt?.flagged
              ? "text-primary hover:text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => {
            if (!attempt) return;

            const nextFlagged = !attempt.flagged;
            const common = {
              id: attempt.id,
              userId: attempt.userId,
              sessionId: attempt.sessionId,
              examId: attempt.examId,
              questionId: attempt.questionId,
              questionVersion: attempt.questionVersion,
              presentedAt: attempt.presentedAt,
              submittedAt: attempt.submittedAt,
              firstAnsweredAt: attempt.firstAnsweredAt,
              lastInteractedAt: attempt.lastInteractedAt,
              flagged: nextFlagged,
            };

            if (attempt instanceof ChoiceAttempt) {
              upsertAttempt(
                new ChoiceAttempt({
                  ...common,
                  questionType: "choice",
                  selectedOptionIds: attempt.selectedOptionIds,
                  optionOrderShown: attempt.optionOrderShown,
                }),
              );
              return;
            }

            if (attempt instanceof TrueFalseAttempt) {
              upsertAttempt(
                new TrueFalseAttempt({
                  ...common,
                  questionType: "true_false",
                  value: attempt.value,
                }),
              );
              return;
            }

            if (attempt instanceof ShortAnswerAttempt) {
              upsertAttempt(
                new ShortAnswerAttempt({
                  ...common,
                  questionType: "short_answer",
                  text: attempt.text,
                }),
              );
              return;
            }

            if (attempt instanceof NumericAttempt) {
              upsertAttempt(
                new NumericAttempt({
                  ...common,
                  questionType: "numeric",
                  value: attempt.value,
                }),
              );
            }
          }}
        >
          <Flag
            className={cn("size-5.5", attempt?.flagged && "fill-current")}
          />
        </Button>
      </div>

      <div className="mt-1.5 flex-1">
        <Question
          question={currentQuestion}
          attempt={attempt}
          sessionId={session.id}
          examId={session.currentExamId}
          userId={user?.id ?? ""}
          onChange={upsertAttempt}
        />
      </div>

      <Navigation
        session={session}
        position={questionNumber}
        total={exam.questionIds.length}
        onNavigate={setSession}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <QuestionPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        session={session}
        onNavigate={setSession}
        getAttempt={getAttempt}
      />
    </main>
  );
}
