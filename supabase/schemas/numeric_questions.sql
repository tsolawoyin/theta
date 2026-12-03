create table "qbase"."numeric_questions" (
  "question_id" uuid primary key,
  "correct_value" double precision not null,
  "tolerance" double precision not null default 0,
  constraint "numeric_questions_tolerance_check" check ("tolerance" >= 0)
);

alter table "qbase"."numeric_questions" add constraint "numeric_questions_question_id_fkey"
  foreign key ("question_id") references "qbase"."questions" ("node_id") on delete cascade;

grant select on "qbase"."numeric_questions" to anon, authenticated;
grant insert, update, delete on "qbase"."numeric_questions" to authenticated;
grant all on "qbase"."numeric_questions" to service_role;

alter table "qbase"."numeric_questions" enable row level security;

create policy "numeric questions follow bank visibility"
  on "qbase"."numeric_questions" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      where "q"."node_id" = "numeric_questions"."question_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert numeric questions"
  on "qbase"."numeric_questions" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "numeric_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update numeric questions"
  on "qbase"."numeric_questions" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "numeric_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete numeric questions"
  on "qbase"."numeric_questions" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "numeric_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
