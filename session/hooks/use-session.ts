import { useEffect, useState } from "react";
import Session, { SessionId } from "../schema/session";
import { Question } from "@/bank/schema/question";
import { QuestionId } from "@/bank/schema/constant";
import { fetchQuestionsByIds } from "@/bank/repository/question-repository";
import { useSupabase } from "@/app/provider/app-provider";
import { useAttempts } from "./use-attempts";
import Exam from "../schema/exam";
import { v4 } from "uuid";

// exactly.... we can create it like"
const sessionId = v4();

const demoExam = new Exam({
  name: "Demo stuff",
  score: 0, // EVERYTHING starts from zero
  sessionId,
  questions: [
    "04091d65-4d91-4377-9ce7-bafc95acf8f4",
    "419d4b2b-9886-4fe0-aa2b-2c84160c91f2",
    "79f6015b-826d-45be-b901-5a709974db77",
    "d0b28138-7f53-4efa-b1f6-fdd24f456470",
    "e4f393e7-a429-4d86-af12-e520a5ca0ba1",
    "f8f11802-e587-4e2f-8378-0b6b41021089",
  ],
});

const examMap = new Map().set(demoExam.id, demoExam);
// Demo stuffs
const demoSession = new Session({
  duration: 4000,
  immediateFeedback: false,
  createdAt: new Date(),
  exams: examMap,
  endedAt: null,
});

export function useNewSession(id: SessionId) {
  const supabase = useSupabase();
  const attempts = useAttempts(id);
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true); // initially true

  const fetchQuestions = async (ids: QuestionId[]) => {
    const loaded = await fetchQuestionsByIds(supabase, ids);
    setQuestions(loaded);
    return loaded;
  };

  const fetchSession = async () => {
    // fetch session
    const session = demoSession;
    // fetch exams
    const questionIds = [...session.exams.values()].flatMap(
      (exam) => exam.questions,
    );
    setSession(session);
    // fetch questions
    await fetchQuestions(questionIds);
    setLoading(false);
  };

  useEffect(() => {
    fetchSession().catch((error) => {
      console.error("Failed to load session questions", error);
      setLoading(false);
    });
  }, [supabase]);

  return {
    session,
    setSession,
    questions,
    loading,
    ...attempts,
  };
}
