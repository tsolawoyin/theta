import type { SupabaseClient } from "@supabase/supabase-js";

import type { QuestionId } from "@/bank/schema/constant";
import {
  Choice,
  Numeric,
  ShortAnswer,
  TrueFalse,
  type Question,
} from "@/bank/schema/question";
import type { Database } from "@/lib/supabase/database.types";
import type {
  BankNodeRow,
  ChoiceQuestionRow,
  NumericQuestionRow,
  QuestionRow,
  ShortAnswerQuestionRow,
  TrueFalseQuestionRow,
} from "@/lib/supabase/types";

type Supabase = SupabaseClient<Database>;

/** Every Supabase row needed to rebuild fully typed Question instances. */
export interface QuestionRows {
  bankNodes: BankNodeRow[];
  questions: QuestionRow[];
  choiceQuestions: ChoiceQuestionRow[];
  trueFalseQuestions: TrueFalseQuestionRow[];
  shortAnswerQuestions: ShortAnswerQuestionRow[];
  numericQuestions: NumericQuestionRow[];
}

/**
 * Pure builder: rows + ids -> complete Question objects, in the order of `ids`.
 * Ids with missing or malformed rows are skipped rather than half-built.
 */
export function hydrateQuestions(
  ids: readonly QuestionId[],
  rows: QuestionRows,
): Question[] {
  const nodeById = new Map(rows.bankNodes.map((row) => [row.id, row]));
  const questionById = new Map(rows.questions.map((row) => [row.node_id, row]));
  const choiceById = new Map(
    rows.choiceQuestions.map((row) => [row.question_id, row]),
  );
  const trueFalseById = new Map(
    rows.trueFalseQuestions.map((row) => [row.question_id, row]),
  );
  const shortAnswerById = new Map(
    rows.shortAnswerQuestions.map((row) => [row.question_id, row]),
  );
  const numericById = new Map(
    rows.numericQuestions.map((row) => [row.question_id, row]),
  );

  const build = (id: QuestionId): Question | null => {
    const node = nodeById.get(id);
    const question = questionById.get(id);
    if (!node || node.kind !== "question" || !question) return null;

    const common = {
      id: node.id,
      bankId: node.bank_id,
      parentId: node.parent_id ?? undefined,
      rank: node.rank,
      createdAt: new Date(node.created_at),
      updatedAt: new Date(node.updated_at),
      body: question.body,
      explanation: question.explanation ?? undefined,
    };

    switch (question.type) {
      case "choice": {
        const row = choiceById.get(id);
        if (!row) return null;
        return new Choice({
          ...common,
          options: row.options,
          correctIndices: row.correct_indices,
          selectionMode: row.selection_mode,
        });
      }
      case "true_false": {
        const row = trueFalseById.get(id);
        if (!row) return null;
        return new TrueFalse({ ...common, isTrue: row.is_true });
      }
      case "short_answer": {
        const row = shortAnswerById.get(id);
        if (!row) return null;
        return new ShortAnswer({
          ...common,
          acceptableAnswers: row.acceptable_answers,
        });
      }
      case "numeric": {
        const row = numericById.get(id);
        if (!row) return null;
        return new Numeric({
          ...common,
          correctValue: row.correct_value,
          tolerance: row.tolerance,
        });
      }
    }
  };

  return ids
    .map(build)
    .filter((question): question is Question => question !== null);
}

/**
 * Load questions by id from Supabase only (no Dexie/draft cache), then build
 * them with `hydrateQuestions`. Duplicate ids are queried once but preserved
 * in the returned order.
 */
export async function fetchQuestionsByIds(
  supabase: Supabase,
  ids: readonly QuestionId[],
): Promise<Question[]> {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return [];

  const [nodesRes, questionsRes, choiceRes, trueFalseRes, shortAnswerRes, numericRes] =
    await Promise.all([
      supabase.schema("qbase").from("bank_nodes").select("*").in("id", uniqueIds),
      supabase.schema("qbase").from("questions").select("*").in("node_id", uniqueIds),
      supabase
        .schema("qbase")
        .from("choice_questions")
        .select("*")
        .in("question_id", uniqueIds),
      supabase
        .schema("qbase")
        .from("true_false_questions")
        .select("*")
        .in("question_id", uniqueIds),
      supabase
        .schema("qbase")
        .from("short_answer_questions")
        .select("*")
        .in("question_id", uniqueIds),
      supabase
        .schema("qbase")
        .from("numeric_questions")
        .select("*")
        .in("question_id", uniqueIds),
    ]);

  for (const res of [
    nodesRes,
    questionsRes,
    choiceRes,
    trueFalseRes,
    shortAnswerRes,
    numericRes,
  ]) {
    if (res.error) throw res.error;
  }

  return hydrateQuestions(ids, {
    bankNodes: nodesRes.data ?? [],
    questions: questionsRes.data ?? [],
    choiceQuestions: choiceRes.data ?? [],
    trueFalseQuestions: trueFalseRes.data ?? [],
    shortAnswerQuestions: shortAnswerRes.data ?? [],
    numericQuestions: numericRes.data ?? [],
  });
}
