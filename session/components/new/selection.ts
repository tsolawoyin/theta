import type Bank from "@/bank/schema/bank";
import { findFolder, getAllQuestionsInContainer } from "@/bank/helpers/container";

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type PoolSelection = {
  bankIds: ReadonlySet<string>;
  folderIds: ReadonlySet<string>;
};

export type ExamSpec = {
  bankId: string;
  name: string;
  questionIds: string[];
};

/**
 * Build one exam spec per selected bank (in bank order).
 * - bank selected: include the whole bank
 * - otherwise: include the union of selected folder subtrees within that bank
 */
export function buildExamSpecsFromSelection(
  banks: readonly Bank[],
  selection: PoolSelection,
): ExamSpec[] {
  const specs: ExamSpec[] = [];

  for (const bank of banks) {
    const ids = new Set<string>();

    if (selection.bankIds.has(bank.id)) {
      for (const question of getAllQuestionsInContainer(bank)) {
        ids.add(question.id);
      }
    } else if (selection.folderIds.size > 0) {
      for (const folderId of selection.folderIds) {
        const folder = findFolder(bank.nodes, folderId);
        if (!folder) continue;
        for (const question of getAllQuestionsInContainer(folder)) {
          ids.add(question.id);
        }
      }
    }

    if (ids.size === 0) continue;

    specs.push({
      bankId: bank.id,
      name: bank.title || "Untitled bank",
      questionIds: [...ids],
    });
  }

  return specs;
}

export const MAX_QUESTIONS_PER_EXAM = 100;

/** Cap each exam to the requested per-exam count. Optionally shuffle first. */
export function capExamSpecs(
  specs: readonly ExamSpec[],
  countsByBankId: Readonly<Record<string, number | undefined>>,
  options?: { shuffle?: boolean },
): ExamSpec[] {
  return specs.flatMap((spec) => {
    const requested = countsByBankId[spec.bankId];
    const max = Math.min(spec.questionIds.length, MAX_QUESTIONS_PER_EXAM);
    const take =
      requested === undefined ? 0 : Math.min(Math.max(0, requested), max);
    const source = options?.shuffle ? shuffle(spec.questionIds) : spec.questionIds;
    const questionIds = source.slice(0, take);
    if (questionIds.length === 0) return [];
    return [{ ...spec, questionIds }];
  });
}
