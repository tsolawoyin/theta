"use client";

import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
  type Question as QuestionModel,
} from "@/bank/schema/question";
import MathContent from "@/editor/render-math";
import { cn } from "@/lib/utils";
import type { QuestionResponse } from "@/session/schema/attempt";
import ChoiceQuestion from "./question-types/choice-question";
import NumericQuestion from "./question-types/numeric-question";
import ShortAnswerQuestion from "./question-types/short-answer-question";
import TrueFalseQuestion from "./question-types/true-false-question";

export default function Question({
  question,
  value,
  onChange,
  className,
}: {
  question: QuestionModel;
  value: QuestionResponse | null;
  onChange: (response: QuestionResponse) => void;
  className?: string;
}) {
  const answer = (() => {
    if (question instanceof Choice) {
      const choiceValue =
        value?.kind === "choice-one" || value?.kind === "choice-any"
          ? value
          : null;
      return (
        <ChoiceQuestion
          key={question.id}
          question={question}
          value={choiceValue}
          onChange={onChange}
        />
      );
    }
    if (question instanceof TrueFalse) {
      return (
        <TrueFalseQuestion
          key={question.id}
          question={question}
          value={value?.kind === "true-false" ? value : null}
          onChange={onChange}
        />
      );
    }
    if (question instanceof ShortAnswer) {
      return (
        <ShortAnswerQuestion
          key={question.id}
          question={question}
          value={value?.kind === "short-answer" ? value : null}
          onChange={onChange}
        />
      );
    }
    if (question instanceof Numeric) {
      return (
        <NumericQuestion
          key={question.id}
          question={question}
          value={value?.kind === "numeric" ? value : null}
          onChange={onChange}
        />
      );
    }
    return null;
  })();

  return (
    <section className={cn("flex flex-col gap-5", className)}>
      <MathContent
        html={question.body}
        className="text-[20px] font-semibold leading-snug text-foreground sm:text-[24px]"
      />
      {answer}
    </section>
  );
}
