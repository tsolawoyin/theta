import Dexie, { type EntityTable, type Table } from 'dexie'

import type { BankDraftSnapshot } from '@/bank/schema/bank-draft'
import type {
  BankNodeRow,
  BankRow,
  BankTagRow,
  ChoiceQuestionRow,
  FolderRow,
  NumericQuestionRow,
  QuestionRow,
  SessionAttemptRow,
  SessionExamRow,
  SessionRow,
  ShortAnswerQuestionRow,
  TagRow,
  TrueFalseQuestionRow,
  UserRow,
} from '@/lib/supabase/types'

type LocalMeta = {
  _syncedAt?: string
  _dirty?: boolean
  _deletedAt?: string | null
}

export type LocalBank = BankRow & LocalMeta
export type LocalUser = UserRow & LocalMeta
export type LocalTag = TagRow & LocalMeta
export type LocalBankTag = BankTagRow & LocalMeta
export type LocalBankNode = BankNodeRow & LocalMeta
export type LocalFolder = FolderRow & LocalMeta
export type LocalQuestion = QuestionRow & LocalMeta
export type LocalTrueFalseQuestion = TrueFalseQuestionRow & LocalMeta
export type LocalChoiceQuestion = ChoiceQuestionRow & LocalMeta
export type LocalShortAnswerQuestion = ShortAnswerQuestionRow & LocalMeta
export type LocalNumericQuestion = NumericQuestionRow & LocalMeta
export type LocalBankDraft = {
  bank_id: string
  owner_id: string
  saved_at: string
  snapshot: BankDraftSnapshot
} & LocalMeta
export type LocalSession = SessionRow & LocalMeta
export type LocalSessionExam = SessionExamRow & LocalMeta
export type LocalSessionAttempt = SessionAttemptRow & LocalMeta

export class QbaseDatabase extends Dexie {
  banks!: EntityTable<LocalBank, 'id'>
  users!: EntityTable<LocalUser, 'id'>
  tags!: EntityTable<LocalTag, 'id'>
  bankTags!: Table<LocalBankTag, [string, string]>
  nodes!: EntityTable<LocalBankNode, 'id'>
  folders!: EntityTable<LocalFolder, 'node_id'>
  questions!: EntityTable<LocalQuestion, 'node_id'>
  trueFalseQuestions!: EntityTable<LocalTrueFalseQuestion, 'question_id'>
  choiceQuestions!: EntityTable<LocalChoiceQuestion, 'question_id'>
  shortAnswerQuestions!: EntityTable<LocalShortAnswerQuestion, 'question_id'>
  numericQuestions!: EntityTable<LocalNumericQuestion, 'question_id'>
  drafts!: EntityTable<LocalBankDraft, 'bank_id'>
  sessions!: EntityTable<LocalSession, 'id'>
  sessionExams!: EntityTable<LocalSessionExam, 'id'>
  attempts!: EntityTable<LocalSessionAttempt, 'id'>

  constructor() {
    super('qbase')

    this.version(1).stores({
      banks: 'id, author_id, visibility, updated_at',
      users: 'id, email, username',
    })

    this.version(2).stores({
      tags: 'id, name, slug',
      bankTags: '[bank_id+tag_id], bank_id, tag_id',
    })

    this.version(3).stores({
      nodes: 'id, bank_id, parent_id, rank, kind',
      folders: 'node_id, title',
      questions: 'node_id, type',
      mcqQuestions: 'question_id',
    })

    this.version(4).stores({
      drafts: 'bank_id, owner_id, saved_at',
    })

    this.version(5).stores({
      trueFalseQuestions: 'question_id',
      multipleResponseQuestions: 'question_id',
      shortAnswerQuestions: 'question_id',
      numericQuestions: 'question_id',
    })

    this.version(6).stores({
      mcqQuestions: null,
      multipleResponseQuestions: null,
      choiceQuestions: 'question_id',
    })

    this.version(7).stores({
      sessions: 'id, user_id, updated_at, submitted_at, _dirty',
      sessionExams: 'id, session_id, [session_id+position]',
      attempts:
        'id, session_id, [session_id+exam_id+question_id], user_id, question_id, submitted_at, _dirty',
    })
  }
}
