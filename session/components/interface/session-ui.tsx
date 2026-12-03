import { useSession } from "@/session/provider/session-provider";
import Navigation from "./navigation";
import Question from "./question";

// No local first bullshit joh.
// Everything is online first abeg...
// I don't have that time abeg

export default function SessionUI() {
  const {
    session,
    setSession,
    questions,
    loading,
    latestForQuestion,
    recordResponse,
  } = useSession();
  // These are definite cases actually...
  if (loading) return <div>Loading please wait</div>;
  // If load is complete and session is still null
  if (!session) return <div>Error. Session doesn't exist or have been deleted</div>;
  if (!questions.length) return <div>Oops. Something went wrong. Please refresh</div>;

  const exam = session.exams.get(session.ceId);
  if (!exam) return <div>Oops. This session has no active exam.</div>;

  const currentQuestion =
    questions.find((question) => question.id === exam.cqId) ?? questions[0];
  const position = exam.questions.indexOf(currentQuestion.id);
  const currentAttempt = latestForQuestion(currentQuestion.id);

  // The session creator form will conform to the purpose of the application

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <Question
          question={currentQuestion}
          value={currentAttempt?.response ?? null}
          onChange={(response) =>
            recordResponse(exam.id, currentQuestion, response)
          }
          number={position >= 0 ? position + 1 : undefined}
          total={exam.questions.length}
        />

        <Navigation session={session} onNavigate={setSession} />
      </div>
    </main>
  );
}
