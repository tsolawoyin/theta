CREATE TABLE "qbase"."multiple_response_questions" (
  "question_id"     uuid      NOT NULL,
  "options"         text[]    NOT NULL,
  "correct_indices" integer[] NOT NULL,
  CONSTRAINT "multiple_response_questions_correct_indices_check" CHECK ((cardinality(correct_indices) >= 1)),
  CONSTRAINT "multiple_response_questions_options_check" CHECK ((cardinality(options) >= 2)),
  CONSTRAINT "multiple_response_questions_pkey" PRIMARY KEY (question_id)
);

ALTER TABLE "qbase"."multiple_response_questions"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "qbase"."multiple_response_questions"
  ADD CONSTRAINT "multiple_response_questions_question_id_fkey" FOREIGN KEY (question_id) REFERENCES qbase.questions(node_id) ON DELETE CASCADE;

CREATE POLICY "bank authors can delete multiple response questions" ON "qbase"."multiple_response_questions"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = multiple_response_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can insert multiple response questions" ON "qbase"."multiple_response_questions"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = multiple_response_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can update multiple response questions" ON "qbase"."multiple_response_questions"
  FOR UPDATE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE ((q.node_id = multiple_response_questions.question_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "multiple response questions follow bank visibility" ON "qbase"."multiple_response_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM ((qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
     JOIN qbase.banks b ON ((b.id = n.bank_id)))
  WHERE
    ((q.node_id = multiple_response_questions.question_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

GRANT SELECT ON TABLE "qbase"."multiple_response_questions" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."multiple_response_questions" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."multiple_response_questions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."multiple_response_questions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."multiple_response_questions" TO "service_role";
