import type { ComponentType } from "react";

import ChoiceForm from "@/bank/components/bank-interface/questions/forms/choice-form";
import NumericForm from "@/bank/components/bank-interface/questions/forms/numeric-form";
import ShortAnswerForm from "@/bank/components/bank-interface/questions/forms/short-answer-form";
import TrueFalseForm from "@/bank/components/bank-interface/questions/forms/true-false-form";
import type { Question } from "@/bank/schema/question";
import type { QuestionType } from "@/bank/question-types";

export interface QuestionFormFooterProps {
  primaryLabel?: string;
  secondaryLabel?: string;
  showSecondary?: boolean;
}

export interface QuestionFormProps {
  /** Called after a successful save; the editor owns closing/reset. */
  onDone: (close: boolean) => void;
  /** When present, the form edits this question instead of the bank target. */
  question?: Question | null;
  /** When present, saves go here instead of into the bank. */
  onSave?: (next: Question) => void;
  footer?: QuestionFormFooterProps;
}

const questionForms: Partial<Record<QuestionType, ComponentType<QuestionFormProps>>> = {
  choice: ChoiceForm,
  true_false: TrueFalseForm,
  short_answer: ShortAnswerForm,
  numeric: NumericForm,
};

export function questionFormFor(type: QuestionType): ComponentType<QuestionFormProps> | null {
  return questionForms[type] ?? null;
}
