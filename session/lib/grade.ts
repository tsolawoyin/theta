import { normalizeAnswer } from "@/bank/helpers/exports";
import { Choice, Numeric, ShortAnswer, TrueFalse, type Question } from "@/bank/schema/question";
import type { SessionAttempt } from "@/session/schema/attempt";

export type GradeResult = {
  correct: boolean;
  label: string;
};

export function gradeAttempt(question: Question, attempt: SessionAttempt): GradeResult | null {
  if (question instanceof Choice && attempt.questionType === "choice") {
    const expected = [...question.correctIndices].sort((a, b) => a - b);
    const actual = [...attempt.selectedOptionIds].sort((a, b) => a - b);
    const correct =
      expected.length === actual.length &&
      expected.every((value, index) => value === actual[index]);
    return { correct, label: correct ? "Correct" : "Incorrect" };
  }

  if (question instanceof TrueFalse && attempt.questionType === "true_false") {
    if (attempt.value === null) return { correct: false, label: "Incorrect" };
    const correct = attempt.value === question.isTrue;
    return { correct, label: correct ? "Correct" : "Incorrect" };
  }

  if (question instanceof ShortAnswer && attempt.questionType === "short_answer") {
    const answer = normalizeAnswer(attempt.text);
    if (!answer) return { correct: false, label: "Incorrect" };
    const correct = question.acceptableAnswers.some(
      (candidate) => normalizeAnswer(candidate) === answer,
    );
    return { correct, label: correct ? "Correct" : "Incorrect" };
  }

  if (question instanceof Numeric && attempt.questionType === "numeric") {
    if (attempt.value === null) return { correct: false, label: "Incorrect" };
    const tolerance = question.tolerance ?? 0;
    const correct = Math.abs(attempt.value - question.correctValue) <= tolerance;
    return { correct, label: correct ? "Correct" : "Incorrect" };
  }

  return null;
}
