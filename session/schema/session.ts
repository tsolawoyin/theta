import { v4 } from "uuid";
import { EpochMs } from "./constant";
import Exam, { ExamId } from "./exam";

export type SessionId = string;

export type SessionMode = "practice" | "exam";

export interface SessionInit {
  id?: SessionId;
  exams: Map<ExamId, Exam>;
  currentExamId?: ExamId;

  mode: SessionMode;
  immediateFeedback: boolean;

  /** null = untimed session */
  durationSeconds: number | null;

  /** defaults to now */
  createdAt?: EpochMs;

  /** null until submitted */
  submittedAt: EpochMs | null;
}


export type NavigationResult =
  | { moved: true; session: Session }
  | { moved: false; wall: "start" | "end"; session: Session };


export default class Session {
  readonly id: SessionId;
  readonly exams: ReadonlyMap<ExamId, Exam>;
  readonly currentExamId: ExamId;

  readonly mode: SessionMode;
  readonly immediateFeedback: boolean;

  /** null = untimed session */
  readonly durationSeconds: number | null;
  readonly createdAt: EpochMs;
  /** null until submitted */
  readonly submittedAt: EpochMs | null;

  constructor(props: SessionInit) {
    this.id = props.id || v4();
    this.exams = props.exams;
    this.currentExamId = props.currentExamId || getFirstExamId(props.exams);
    this.mode = props.mode;
    this.immediateFeedback = props.immediateFeedback;
    this.durationSeconds = props.durationSeconds;
    this.createdAt = props.createdAt ?? Date.now();
    this.submittedAt = props.submittedAt;
  }

  patch(update: Partial<SessionInit>) {
    return new Session({ ...this, ...update });
  }

  navigate(direction: "prev" | "next"): NavigationResult {
    const exam = this.exams.get(this.currentExamId);
    const examList = [...this.exams.values()];
    const examPos = examList.findIndex((e) => e.id === this.currentExamId);
    const questionPos = exam ? exam.questionIds.indexOf(exam.currentQuestionId) : -1;

    if (direction === "next") {
      if (exam && questionPos >= 0 && questionPos < exam.questionIds.length - 1) {
        return {
          moved: true,
          session: this.withCurrentExam(
            exam.withCurrentQuestion(exam.questionIds[questionPos + 1]),
          ),
        };
      }
      const nextExam = examList[examPos + 1];
      if (nextExam && nextExam.questionIds.length > 0) {
        return {
          moved: true,
          session: this.withCurrentExam(
            nextExam.withCurrentQuestion(nextExam.questionIds[0]),
          ),
        };
      }
      return { moved: false, wall: "end", session: this };
    }

    if (exam && questionPos > 0) {
      return {
        moved: true,
        session: this.withCurrentExam(
          exam.withCurrentQuestion(exam.questionIds[questionPos - 1]),
        ),
      };
    }
    const prevExam = examList[examPos - 1];
    if (prevExam && prevExam.questionIds.length > 0) {
      return {
        moved: true,
        session: this.withCurrentExam(
          prevExam.withCurrentQuestion(
            prevExam.questionIds[prevExam.questionIds.length - 1],
          ),
        ),
      };
    }
    return { moved: false, wall: "start", session: this };
  }

  next(): NavigationResult {
    return this.navigate("next");
  }

  prev(): NavigationResult {
    return this.navigate("prev");
  }

  /**
   * Jumps to the question at `index` in the current exam (palette keys).
   * Out-of-range indexes leave the session untouched.
   */
  jumpTo(index: number): Session {
    const exam = this.exams.get(this.currentExamId);
    const questionId = exam?.questionIds[index];
    if (!exam || questionId === undefined) return this;
    return this.withCurrentExam(exam.withCurrentQuestion(questionId));
  }

  /**
   * Switches the current exam to `examId` (palette tabs). Each exam keeps its
   * own current question, so switching back restores where the student was.
   */
  goToExam(examId: ExamId): Session {
    const exam = this.exams.get(examId);
    if (!exam || examId === this.currentExamId) return this;
    return this.withCurrentExam(exam);
  }

  private withCurrentExam(exam: Exam): Session {
    const exams = new Map(this.exams);
    exams.set(exam.id, exam);

    return new Session({
      ...this,
      exams,
      currentExamId: exam.id,
    });
  }
}

function getFirstExamId(exams: ReadonlyMap<ExamId, Exam>) {
  return [...exams.values()][0].id;
}