create table "qbase"."true_false_questions" (
  "question_id" uuid primary key,
  "is_true" boolean not null
);

alter table "qbase"."true_false_questions" add constraint "true_false_questions_question_id_fkey"
  foreign key ("question_id") references "qbase"."questions" ("node_id") on delete cascade;

grant select on "qbase"."true_false_questions" to anon, authenticated;
grant insert, update, delete on "qbase"."true_false_questions" to authenticated;
grant all on "qbase"."true_false_questions" to service_role;

alter table "qbase"."true_false_questions" enable row level security;

create policy "true false questions follow bank visibility"
  on "qbase"."true_false_questions" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      where "q"."node_id" = "true_false_questions"."question_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert true false questions"
  on "qbase"."true_false_questions" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "true_false_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update true false questions"
  on "qbase"."true_false_questions" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "true_false_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete true false questions"
  on "qbase"."true_false_questions" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "true_false_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
