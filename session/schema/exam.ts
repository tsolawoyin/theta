import { SessionId } from "./session";
// Here the only node we need are Questions.... not folders. Thanks
import { NodeId as QuestionId } from "@/bank/schema/node";
import { v4 } from "uuid";

export type ExamId = string;

export interface ExamInit {
  id?: ExamId;
  sessionId: SessionId;
  name: string;
  questionIds: readonly QuestionId[];
  currentQuestionId?: QuestionId;
  scorePoints: number;
}

export default class Exam {
  readonly id: ExamId;
  readonly sessionId: SessionId;
  readonly name: string;
  readonly questionIds: readonly QuestionId[];
  readonly currentQuestionId: QuestionId;
  readonly scorePoints: number;

  constructor(props: ExamInit) {
    this.id = props.id || v4();
    this.sessionId = props.sessionId;
    this.name = props.name;
    this.questionIds = props.questionIds;
    this.currentQuestionId = props.currentQuestionId || props.questionIds[0];
    this.scorePoints = props.scorePoints;
  }

  /** A copy of this exam pointing at a different current question. */
  withCurrentQuestion(currentQuestionId: QuestionId): Exam {
    return new Exam({ ...this, currentQuestionId });
  }
}

// updates that work on exams can simply return a new exam
// doesn't necessarily needs to have information about examSession sef
// ExamSession will handle that part...
