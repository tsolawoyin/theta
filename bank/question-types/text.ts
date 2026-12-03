import { choiceInstruction, htmlToText } from "@/bank/helpers/exports";
import { questionTypeLabel } from "@/bank/question-types";
import {
  Choice,
  Numeric,
  Question,
  ShortAnswer,
  TrueFalse,
} from "@/bank/schema/question";

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function optionLines(options: string[]): string {
  return options.map((option, index) => `${LETTERS[index]}. ${htmlToText(option)}`).join("\n");
}

function answerLetters(question: Choice): string {
  const labels = question.correctIndices.map((i) => LETTERS[i]).filter(Boolean);
  return labels.length ? labels.join(", ") : "None";
}

function numericLabel(question: Numeric): string {
  return question.tolerance > 0
    ? `${question.correctValue} ± ${question.tolerance}`
    : String(question.correctValue);
}

export function questionSearchText(question: Question): string {
  const common = [htmlToText(question.body), htmlToText(question.explanation)];
  if (question instanceof Choice) {
    return [...common, ...question.options.map(htmlToText)].join("\n");
  }
  if (question instanceof TrueFalse) {
    return [...common, question.isTrue ? "True" : "False", "true or false"].join("\n");
  }
  if (question instanceof ShortAnswer) {
    return [...common, ...question.acceptableAnswers.map(htmlToText)].join("\n");
  }
  if (question instanceof Numeric) {
    return [...common, numericLabel(question)].join("\n");
  }
  return common.join("\n");
}

export function questionCardMeta(
  question: Question,
  { revealAnswer = false }: { revealAnswer?: boolean } = {},
): string {
  if (question instanceof Choice) {
    return `${question.options.length} options · ${question.isSingleAnswer ? "single choice" : "multiple response"}`;
  }
  if (question instanceof TrueFalse) return "";
  if (question instanceof ShortAnswer) {
    const count = question.acceptableAnswers.length;
    return `${count} accepted ${count === 1 ? "answer" : "answers"}`;
  }
  if (question instanceof Numeric) {
    return revealAnswer ? `Answer: ${numericLabel(question)}` : "";
  }
  return questionTypeLabel(question);
}

export function questionCopyText(question: Question): string {
  const body = htmlToText(question.body);
  if (question instanceof Choice) {
    const lines = optionLines(question.options);
    const instruction = choiceInstruction(question);
    const stem = instruction ? `${body}\n${instruction}` : body;
    return `Stem:\n${stem}\nOptions:\n${lines}\nAnswer: ${answerLetters(question)}\n`;
  }
  if (question instanceof TrueFalse) {
    return `Statement:\n${body}\nAnswer: ${question.isTrue ? "True" : "False"}\n`;
  }
  if (question instanceof ShortAnswer) {
    const answers = question.acceptableAnswers.map(htmlToText).join(" / ");
    return `Question:\n${body}\nAnswer: ${answers}\n`;
  }
  if (question instanceof Numeric) {
    return `Question:\n${body}\nAnswer: ${numericLabel(question)}\n`;
  }
  return `Stem:\n${body}\n`;
}
