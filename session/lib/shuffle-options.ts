/**
 * Deterministic Fisher-Yates shuffle.
 * Given a seed string, produces a stable permutation of [0..n-1].
 */
import { Choice } from "@/bank/schema/question";

function seededRandom(seed: string) {
  // Simple deterministic PRNG using seed -> initial state.
  // We hash the seed into an integer seed for Math.random-like usage.
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) - h + seed.charCodeAt(i)) | 0; // eslint-disable-line no-bitwise
  }
  return function () {
    // xorshift32
    h ^= h << 13;
    h ^= h >> 17;
    h ^= h << 5;
    // Convert to float in [0,1)
    return (h >>> 0) / 0x100000000;
  };
}

/**
 * Shuffle a Choice question's options deterministically.
 *
 * @param question The original Choice question (canonical options/correctIndices).
 * @param seed A stable seed, e.g. `${sessionId}:${examId}:${questionId}`.
 * @returns An object with a new Choice whose options are reordered and
 *   correctIndices remapped to the new positions, plus a mapping array where
 *   mapping[displayedIdx] = originalOptionIndex.
 */
export function shuffleChoiceQuestion(
  question: Choice,
  seed: string,
) {
  const n = question.options.length;
  if (n <= 1) {
    return {
      presented: question,
      mapping: [...Array(n).keys()],
    };
  }

  // Create permutation of original indices
  const perm = [...Array(n).keys()];
  const rng = seededRandom(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }

  // Build mapping: displayed position i -> original index perm[i]
  const mapping: number[] = perm.map((idx) => idx);

  // Remap correctIndices to new positions.
  // inverse[original] = displayed position
  const inverse: number[] = new Array(n).fill(-1);
  for (let displayed = 0; displayed < n; displayed++) {
    const original = perm[displayed];
    inverse[original] = displayed;
  }

  // Remap correctIndices using inverse
  const newCorrectIndices = question.correctIndices.map(
    (ci: number) => inverse[ci],
  );

  // Build new Choice with reordered options and remapped correctIndices
  const presented = new Choice({
    id: question.id,
    bankId: question.bankId,
    body: question.body,
    explanation: question.explanation ?? undefined,
    parentId: question.parentId ?? undefined,
    rank: question.rank,
    createdAt: question.createdAt,
    updatedAt: question.updatedAt,
    options: perm.map((idx) => question.options[idx]),
    correctIndices: newCorrectIndices,
    selectionMode: question.selectionMode,
  });

  return { presented, mapping };
}
