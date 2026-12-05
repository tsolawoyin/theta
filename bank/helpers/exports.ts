import type Bank from "../schema/bank";
import type Folder from "../schema/folder";
import {
  Question,
  Choice,
  TrueFalse,
  ShortAnswer,
  Numeric,
} from "../schema/question";
import { isFolder, isQuestion } from "./container";

/** Questions in tree order — options always keep their canonical order. */
export function questionsIn(container: Bank | Folder): Question[] {
  const out: Question[] = [];
  for (const child of container.nodes.values()) {
    if (isQuestion(child)) out.push(child);
    else if (isFolder(child)) out.push(...questionsIn(child));
  }
  return out;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

/** Rich-text (ProseMirror HTML) → plain text, keeping line breaks. */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/gi, (match) => ENTITIES[match.toLowerCase()] ?? match)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Normalize a short-answer string for comparison. Acceptable answers are
 * stored as rich-text HTML while students type plain text, so both sides go
 * through the same HTML-to-text + whitespace/case normalization.
 */
export function normalizeAnswer(value: string | null | undefined): string {
  return htmlToText(value).trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

/**
 * "any" choice questions are select-all questions. The app supplies the
 * instruction from selectionMode so stems (and AI output) don't have to repeat
 * it. Older or manually written stems that already say it are left alone.
 */
export const SELECT_ALL_INSTRUCTION = "Select all that apply.";

export function choiceInstruction(question: Question): string {
  if (!(question instanceof Choice) || question.selectionMode !== "any") return "";
  if (/select\s+all\s+that\s+apply/i.test(htmlToText(question.body))) return "";
  return SELECT_ALL_INSTRUCTION;
}

const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];

export function answerLabel(question: Question): string {
  if (question instanceof Choice) {
    const labels = question.correctIndices
      .map((index) => letters[index])
      .filter(Boolean);
    return labels.length ? labels.join(", ") : "None";
  }
  if (question instanceof TrueFalse) {
    return question.isTrue ? "True" : "False";
  }
  if (question instanceof ShortAnswer) {
    return question.acceptableAnswers.join(", ");
  }
  if (question instanceof Numeric) {
    return String(question.correctValue);
  }
  return "—";
}

function questionOptions(question: Question): string[] {
  if (question instanceof Choice) {
    return question.options;
  }
  if (question instanceof TrueFalse) {
    return ["True", "False"];
  }
  return [];
}

function optionLines(question: Question): string[] {
  return questionOptions(question).map(
    (option, index) => `${letters[index]}. ${htmlToText(option)}`,
  );
}

/* ------------------------------- Markdown ------------------------------- */

export function toMarkdown(
  bank: Bank,
  questions: Question[],
  options: { includeAnswers?: boolean } = {},
): string {
  const includeAnswers = options.includeAnswers ?? true;
  const lines: string[] = [];

  lines.push(`# ${bank.title}`, "");
  const description = htmlToText(bank.description);
  if (description) lines.push(description, "");
  const tags = bank.tags.map((tag) => tag.name).join(", ");
  lines.push(
    `_${questions.length} questions · v${bank.revision}${tags ? ` · ${tags}` : ""}_`,
    "",
  );

  questions.forEach((question, index) => {
    lines.push(`## ${index + 1}`, "");
    lines.push(htmlToText(question.body));
    const instruction = choiceInstruction(question);
    if (instruction) lines.push(instruction);
    lines.push("");
    optionLines(question).forEach((line) => lines.push(line));
    if (questionOptions(question).length) lines.push("");
    if (includeAnswers) {
      lines.push(`**Answer:** ${answerLabel(question)}`, "");
      const explanation = htmlToText(question.explanation);
      if (explanation) lines.push(`> ${explanation.replace(/\n/g, "\n> ")}`, "");
    }
  });

  return lines.join("\n").trimEnd() + "\n";
}

/* -------------------------------- Anki ---------------------------------- */

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function htmlToAnki(html: string | null | undefined): string {
  return htmlToText(html).replace(/\n/g, "<br>");
}

/** CSV Anki imports directly: Front, Back, Tags. */
export function toAnkiCsv(questions: Question[], tag: string): string {
  const rows = [["Front", "Back", "Tags"].map(csvCell).join(",")];

  questions.forEach((question) => {
    const instruction = choiceInstruction(question);
    const front =
      htmlToAnki(question.body) + (instruction ? `<br><i>${instruction}</i>` : "");
    const options = questionOptions(question)
      .map((option, index) => `${letters[index]}. ${htmlToAnki(option)}`)
      .join("<br>");
    const explanation = htmlToAnki(question.explanation);
    const back = [
      options,
      `<br><b>Answer:</b> ${answerLabel(question)}`,
      explanation ? `<br><br>${explanation}` : "",
    ]
      .filter(Boolean)
      .join("");

    rows.push([front, back, tag].map(csvCell).join(","));
  });

  return rows.join("\n") + "\n";
}

/* -------------------------------- JSON ---------------------------------- */

function questionType(question: Question): string {
  if (question instanceof Choice) return "choice";
  if (question instanceof TrueFalse) return "true-false";
  if (question instanceof ShortAnswer) return "short-answer";
  if (question instanceof Numeric) return "numeric";
  return "unknown";
}

export function toJson(bank: Bank, questions: Question[]): string {
  return (
    JSON.stringify(
      {
        title: bank.title,
        description: htmlToText(bank.description),
        tags: bank.tags.map((tag) => tag.name),
        revision: bank.revision,
        exportedAt: new Date().toISOString(),
        questions: questions.map((question) => ({
          id: question.id,
          type: questionType(question),
          body: question.body,
          ...(question instanceof Choice
            ? { options: question.options, correctIndices: question.correctIndices, selectionMode: question.selectionMode }
            : {}),
          ...(question instanceof TrueFalse
            ? { isTrue: question.isTrue }
            : {}),
          ...(question instanceof ShortAnswer
            ? { acceptableAnswers: question.acceptableAnswers }
            : {}),
          ...(question instanceof Numeric
            ? { correctValue: question.correctValue, tolerance: question.tolerance }
            : {}),
          explanation: question.explanation,
          updatedAt: question.updatedAt,
        })),
      },
      null,
      2,
    ) + "\n"
  );
}

/* ------------------------------ download -------------------------------- */

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "bank"
  );
}

export function downloadText(
  filename: string,
  mime: string,
  content: string,
) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}