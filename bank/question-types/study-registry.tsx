import type { ComponentType } from "react";

import ChoiceStudy from "@/bank/components/bank-interface/questions/study/choice-study";
import NumericStudy from "@/bank/components/bank-interface/questions/study/numeric-study";
import ShortAnswerStudy from "@/bank/components/bank-interface/questions/study/short-answer-study";
import TrueFalseStudy from "@/bank/components/bank-interface/questions/study/true-false-study";
import type { QuestionType } from "@/bank/question-types";
import type { Question } from "@/bank/schema/question";

export interface QuestionStudyProps {
  question: Question;
  editMode: boolean;
  onPatch: (next: Question) => void;
}

const questionStudies: Partial<Record<QuestionType, ComponentType<QuestionStudyProps>>> = {
  choice: ChoiceStudy,
  true_false: TrueFalseStudy,
  short_answer: ShortAnswerStudy,
  numeric: NumericStudy,
};

export function questionStudyFor(type: QuestionType): ComponentType<QuestionStudyProps> | null {
  return questionStudies[type] ?? null;
}
