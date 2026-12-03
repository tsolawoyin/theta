import type { Root } from "@/bank/schema/constant";
import Folder from "@/bank/schema/folder";
import type Node from "@/bank/schema/node";
import { Choice, Numeric, ShortAnswer, TrueFalse } from "@/bank/schema/question";
import type {
  BankNodeRow,
  ChoiceQuestionRow,
  FolderRow,
  NumericQuestionRow,
  QuestionRow,
  ShortAnswerQuestionRow,
  TrueFalseQuestionRow,
} from "@/lib/supabase/types";

interface NodeDtoBase {
  id: string;
  parent_id: string | null;
  rank: string;
  created_at: string;
  updated_at: string;
}

export interface FolderDto extends NodeDtoBase {
  kind: "folder";
  folder_title: string;
}

interface QuestionDtoBase extends NodeDtoBase {
  kind: "question";
  body: string;
  explanation: string | null;
}

export interface ChoiceDto extends QuestionDtoBase {
  question_type: "choice";
  options: string[];
  correct_indices: number[];
  selection_mode: "one" | "any";
}

export interface TrueFalseDto extends QuestionDtoBase {
  question_type: "true_false";
  is_true: boolean;
}

export interface ShortAnswerDto extends QuestionDtoBase {
  question_type: "short_answer";
  acceptable_answers: string[];
}

export interface NumericDto extends QuestionDtoBase {
  question_type: "numeric";
  correct_value: number;
  tolerance: number;
}

export type QuestionDto = ChoiceDto | TrueFalseDto | ShortAnswerDto | NumericDto;
export type BankNodeDto = FolderDto | QuestionDto;

export function isFolderDto(dto: BankNodeDto): dto is FolderDto {
  return dto.kind === "folder";
}
export function isQuestionDto(dto: BankNodeDto): dto is QuestionDto {
  return dto.kind === "question";
}
export function isChoiceDto(dto: BankNodeDto): dto is ChoiceDto {
  return isQuestionDto(dto) && dto.question_type === "choice";
}
export function isTrueFalseDto(dto: BankNodeDto): dto is TrueFalseDto {
  return isQuestionDto(dto) && dto.question_type === "true_false";
}
export function isShortAnswerDto(dto: BankNodeDto): dto is ShortAnswerDto {
  return isQuestionDto(dto) && dto.question_type === "short_answer";
}
export function isNumericDto(dto: BankNodeDto): dto is NumericDto {
  return isQuestionDto(dto) && dto.question_type === "numeric";
}

export function toNodeDto(node: Node): BankNodeDto {
  const base: NodeDtoBase = {
    id: node.id,
    parent_id: node.parentId,
    rank: node.rank,
    created_at: node.createdAt.toISOString(),
    updated_at: node.updatedAt.toISOString(),
  };

  if (node instanceof Folder) {
    return { ...base, kind: "folder", folder_title: node.title };
  }
  if (node instanceof Choice) {
    return {
      ...base,
      kind: "question",
      question_type: "choice",
      body: node.body,
      explanation: node.explanation,
      options: node.options,
      correct_indices: node.correctIndices,
      selection_mode: node.selectionMode,
    };
  }
  if (node instanceof TrueFalse) {
    return {
      ...base,
      kind: "question",
      question_type: "true_false",
      body: node.body,
      explanation: node.explanation,
      is_true: node.isTrue,
    };
  }
  if (node instanceof ShortAnswer) {
    return {
      ...base,
      kind: "question",
      question_type: "short_answer",
      body: node.body,
      explanation: node.explanation,
      acceptable_answers: node.acceptableAnswers,
    };
  }
  if (node instanceof Numeric) {
    return {
      ...base,
      kind: "question",
      question_type: "numeric",
      body: node.body,
      explanation: node.explanation,
      correct_value: node.correctValue,
      tolerance: node.tolerance,
    };
  }
  throw new Error(`Unsupported node type: ${node.constructor.name}`);
}

export function toBankNodeDtos(root: Root): BankNodeDto[] {
  const dtos: BankNodeDto[] = [];
  const walk = (nodes: Root) => {
    for (const node of nodes.values()) {
      dtos.push(toNodeDto(node));
      if (node instanceof Folder) walk(node.nodes);
    }
  };
  walk(root);
  return dtos;
}

interface HydrateParams {
  bankNodes: BankNodeRow[];
  folders: FolderRow[];
  questions: QuestionRow[];
  choiceQuestions: ChoiceQuestionRow[];
  trueFalseQuestions: TrueFalseQuestionRow[];
  shortAnswerQuestions: ShortAnswerQuestionRow[];
  numericQuestions: NumericQuestionRow[];
}

export function hydrateRoot({
  bankNodes,
  folders,
  questions,
  choiceQuestions,
  trueFalseQuestions,
  shortAnswerQuestions,
  numericQuestions,
}: HydrateParams): Root {
  const folderById = new Map(folders.map((row) => [row.node_id, row]));
  const questionById = new Map(questions.map((row) => [row.node_id, row]));
  const choiceById = new Map(choiceQuestions.map((row) => [row.question_id, row]));
  const trueFalseById = new Map(trueFalseQuestions.map((row) => [row.question_id, row]));
  const shortAnswerById = new Map(shortAnswerQuestions.map((row) => [row.question_id, row]));
  const numericById = new Map(numericQuestions.map((row) => [row.question_id, row]));

  const byParent = new Map<string | null, BankNodeRow[]>();
  for (const row of bankNodes) {
    const siblings = byParent.get(row.parent_id) ?? [];
    siblings.push(row);
    byParent.set(row.parent_id, siblings);
  }

  const build = (parentId: string | null): Root => {
    const root: Root = new Map();
    const siblings = [...(byParent.get(parentId) ?? [])].sort((a, b) =>
      a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0,
    );
    for (const row of siblings) {
      const common = {
        id: row.id,
        bankId: row.bank_id,
        parentId: row.parent_id ?? undefined,
        rank: row.rank,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
      };
      if (row.kind === "folder") {
        const folder = folderById.get(row.id);
        if (!folder) continue;
        root.set(row.id, new Folder({ ...common, title: folder.title, nodes: build(row.id) }));
        continue;
      }
      const question = questionById.get(row.id);
      if (!question) continue;
      if (question.type === "choice") {
        const ch = choiceById.get(row.id);
        if (!ch) continue;
        root.set(
          row.id,
          new Choice({
            ...common,
            body: question.body,
            explanation: question.explanation ?? undefined,
            options: ch.options,
            correctIndices: ch.correct_indices,
            selectionMode: ch.selection_mode as "one" | "any",
          }),
        );
        continue;
      }
      if (question.type === "true_false") {
        const tf = trueFalseById.get(row.id);
        if (!tf) continue;
        root.set(
          row.id,
          new TrueFalse({
            ...common,
            body: question.body,
            explanation: question.explanation ?? undefined,
            isTrue: tf.is_true,
          }),
        );
        continue;
      }
      if (question.type === "short_answer") {
        const sa = shortAnswerById.get(row.id);
        if (!sa) continue;
        root.set(
          row.id,
          new ShortAnswer({
            ...common,
            body: question.body,
            explanation: question.explanation ?? undefined,
            acceptableAnswers: sa.acceptable_answers,
          }),
        );
        continue;
      }
      if (question.type === "numeric") {
        const n = numericById.get(row.id);
        if (!n) continue;
        root.set(
          row.id,
          new Numeric({
            ...common,
            body: question.body,
            explanation: question.explanation ?? undefined,
            correctValue: n.correct_value,
            tolerance: n.tolerance,
          }),
        );
      }
    }
    return root;
  };
  return build(null);
}

export function hydrateRootFromDtos(dtos: BankNodeDto[], bankId: string): Root {
  const bankNodes: BankNodeRow[] = dtos.map((dto) => ({
    id: dto.id,
    bank_id: bankId,
    parent_id: dto.parent_id,
    rank: dto.rank,
    kind: dto.kind,
    created_at: dto.created_at,
    updated_at: dto.updated_at,
  }));
  const folders: FolderRow[] = dtos.filter(isFolderDto).map((dto) => ({ node_id: dto.id, title: dto.folder_title }));
  const questions: QuestionRow[] = dtos.filter(isQuestionDto).map((dto) => ({
    node_id: dto.id,
    type: dto.question_type,
    body: dto.body,
    explanation: dto.explanation,
  }));
  const choiceQuestions: ChoiceQuestionRow[] = dtos.filter(isChoiceDto).map((dto) => ({
    question_id: dto.id,
    options: dto.options,
    correct_indices: dto.correct_indices,
    selection_mode: dto.selection_mode,
  }));
  const trueFalseQuestions: TrueFalseQuestionRow[] = dtos.filter(isTrueFalseDto).map((dto) => ({
    question_id: dto.id,
    is_true: dto.is_true,
  }));
  const shortAnswerQuestions: ShortAnswerQuestionRow[] = dtos.filter(isShortAnswerDto).map((dto) => ({
    question_id: dto.id,
    acceptable_answers: dto.acceptable_answers,
  }));
  const numericQuestions: NumericQuestionRow[] = dtos.filter(isNumericDto).map((dto) => ({
    question_id: dto.id,
    correct_value: dto.correct_value,
    tolerance: dto.tolerance,
  }));
  return hydrateRoot({
    bankNodes,
    folders,
    questions,
    choiceQuestions,
    trueFalseQuestions,
    shortAnswerQuestions,
    numericQuestions,
  });
}
