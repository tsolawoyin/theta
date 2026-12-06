import type { Database } from "./database.types";

export type UserRow = Database["public"]["Tables"]["users"]["Row"];
export type UserInsert = Database["public"]["Tables"]["users"]["Insert"];
export type UserUpdate = Database["public"]["Tables"]["users"]["Update"];

export type UserRole = Database["public"]["Enums"]["user_role"];

export type UserPracticeBankRow =
  Database["public"]["Tables"]["user_practice_banks"]["Row"];
export type UserPracticeBankInsert =
  Database["public"]["Tables"]["user_practice_banks"]["Insert"];
export type UserPracticeBankUpdate =
  Database["public"]["Tables"]["user_practice_banks"]["Update"];

export type BankRow = Database["qbase"]["Tables"]["banks"]["Row"];
export type BankInsert = Database["qbase"]["Tables"]["banks"]["Insert"];
export type BankUpdate = Database["qbase"]["Tables"]["banks"]["Update"];

export type BankVisibility = Database["qbase"]["Enums"]["bank_visibility"];

export type BankShareRow = Database["qbase"]["Tables"]["bank_shares"]["Row"];
export type BankShareInsert = Database["qbase"]["Tables"]["bank_shares"]["Insert"];
export type BankShareUpdate = Database["qbase"]["Tables"]["bank_shares"]["Update"];

export type TagRow = Database["qbase"]["Tables"]["tags"]["Row"];
export type TagInsert = Database["qbase"]["Tables"]["tags"]["Insert"];
export type TagUpdate = Database["qbase"]["Tables"]["tags"]["Update"];

export type BankTagRow = Database["qbase"]["Tables"]["bank_tags"]["Row"];
export type BankTagInsert = Database["qbase"]["Tables"]["bank_tags"]["Insert"];
export type BankTagUpdate = Database["qbase"]["Tables"]["bank_tags"]["Update"];

export type BankNodeRow = Database["qbase"]["Tables"]["bank_nodes"]["Row"];
export type BankNodeInsert = Database["qbase"]["Tables"]["bank_nodes"]["Insert"];
export type BankNodeUpdate = Database["qbase"]["Tables"]["bank_nodes"]["Update"];
export type BankNodeKind = Database["qbase"]["Enums"]["bank_node_kind"];

export type FolderRow = Database["qbase"]["Tables"]["folders"]["Row"];
export type FolderInsert = Database["qbase"]["Tables"]["folders"]["Insert"];
export type FolderUpdate = Database["qbase"]["Tables"]["folders"]["Update"];

export type QuestionRow = Database["qbase"]["Tables"]["questions"]["Row"];
export type QuestionInsert = Database["qbase"]["Tables"]["questions"]["Insert"];
export type QuestionUpdate = Database["qbase"]["Tables"]["questions"]["Update"];
export type QuestionType = Database["qbase"]["Enums"]["question_type"];

export type ChoiceQuestionRow = Database["qbase"]["Tables"]["choice_questions"]["Row"];
export type ChoiceQuestionInsert = Database["qbase"]["Tables"]["choice_questions"]["Insert"];
export type ChoiceQuestionUpdate = Database["qbase"]["Tables"]["choice_questions"]["Update"];

export type TrueFalseQuestionRow = Database["qbase"]["Tables"]["true_false_questions"]["Row"];
export type TrueFalseQuestionInsert = Database["qbase"]["Tables"]["true_false_questions"]["Insert"];
export type TrueFalseQuestionUpdate = Database["qbase"]["Tables"]["true_false_questions"]["Update"];



export type ShortAnswerQuestionRow = Database["qbase"]["Tables"]["short_answer_questions"]["Row"];
export type ShortAnswerQuestionInsert =
  Database["qbase"]["Tables"]["short_answer_questions"]["Insert"];
export type ShortAnswerQuestionUpdate =
  Database["qbase"]["Tables"]["short_answer_questions"]["Update"];

export type NumericQuestionRow = Database["qbase"]["Tables"]["numeric_questions"]["Row"];
export type NumericQuestionInsert = Database["qbase"]["Tables"]["numeric_questions"]["Insert"];
export type NumericQuestionUpdate = Database["qbase"]["Tables"]["numeric_questions"]["Update"];

export type SessionMode = Database["session"]["Enums"]["session_mode"];

export type SessionRow = Database["session"]["Tables"]["sessions"]["Row"];
export type SessionInsert = Database["session"]["Tables"]["sessions"]["Insert"];
export type SessionUpdate = Database["session"]["Tables"]["sessions"]["Update"];

export type SessionExamRow = Database["session"]["Tables"]["session_exams"]["Row"];
export type SessionExamInsert = Database["session"]["Tables"]["session_exams"]["Insert"];
export type SessionExamUpdate = Database["session"]["Tables"]["session_exams"]["Update"];

export type SessionAttemptRow = Database["session"]["Tables"]["attempts"]["Row"];
export type SessionAttemptInsert = Database["session"]["Tables"]["attempts"]["Insert"];
export type SessionAttemptUpdate = Database["session"]["Tables"]["attempts"]["Update"];
