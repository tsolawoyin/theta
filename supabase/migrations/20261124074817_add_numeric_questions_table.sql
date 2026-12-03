CREATE TABLE "qbase"."numeric_questions" (
  "question_id"   uuid             NOT NULL,
  "correct_value" double precision NOT NULL,
  "tolerance"     double precision NOT NULL DEFAULT 0,
  CONSTRAINT "numeric_questions_pkey" PRIMARY KEY (question_id),
  CONSTRAINT "numeric_questions_tolerance_check" CHECK ((tolerance >= (0)::double precision))
);

ALTER TABLE "qbase"."numeric_questions"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "qbase"."numeric_questions"
  ADD CONSTRAINT "numeric_questions_question_id_fkey" FOREIGN KEY (question_id) REFERENCES qbase.questions(node_id) ON DELETE CASCADE;

CREATE POLICY "bank authors can delete numeric questions" ON "qbase"."numeric_questions"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = numeric_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert numeric questions" ON "qbase"."numeric_questions"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = numeric_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update numeric questions" ON "qbase"."numeric_questions"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = numeric_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "numeric questions follow bank visibility" ON "qbase"."numeric_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((q.node_id = numeric_questions.question_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

GRANT SELECT ON TABLE "qbase"."numeric_questions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."numeric_questions" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."numeric_questions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."numeric_questions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."numeric_questions" TO "service_role";
