import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
  type Question,
} from "@/bank/schema/question";
import type { Database } from "@/lib/supabase/database.types";

export type QuestionType = Database["qbase"]["Enums"]["question_type"];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  choice: "Choice",
  numeric: "Numeric",
  short_answer: "SAQ",
  true_false: "T/F",
};

export const IMPLEMENTED_QUESTION_TYPES: QuestionType[] = [
  "choice",
  "true_false",
  "short_answer",
  "numeric",
];

export function questionTypeFor(question: Question): QuestionType {
  if (question instanceof Choice) return "choice";
  if (question instanceof TrueFalse) return "true_false";
  if (question instanceof ShortAnswer) return "short_answer";
  if (question instanceof Numeric) return "numeric";
  throw new Error(`Unsupported question type: ${question.constructor.name}`);
}

export function questionTypeLabel(questionOrType: Question | QuestionType): string {
  const type =
    typeof questionOrType === "string" ? questionOrType : questionTypeFor(questionOrType);
  return QUESTION_TYPE_LABELS[type];
}

export function isQuestionTypeImplemented(type: QuestionType): boolean {
  return IMPLEMENTED_QUESTION_TYPES.includes(type);
}
