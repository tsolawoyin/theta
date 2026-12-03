CREATE SCHEMA "qbase";

CREATE TABLE "public"."users" (
  "id"       uuid NOT NULL,
  "email"    text NOT NULL,
  "username" text NOT NULL,
  CONSTRAINT "users_email_key" UNIQUE (email),
  CONSTRAINT "users_pkey" PRIMARY KEY (id),
  CONSTRAINT "users_username_key" UNIQUE (username)
);

CREATE TABLE "qbase"."banks" (
  "id"          uuid   NOT NULL DEFAULT gen_random_uuid(),
  "author_id"   uuid   NOT NULL,
  "title"       text   NOT NULL,
  "description" text   NOT NULL DEFAULT ''::text,
  "tags"        text[] NOT NULL DEFAULT '{}'::text[],
  CONSTRAINT "banks_pkey" PRIMARY KEY (id)
);

ALTER TABLE "qbase"."banks"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "qbase"."bank_visibility" AS ENUM (
  'public',
  'private',
  'unlisted'
);

ALTER TABLE "qbase"."banks"
  ADD COLUMN "visibility" qbase.bank_visibility NOT NULL DEFAULT 'private'::qbase.bank_visibility;

ALTER TABLE "qbase"."banks"
  ADD COLUMN "revision" integer NOT NULL DEFAULT 1;

ALTER TABLE "qbase"."banks"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "qbase"."banks"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."users"
  ADD CONSTRAINT "users_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."banks"
  ADD CONSTRAINT "banks_author_id_fkey" FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."banks"
  ADD CONSTRAINT "banks_revision_check" CHECK ((revision >= 0));

CREATE POLICY "authors can delete their banks" ON "qbase"."banks"
  FOR DELETE
  TO "authenticated"
  USING ((author_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "authors can insert their banks" ON "qbase"."banks"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((author_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "authors can read their banks" ON "qbase"."banks"
  FOR SELECT
  TO "authenticated"
  USING ((author_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "authors can update their banks" ON "qbase"."banks"
  FOR UPDATE
  TO "authenticated"
  USING ((author_id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((author_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "public banks are readable by everyone" ON "qbase"."banks"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((visibility = 'public'::qbase.bank_visibility));

GRANT USAGE ON SCHEMA "qbase" TO "anon", "authenticated", "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."users" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."users" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."users" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."users" TO "service_role";

GRANT SELECT ON TABLE "qbase"."banks" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."banks" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."banks" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."banks" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."banks" TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "qbase" GRANT SELECT ON TABLES TO "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "qbase" GRANT DELETE, INSERT, SELECT, UPDATE ON TABLES TO "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "qbase" GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLES TO "service_role";
