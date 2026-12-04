import { v4 } from "uuid";
import { EpochMs } from "./constant";
import Exam, { ExamId } from "./exam";

export type SessionId = string;

export type SessionMode = "study" | "exam";

interface SessionBaseInit {
  id?: SessionId;
  exams: Map<ExamId, Exam>;
  currentExamId?: ExamId;
  immediateFeedback: boolean;
  /** defaults to now */
  createdAt?: EpochMs;
  /** null until submitted */
  submittedAt: EpochMs | null;
}

export type SessionInit =
  | (SessionBaseInit & {
      mode: "study";
      /** Study sessions are untimed. */
      durationSeconds: null;
    })
  | (SessionBaseInit & {
      mode: "exam";
      /** Exam sessions are timed. */
      durationSeconds: number;
    });

type SessionPatch = Partial<
  Pick<SessionBaseInit, "exams" | "currentExamId" | "immediateFeedback" | "createdAt" | "submittedAt">
>;

export type NavigationResult =
  | { moved: true; session: Session }
  | { moved: false; wall: "start" | "end"; session: Session };

export default class Session {
  readonly id: SessionId;
  readonly exams: ReadonlyMap<ExamId, Exam>;
  readonly currentExamId: ExamId;

  readonly mode: SessionMode;
  readonly immediateFeedback: boolean;

  /** null for untimed study sessions; number for timed exam sessions */
  readonly durationSeconds: number | null;
  readonly createdAt: EpochMs;
  /** null until submitted */
  readonly submittedAt: EpochMs | null;

  constructor(props: SessionInit) {
    assertValidTiming(props);

    this.id = props.id || v4();
    this.exams = props.exams;
    this.currentExamId = props.currentExamId || getFirstExamId(props.exams);
    this.mode = props.mode;
    this.immediateFeedback = props.immediateFeedback;
    this.durationSeconds = props.durationSeconds;
    this.createdAt = props.createdAt ?? Date.now();
    this.submittedAt = props.submittedAt;
  }

  patch(update: SessionPatch) {
    return new Session({
      ...this.toInit(),
      ...update,
    });
  }

  submit(submittedAt: EpochMs = Date.now()): Session {
    if (this.submittedAt !== null) return this;
    return this.patch({ submittedAt });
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
      ...this.toInit(),
      exams,
      currentExamId: exam.id,
    });
  }

  private toInit(): SessionInit {
    if (this.mode === "study") {
      return {
        id: this.id,
        exams: new Map(this.exams),
        currentExamId: this.currentExamId,
        mode: "study",
        immediateFeedback: this.immediateFeedback,
        durationSeconds: null,
        createdAt: this.createdAt,
        submittedAt: this.submittedAt,
      };
    }

    return {
      id: this.id,
      exams: new Map(this.exams),
      currentExamId: this.currentExamId,
      mode: "exam",
      immediateFeedback: this.immediateFeedback,
      durationSeconds: this.durationSeconds as number,
      createdAt: this.createdAt,
      submittedAt: this.submittedAt,
    };
  }
}

function assertValidTiming(
  props: Pick<SessionInit, "mode" | "durationSeconds">,
) {
  if (props.mode === "study" && props.durationSeconds !== null) {
    throw new Error("Study sessions must be untimed (durationSeconds: null).");
  }

  if (props.mode === "exam" && props.durationSeconds === null) {
    throw new Error("Exam sessions must be timed (durationSeconds: number).");
  }
}

function getFirstExamId(exams: ReadonlyMap<ExamId, Exam>) {
  return [...exams.values()][0].id;
}
