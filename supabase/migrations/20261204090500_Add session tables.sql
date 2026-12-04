CREATE SCHEMA IF NOT EXISTS "session";

CREATE TABLE "session"."attempts" (
  "id"               uuid                NOT NULL DEFAULT gen_random_uuid(),
  "user_id"          uuid                NOT NULL,
  "session_id"       uuid                NOT NULL,
  "exam_id"          uuid                NOT NULL,
  "question_id"      uuid                NOT NULL,
  "question_version" integer             NOT NULL DEFAULT 1,
  "question_type"    qbase.question_type NOT NULL,
  CONSTRAINT "attempts_pkey" PRIMARY KEY (id),
  CONSTRAINT "attempts_question_version_positive" CHECK ((question_version > 0)),
  CONSTRAINT "attempts_unique_question" UNIQUE (session_id, exam_id, question_id)
);

ALTER TABLE "session"."attempts"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "session"."session_exams" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "session_id"          uuid                     NOT NULL,
  "name"                text                     NOT NULL,
  "question_ids"        uuid[]                   NOT NULL DEFAULT '{}'::uuid[],
  "current_question_id" uuid,
  "position"            integer                  NOT NULL DEFAULT 0,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "session_exams_pkey" PRIMARY KEY (id),
  CONSTRAINT "session_exams_position_non_negative" CHECK (("position" >= 0))
);

ALTER TABLE "session"."session_exams"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "session"."sessions" (
  "id"      uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  CONSTRAINT "sessions_pkey" PRIMARY KEY (id)
);

ALTER TABLE "session"."sessions"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "session"."session_mode" AS ENUM (
  'study',
  'exam'
);

ALTER TABLE "session"."attempts"
  ADD COLUMN "session_mode" session.session_mode NOT NULL;

ALTER TABLE "session"."attempts"
  ADD COLUMN "immediate_feedback" boolean NOT NULL DEFAULT false;

ALTER TABLE "session"."attempts"
  ADD COLUMN "presented_at" timestamp WITH time zone;

ALTER TABLE "session"."attempts"
  ADD COLUMN "submitted_at" timestamp WITH time zone;

ALTER TABLE "session"."attempts"
  ADD COLUMN "first_answered_at" timestamp WITH time zone;

ALTER TABLE "session"."attempts"
  ADD COLUMN "last_interacted_at" timestamp WITH time zone;

ALTER TABLE "session"."attempts"
  ADD COLUMN "flagged" boolean NOT NULL DEFAULT false;

ALTER TABLE "session"."attempts"
  ADD COLUMN "answer" jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE "session"."attempts"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "session"."attempts"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "session"."sessions"
  ADD COLUMN "mode" session.session_mode NOT NULL;

ALTER TABLE "session"."sessions"
  ADD COLUMN "immediate_feedback" boolean NOT NULL DEFAULT false;

ALTER TABLE "session"."sessions"
  ADD COLUMN "duration_seconds" integer;

ALTER TABLE "session"."sessions"
  ADD COLUMN "current_exam_id" uuid;

ALTER TABLE "session"."sessions"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "session"."sessions"
  ADD COLUMN "submitted_at" timestamp WITH time zone;

ALTER TABLE "session"."sessions"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "session"."attempts"
  ADD CONSTRAINT "attempts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE "session"."attempts"
  ADD CONSTRAINT "attempts_exam_id_fkey" FOREIGN KEY (exam_id) REFERENCES session.session_exams(id) ON DELETE CASCADE;

ALTER TABLE "session"."sessions"
  ADD CONSTRAINT "sessions_duration_non_negative" CHECK (((duration_seconds IS NULL) OR (duration_seconds >= 0)));

ALTER TABLE "session"."sessions"
  ADD CONSTRAINT "sessions_exam_timed" CHECK (((mode <> 'exam'::session.session_mode) OR (duration_seconds IS NOT NULL)));

ALTER TABLE "session"."attempts"
  ADD CONSTRAINT "attempts_session_id_fkey" FOREIGN KEY (session_id) REFERENCES session.sessions(id) ON DELETE CASCADE;

ALTER TABLE "session"."session_exams"
  ADD CONSTRAINT "session_exams_session_id_fkey" FOREIGN KEY (session_id) REFERENCES session.sessions(id) ON DELETE CASCADE;

ALTER TABLE "session"."sessions"
  ADD CONSTRAINT "sessions_study_untimed" CHECK (((mode <> 'study'::session.session_mode) OR (duration_seconds IS NULL)));

ALTER TABLE "session"."sessions"
  ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

CREATE INDEX attempts_session_id_idx ON session.attempts USING btree (session_id);

CREATE INDEX attempts_session_id_submitted_at_idx ON session.attempts USING btree (session_id, submitted_at);

CREATE INDEX attempts_user_id_question_id_idx ON session.attempts USING btree (user_id, question_id);

CREATE INDEX session_exams_session_id_position_idx ON session.session_exams USING btree (session_id, "position");

CREATE INDEX sessions_user_id_updated_at_idx ON session.sessions USING btree (user_id, updated_at DESC);

GRANT USAGE ON SCHEMA "session" TO "anon", "authenticated", "service_role";

GRANT SELECT ON TABLE "session"."attempts" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "session"."attempts" TO "authenticated";

REVOKE ALL ON TABLE "session"."attempts" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."attempts" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."attempts" TO "service_role";

GRANT SELECT ON TABLE "session"."session_exams" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "session"."session_exams" TO "authenticated";

REVOKE ALL ON TABLE "session"."session_exams" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."session_exams" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."session_exams" TO "service_role";

GRANT SELECT ON TABLE "session"."sessions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "session"."sessions" TO "authenticated";

REVOKE ALL ON TABLE "session"."sessions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."sessions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "session"."sessions" TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "session" GRANT SELECT ON TABLES TO "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "session" GRANT DELETE, INSERT, SELECT, UPDATE ON TABLES TO "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "session" GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLES TO "service_role";


CREATE POLICY "users can read their sessions"
  ON "session"."sessions" FOR SELECT
  TO authenticated
  USING ("user_id" = (select auth.uid()));

CREATE POLICY "users can insert their sessions"
  ON "session"."sessions" FOR INSERT
  TO authenticated
  WITH CHECK ("user_id" = (select auth.uid()));

CREATE POLICY "users can update their sessions"
  ON "session"."sessions" FOR UPDATE
  TO authenticated
  USING ("user_id" = (select auth.uid()))
  WITH CHECK ("user_id" = (select auth.uid()));

CREATE POLICY "users can delete their sessions"
  ON "session"."sessions" FOR DELETE
  TO authenticated
  USING ("user_id" = (select auth.uid()));

CREATE POLICY "users can read their session exams"
  ON "session"."session_exams" FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "session"."sessions" s
      WHERE s.id = "session"."session_exams"."session_id"
        AND s.user_id = (select auth.uid())
    )
  );

CREATE POLICY "users can insert their session exams"
  ON "session"."session_exams" FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "session"."sessions" s
      WHERE s.id = "session"."session_exams"."session_id"
        AND s.user_id = (select auth.uid())
    )
  );

CREATE POLICY "users can update their session exams"
  ON "session"."session_exams" FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "session"."sessions" s
      WHERE s.id = "session"."session_exams"."session_id"
        AND s.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "session"."sessions" s
      WHERE s.id = "session"."session_exams"."session_id"
        AND s.user_id = (select auth.uid())
    )
  );

CREATE POLICY "users can delete their session exams"
  ON "session"."session_exams" FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "session"."sessions" s
      WHERE s.id = "session"."session_exams"."session_id"
        AND s.user_id = (select auth.uid())
    )
  );

CREATE POLICY "users can read their attempts"
  ON "session"."attempts" FOR SELECT
  TO authenticated
  USING ("user_id" = (select auth.uid()));

CREATE POLICY "users can insert their attempts"
  ON "session"."attempts" FOR INSERT
  TO authenticated
  WITH CHECK ("user_id" = (select auth.uid()));

CREATE POLICY "users can update their attempts"
  ON "session"."attempts" FOR UPDATE
  TO authenticated
  USING ("user_id" = (select auth.uid()))
  WITH CHECK ("user_id" = (select auth.uid()));

CREATE POLICY "users can delete their attempts"
  ON "session"."attempts" FOR DELETE
  TO authenticated
  USING ("user_id" = (select auth.uid()));
