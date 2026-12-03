CREATE TABLE "qbase"."short_answer_questions" (
  "question_id"        uuid   NOT NULL,
  "acceptable_answers" text[] NOT NULL,
  CONSTRAINT "short_answer_questions_acceptable_answers_check" CHECK ((cardinality(acceptable_answers) >= 1)),
  CONSTRAINT "short_answer_questions_pkey" PRIMARY KEY (question_id)
);

ALTER TABLE "qbase"."short_answer_questions"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "qbase"."short_answer_questions"
  ADD CONSTRAINT "short_answer_questions_question_id_fkey" FOREIGN KEY (question_id) REFERENCES qbase.questions(node_id) ON DELETE CASCADE;

CREATE POLICY "bank authors can delete short answer questions" ON "qbase"."short_answer_questions"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = short_answer_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert short answer questions" ON "qbase"."short_answer_questions"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = short_answer_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update short answer questions" ON "qbase"."short_answer_questions"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = short_answer_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "short answer questions follow bank visibility" ON "qbase"."short_answer_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((q.node_id = short_answer_questions.question_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

GRANT SELECT ON TABLE "qbase"."short_answer_questions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."short_answer_questions" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."short_answer_questions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."short_answer_questions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."short_answer_questions" TO "service_role";
