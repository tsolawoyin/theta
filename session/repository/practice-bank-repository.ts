import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Json } from "@/lib/supabase/database.types";
import { parsePracticeBanks, type PracticeBank } from "@/session/schema/practice";
import type { SessionId } from "@/session/schema/session";

type Supabase = SupabaseClient<Database>;

/** One selected bank as sent to `session.create_session`. */
export interface CreatePracticeExam {
  bank_id: string;
  /** Empty means the whole bank. */
  folder_ids: string[];
  count: number;
}

export interface CreatePracticeSessionInput {
  mode: "study" | "exam";
  immediateFeedback: boolean;
  durationSeconds: number | null;
  exams: CreatePracticeExam[];
}

export interface PracticeBankRepository {
  listPracticeBanks(): Promise<PracticeBank[]>;
  createPracticeSession(input: CreatePracticeSessionInput): Promise<SessionId>;
}

/**
 * Maps the RPC's deliberate SQLSTATEs to messages safe to show in the UI.
 * Anything unexpected falls back to a retry message rather than leaking SQL.
 */
function friendlyCreateSessionError(code: string | undefined): string {
  switch (code) {
    case "42501":
      return "Sign in to create a session.";
    case "22023":
      return "Check your question counts and try again.";
    case "P0001":
      return "That folder selection is out of date. Refresh and try again.";
    case "P0002":
      return "One of the selected banks has no questions.";
    default:
      return "Could not create the session. Please try again.";
  }
}

export function createPracticeBankRepository(
  supabase: Supabase,
): PracticeBankRepository {
  return {
    async listPracticeBanks(): Promise<PracticeBank[]> {
      const { data, error } = await supabase
        .schema("qbase")
        .rpc("list_practice_banks");

      if (error) throw new Error(error.message);
      return parsePracticeBanks(data);
    },

    async createPracticeSession(
      input: CreatePracticeSessionInput,
    ): Promise<SessionId> {
      const { data, error } = await supabase
        .schema("session")
        .rpc("create_session", {
          p_mode: input.mode,
          p_immediate_feedback: input.immediateFeedback,
          p_duration_seconds: input.durationSeconds,
          p_exams: input.exams as unknown as Json,
        });

      if (error) {
        console.error("session.create_session failed", {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        });
        throw new Error(friendlyCreateSessionError(error.code), {
          cause: error,
        });
      }
      if (!data) {
        throw new Error("Could not create the session. Please try again.");
      }
      return data;
    },
  };
}
