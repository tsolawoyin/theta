import { v4 } from "uuid";
import { EpochMs } from "./constant";
import type { SessionMode } from "./session";

export type AttemptQuestionType =
  | "choice"
  | "true_false"
  | "short_answer"
  | "numeric";

export interface AttemptProps {
  id?: string;
  userId: string;
  sessionId: string;
  examId: string;
  questionId: string;
  questionVersion?: number;
  questionType: AttemptQuestionType;
  /** Session context snapshot for evidence interpretation. */
  sessionMode: SessionMode;
  immediateFeedback: boolean;
  presentedAt: EpochMs;
  /** null until the attempt is committed/submitted. */
  submittedAt: EpochMs | null;
  /** First time the user provided an answer for this question. */
  firstAnsweredAt?: EpochMs | null;
  /** Most recent answer interaction (select/type/change/clear). */
  lastInteractedAt?: EpochMs | null;
  /** User marked this question for later review. */
  flagged?: boolean;
}

export interface ChoiceAttemptProps extends AttemptProps {
  questionType: "choice";
  selectedOptionIds: number[];
  optionOrderShown: number[];
}

export interface TrueFalseAttemptProps extends AttemptProps {
  questionType: "true_false";
  value: boolean | null;
}

export interface ShortAnswerAttemptProps extends AttemptProps {
  questionType: "short_answer";
  text: string;
}

export interface NumericAttemptProps extends AttemptProps {
  questionType: "numeric";
  /** Raw user input; null when unanswered. */
  value: number | null;
}

export abstract class Attempt {
  readonly id: string;
  readonly userId: string;
  readonly sessionId: string;
  readonly examId: string;
  readonly questionId: string;
  readonly questionVersion: number;
  readonly questionType: AttemptQuestionType;
  readonly sessionMode: SessionMode;
  readonly immediateFeedback: boolean;
  readonly presentedAt: EpochMs;
  readonly submittedAt: EpochMs | null;
  readonly firstAnsweredAt: EpochMs | null;
  readonly lastInteractedAt: EpochMs | null;
  readonly flagged: boolean;

  protected constructor(props: AttemptProps) {
    this.id = props.id ?? v4();
    this.userId = props.userId;
    this.sessionId = props.sessionId;
    this.examId = props.examId;
    this.questionId = props.questionId;
    this.questionVersion = props.questionVersion ?? 1;
    this.questionType = props.questionType;
    this.sessionMode = props.sessionMode;
    this.immediateFeedback = props.immediateFeedback;
    this.presentedAt = props.presentedAt;
    this.submittedAt = props.submittedAt;
    this.firstAnsweredAt = props.firstAnsweredAt ?? null;
    this.lastInteractedAt = props.lastInteractedAt ?? null;
    this.flagged = props.flagged ?? false;
  }
}

export class ChoiceAttempt extends Attempt {
  readonly questionType = "choice" as const;
  readonly selectedOptionIds: number[];
  readonly optionOrderShown: number[];

  constructor(props: ChoiceAttemptProps) {
    super(props);
    this.selectedOptionIds = props.selectedOptionIds;
    this.optionOrderShown = props.optionOrderShown;
  }
}

export class TrueFalseAttempt extends Attempt {
  readonly questionType = "true_false" as const;
  readonly value: boolean | null;

  constructor(props: TrueFalseAttemptProps) {
    super(props);
    this.value = props.value;
  }
}

export class ShortAnswerAttempt extends Attempt {
  readonly questionType = "short_answer" as const;
  readonly text: string;

  constructor(props: ShortAnswerAttemptProps) {
    super(props);
    this.text = props.text;
  }
}

export class NumericAttempt extends Attempt {
  readonly questionType = "numeric" as const;
  readonly value: number | null;

  constructor(props: NumericAttemptProps) {
    super(props);
    this.value = props.value;
  }
}

export type SessionAttempt =
  | ChoiceAttempt
  | TrueFalseAttempt
  | ShortAnswerAttempt
  | NumericAttempt;
