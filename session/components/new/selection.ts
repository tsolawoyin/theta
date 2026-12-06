import type { PracticeBank, PracticeFolder } from "@/session/schema/practice";

export type PoolSelection = {
  bankIds: ReadonlySet<string>;
  folderIds: ReadonlySet<string>;
};

/** One exam preview: what a selected bank can offer and which folders it uses. */
export type PracticeSpec = {
  bankId: string;
  name: string;
  availableCount: number;
  /** Empty means the whole bank. Only the topmost selected folders are kept. */
  folderIds: string[];
};

export const MAX_QUESTIONS_PER_EXAM = 100;

/**
 * Build one spec per selected bank (in allowlist order).
 * - bank selected: the whole bank, including questions directly at the root
 * - otherwise: the union of selected folder subtrees, with nested selections
 *   folded into their selected ancestor so counts are never double-counted
 */
export function buildPracticeSpecs(
  banks: readonly PracticeBank[],
  selection: PoolSelection,
): PracticeSpec[] {
  const specs: PracticeSpec[] = [];

  for (const bank of banks) {
    const name = bank.title || "Untitled bank";

    if (selection.bankIds.has(bank.id)) {
      if (bank.questionCount <= 0) continue;
      specs.push({
        bankId: bank.id,
        name,
        availableCount: bank.questionCount,
        folderIds: [],
      });
      continue;
    }

    const folderIds: string[] = [];
    let availableCount = 0;

    const walk = (folders: readonly PracticeFolder[]) => {
      for (const folder of folders) {
        if (selection.folderIds.has(folder.id)) {
          folderIds.push(folder.id);
          availableCount += folder.questionCount;
          continue;
        }
        walk(folder.children);
      }
    };

    walk(bank.folders);

    if (availableCount <= 0) continue;

    specs.push({
      bankId: bank.id,
      name,
      availableCount,
      folderIds,
    });
  }

  return specs;
}

/** Cap a requested count to what the bank can serve and the per-exam limit. */
export function capQuestionCount(requested: number, available: number): number {
  return Math.min(Math.max(0, requested), available, MAX_QUESTIONS_PER_EXAM);
}
