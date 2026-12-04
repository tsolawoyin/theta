import { useCallback, useEffect, useState } from "react";
import Session, { SessionId } from "../schema/session";
import { Choice, Question } from "@/bank/schema/question";
import { QuestionId } from "@/bank/schema/constant";
import { fetchQuestionsByIds } from "@/bank/repository/question-repository";
import { shuffleChoiceQuestion } from "@/session/lib/shuffle-options";
import { useDb, useSupabase } from "@/app/provider/app-provider";
import Exam from "../schema/exam";
import { v4 } from "uuid";
import { useAttempts } from "./use-attempts";
import { loadSession, saveSession } from "../repository/session-repository";
import { pullSessionAggregate } from "../repository/sync-repository";
import { useSessionSync } from "./use-session-sync";
import { useAuth } from "@/user/provider/user-provider";

// exactly.... we can create it like"
const sessionId = v4();

const demoExam = new Exam({
  name: "Demo stuff",
  sessionId,
  questionIds: [
    "04091d65-4d91-4377-9ce7-bafc95acf8f4",
    "419d4b2b-9886-4fe0-aa2b-2c84160c91f2",
  ],
});

const demoExam3 = new Exam({
  name: "Demo stuff3",
  sessionId,
  questionIds: [
    "79f6015b-826d-45be-b901-5a709974db77",
    "d0b28138-7f53-4efa-b1f6-fdd24f456470",
    "e4f393e7-a429-4d86-af12-e520a5ca0ba1",
  ],
});

const demoExam2 = new Exam({
  name: "Demo stuff 2",
  sessionId,
  questionIds: [
    "2d087c5f-ae42-4c79-b952-4bf25a37e901",
    "a05bbaf1-363b-4cbd-9d6a-42e734aa9dc6",
    "ab889e84-18be-445d-8b74-a6468d5853b7",
  ],
});

const demoExam4 = new Exam({
  name: "Demo stuff 2",
  sessionId,
  questionIds: [
    "f8f11802-e587-4e2f-8378-0b6b41021089",
    "18621ffc-8c26-4e2c-afab-3df7362b3ee2",
    "2d087c5f-ae42-4c79-b952-4bf25a37e901",
  ],
});

const examMap = new Map()
  .set(demoExam.id, demoExam)
  .set(demoExam2.id, demoExam2)
  .set(demoExam3.id, demoExam3)
  .set(demoExam4.id, demoExam4);
// Demo stuffs
const demoSession = new Session({
  mode: "exam",
  immediateFeedback: false,
  durationSeconds: 50,
  createdAt: Date.now(),
  exams: examMap,
  submittedAt: null,
});

export function useNewSession(id: SessionId) {
  const supabase = useSupabase();
  const db = useDb();
  const { user } = useAuth();

  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true); // initially true
  const [questionShuffles, setQuestionShuffles] = useState<
    Map<QuestionId, number[]>
  >(new Map());
  const attemptState = useAttempts(session?.id);
  const sync = useSessionSync(session?.id);

  const updateSession = useCallback(
    (next: Session) => {
      setSession(next);
      if (!user?.id) return Promise.resolve();
      return saveSession(db, next, user.id);
    },
    [db, user?.id],
  );

  const fetchQuestions = async (ids: QuestionId[]) => {
    const loaded = await fetchQuestionsByIds(supabase, ids);
    setQuestions(loaded);
    return loaded;
  };

  const fetchSession = async () => {
    if (id && user?.id) {
      try {
        const hydrated = await pullSessionAggregate(supabase, db, id, user.id);
        if (hydrated) await attemptState.reloadAttempts();
      } catch (error) {
        console.error("Failed to hydrate session from Supabase", error);
      }
    }

    const loadedSession = id ? await loadSession(db, id) : demoSession;
    if (!loadedSession) {
      setSession(null);
      setQuestions([]);
      setLoading(false);
      return;
    }

    const questionIds = [...loadedSession.exams.values()].flatMap(
      (exam) => exam.questionIds,
    );
    setSession(loadedSession);
    const loaded = await fetchQuestions(questionIds);

    const questionIdToExamId = new Map<QuestionId, string>();
    loadedSession.exams.forEach((exam, eid) => {
      exam.questionIds.forEach((qid) => questionIdToExamId.set(qid, eid));
    });
    setQuestionShuffles(
      new Map(
        loaded.map((q) => {
          if (q instanceof Choice) {
            const examId = questionIdToExamId.get(q.id) ?? "demo";
            const seed = `${loadedSession.id}:${examId}:${q.id}`;
            const { mapping } = shuffleChoiceQuestion(q as Choice, seed);
            return [q.id, mapping] as const;
          }
          return [q.id, []] as const;
        }),
      ),
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchSession().catch((error) => {
      console.error("Failed to load session questions", error);
      setLoading(false);
    });
  }, [supabase, db, id, user?.id]);

  return {
    session,
    setSession: updateSession,
    questions,
    loading,
    questionShuffles,
    ...attemptState,
    ...sync,
  };
}
