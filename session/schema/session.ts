import { v4 } from "uuid";
import Exam, { ExamId } from "./exam";

export type SessionId = string;

export interface ISession {
  id?: SessionId;
  duration: number | null; // the duration might be null in some cases
  immediateFeedback: boolean; // true for yes, false for no
  createdAt?: Date; // session starts exactly when created...
  endedAt: Date | null; // when exam was submitted. by server or something
  exams: Map<ExamId, Exam>; // Already settled.
  ceId?: string; // current exam id.... the state should hold that too
}

export type NavigationResult =
  | { moved: true; session: Session }
  | { moved: false; wall: "start" | "end"; session: Session };
// Session cannot hold questions.
// It is unreasonable
// I did that in the past of the way of lock in questions inside session shey you get....

export default class Session {
  id: SessionId;
  // This alone can tell us a lot of stuff.... if duration is null kind of condition shey you get
  duration: number | null; // the duration might be null in some cases
  immediateFeedback: boolean; // true for yes, false for no
  createdAt?: Date; // session starts exactly when created...
  endedAt: Date | null; // when exam was submitted. by server or something
  exams: Map<ExamId, Exam>; // Already settled.
  ceId: string; // current exam id.... the state should hold that too

  constructor(props: ISession) {
    this.id = props.id || v4();
    this.duration = props.duration;
    this.immediateFeedback = props.immediateFeedback;
    this.createdAt = props.createdAt || new Date();
    this.endedAt = props.endedAt || null;
    this.exams = props.exams;
    this.ceId = props.ceId || getFirstExamId(props.exams);
  }

  patch(update: Partial<ISession>) {
    return new Session({ ...this, ...update });
  }

  navigate(direction: "prev" | "next"): NavigationResult {
    const exam = this.exams.get(this.ceId);
    const examList = [...this.exams.values()];
    const examPos = examList.findIndex((e) => e.id === this.ceId);
    const questionPos = exam ? exam.questions.indexOf(exam.cqId) : -1;

    if (direction === "next") {
      if (exam && questionPos >= 0 && questionPos < exam.questions.length - 1) {
        return {
          moved: true,
          session: this.withCurrentExam(
            exam.withCurrentQuestion(exam.questions[questionPos + 1]),
          ),
        };
      }
      const nextExam = examList[examPos + 1];
      if (nextExam && nextExam.questions.length > 0) {
        return {
          moved: true,
          session: this.withCurrentExam(
            nextExam.withCurrentQuestion(nextExam.questions[0]),
          ),
        };
      }
      return { moved: false, wall: "end", session: this };
    }

    if (exam && questionPos > 0) {
      return {
        moved: true,
        session: this.withCurrentExam(
          exam.withCurrentQuestion(exam.questions[questionPos - 1]),
        ),
      };
    }
    const prevExam = examList[examPos - 1];
    if (prevExam && prevExam.questions.length > 0) {
      return {
        moved: true,
        session: this.withCurrentExam(
          prevExam.withCurrentQuestion(
            prevExam.questions[prevExam.questions.length - 1],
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
    const exam = this.exams.get(this.ceId);
    const questionId = exam?.questions[index];
    if (!exam || questionId === undefined) return this;
    return this.withCurrentExam(exam.withCurrentQuestion(questionId));
  }

  /**
   * Switches the current exam to `examId` (palette tabs). Each exam keeps its
   * own current question, so switching back restores where the student was.
   */
  goToExam(examId: ExamId): Session {
    const exam = this.exams.get(examId);
    if (!exam || examId === this.ceId) return this;
    return this.withCurrentExam(exam);
  }

  private withCurrentExam(exam: Exam): Session {
    const exams = new Map(this.exams);
    exams.set(exam.id, exam);

    return new Session({
      ...this,
      exams,
      ceId: exam.id,
    });
  }
}

function getFirstExamId(exams: Map<ExamId, Exam>) {
  return [...exams.values()][0].id;
}