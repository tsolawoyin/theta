import { SessionId } from "./session";
import { Question } from "@/bank/schema/question";
// Here the only node we need are Questions.... not folders. Thanks
import { NodeId as QuestionId } from "@/bank/schema/node";
import { v4 } from "uuid";

export type ExamId = string;
type ExamScore = number;

interface ExamProps {
  id?: ExamId;
  sessionId: SessionId;
  name: string;
  questions: QuestionId[];
  cqId?: QuestionId;
  score: ExamScore;
}

export default class Exam {
  id: ExamId; // id of each exam
  sessionId: SessionId; // id of session
  name: string; // a friendly name
  questions: QuestionId[]; // question ids.... we fetch questions based on this later
  cqId: QuestionId; // id of the current question
  score: ExamScore; // exam score
  // now everything is making sense already

  constructor(props: ExamProps) {
    this.id = props.id || v4();
    this.name = props.name;
    this.sessionId = props.sessionId;
    this.cqId = props.cqId || props.questions[0];
    this.questions = props.questions;
    this.score = props.score;
  }

  /** A copy of this exam pointing at a different current question. */
  withCurrentQuestion(cqId: QuestionId): Exam {
    return new Exam({ ...this, cqId });
  }
}

// updates that work on exams can simply return a new exam
// doesn't necessarily needs to have information about examSession sef
// ExamSession will handle that part...
