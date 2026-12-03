CREATE TABLE "qbase"."bank_nodes" (
  "id"        uuid NOT NULL DEFAULT gen_random_uuid(),
  "bank_id"   uuid NOT NULL,
  "parent_id" uuid,
  "rank"      text NOT NULL DEFAULT 'a0'::text,
  CONSTRAINT "bank_nodes_id_bank_id_key" UNIQUE (id, bank_id),
  CONSTRAINT "bank_nodes_pkey" PRIMARY KEY (id)
);

ALTER TABLE "qbase"."bank_nodes"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "qbase"."folders" (
  "node_id" uuid NOT NULL,
  "title"   text NOT NULL,
  CONSTRAINT "folders_pkey" PRIMARY KEY (node_id)
);

ALTER TABLE "qbase"."folders"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "qbase"."mcq_questions" (
  "question_id"   uuid    NOT NULL,
  "options"       text[]  NOT NULL,
  "correct_index" integer NOT NULL,
  CONSTRAINT "mcq_questions_correct_index_check" CHECK (((correct_index >= 0) AND (correct_index < cardinality(options)))),
  CONSTRAINT "mcq_questions_options_check" CHECK ((cardinality(options) >= 2)),
  CONSTRAINT "mcq_questions_pkey" PRIMARY KEY (question_id)
);

ALTER TABLE "qbase"."mcq_questions"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "qbase"."questions" (
  "node_id" uuid NOT NULL,
  CONSTRAINT "questions_pkey" PRIMARY KEY (node_id)
);

ALTER TABLE "qbase"."questions"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "qbase"."bank_node_kind" AS ENUM (
  'folder',
  'question'
);

ALTER TABLE "qbase"."bank_nodes"
  ADD COLUMN "kind" qbase.bank_node_kind NOT NULL;

ALTER TABLE "qbase"."bank_nodes"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "qbase"."bank_nodes"
  ADD COLUMN "updated_at" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE TYPE "qbase"."question_type" AS ENUM (
  'mcq',
  'multiple_response',
  'true_false',
  'short_answer',
  'numeric',
  'compound_true_false'
);

ALTER TABLE "qbase"."questions"
  ADD COLUMN "type" qbase.question_type NOT NULL;

ALTER TABLE "qbase"."questions"
  ADD COLUMN "body" text NOT NULL;

ALTER TABLE "qbase"."questions"
  ADD COLUMN "explanation" text;

ALTER TABLE "qbase"."bank_nodes"
  ADD CONSTRAINT "bank_nodes_bank_id_fkey" FOREIGN KEY (bank_id) REFERENCES qbase.banks(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."bank_nodes"
  ADD CONSTRAINT "bank_nodes_parent_id_fkey" FOREIGN KEY (parent_id, bank_id) REFERENCES qbase.bank_nodes(id, bank_id) ON DELETE CASCADE;

ALTER TABLE "qbase"."folders"
  ADD CONSTRAINT "folders_node_id_fkey" FOREIGN KEY (node_id) REFERENCES qbase.bank_nodes(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."questions"
  ADD CONSTRAINT "questions_node_id_fkey" FOREIGN KEY (node_id) REFERENCES qbase.bank_nodes(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."mcq_questions"
  ADD CONSTRAINT "mcq_questions_question_id_fkey" FOREIGN KEY (question_id) REFERENCES qbase.questions(node_id) ON DELETE CASCADE;

CREATE INDEX bank_nodes_bank_id_parent_id_rank_idx ON qbase.bank_nodes USING btree (bank_id, parent_id, rank);

CREATE INDEX questions_type_idx ON qbase.questions USING btree (TYPE);

CREATE POLICY "bank authors can delete nodes" ON "qbase"."bank_nodes"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_nodes.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert nodes" ON "qbase"."bank_nodes"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_nodes.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update nodes" ON "qbase"."bank_nodes"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_nodes.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))))
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_nodes.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank nodes follow bank visibility" ON "qbase"."bank_nodes"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE
    ((b.id = bank_nodes.bank_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

CREATE POLICY "bank authors can delete folders" ON "qbase"."folders"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = folders.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert folders" ON "qbase"."folders"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = folders.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update folders" ON "qbase"."folders"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = folders.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "folders follow bank visibility" ON "qbase"."folders"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((n.id = folders.node_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

CREATE POLICY "bank authors can delete mcq questions" ON "qbase"."mcq_questions"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = mcq_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert mcq questions" ON "qbase"."mcq_questions"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = mcq_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update mcq questions" ON "qbase"."mcq_questions"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = mcq_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "mcq questions follow bank visibility" ON "qbase"."mcq_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((q.node_id = mcq_questions.question_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

CREATE POLICY "bank authors can delete questions" ON "qbase"."questions"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = questions.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert questions" ON "qbase"."questions"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = questions.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update questions" ON "qbase"."questions"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((n.id = questions.node_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "questions follow bank visibility" ON "qbase"."questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.bank_nodes n
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((n.id = questions.node_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

GRANT SELECT ON TABLE "qbase"."bank_nodes" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."bank_nodes" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."bank_nodes" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_nodes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_nodes" TO "service_role";

GRANT SELECT ON TABLE "qbase"."folders" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."folders" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."folders" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."folders" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."folders" TO "service_role";

GRANT SELECT ON TABLE "qbase"."mcq_questions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."mcq_questions" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."mcq_questions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."mcq_questions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."mcq_questions" TO "service_role";

GRANT SELECT ON TABLE "qbase"."questions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."questions" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."questions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."questions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."questions" TO "service_role";
