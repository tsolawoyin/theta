create table "qbase"."short_answer_questions" (
  "question_id" uuid primary key,
  "acceptable_answers" text[] not null,
  constraint "short_answer_questions_acceptable_answers_check"
    check (cardinality("acceptable_answers") >= 1)
);

alter table "qbase"."short_answer_questions" add constraint "short_answer_questions_question_id_fkey"
  foreign key ("question_id") references "qbase"."questions" ("node_id") on delete cascade;

grant select on "qbase"."short_answer_questions" to anon, authenticated;
grant insert, update, delete on "qbase"."short_answer_questions" to authenticated;
grant all on "qbase"."short_answer_questions" to service_role;

alter table "qbase"."short_answer_questions" enable row level security;

create policy "short answer questions follow bank visibility"
  on "qbase"."short_answer_questions" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      where "q"."node_id" = "short_answer_questions"."question_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert short answer questions"
  on "qbase"."short_answer_questions" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "short_answer_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update short answer questions"
  on "qbase"."short_answer_questions" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "short_answer_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete short answer questions"
  on "qbase"."short_answer_questions" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "short_answer_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
