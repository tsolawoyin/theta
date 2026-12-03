create type "qbase"."selection_mode" as enum ('one', 'any');

create table "qbase"."choice_questions" (
  "question_id" uuid primary key,
  "options" text[] not null,
  "correct_indices" integer[] not null,
  "selection_mode" "qbase"."selection_mode" not null,
  constraint "choice_questions_options_check" check (cardinality("options") >= 2)
);

alter table "qbase"."choice_questions" add constraint "choice_questions_question_id_fkey"
  foreign key ("question_id") references "qbase"."questions" ("node_id") on delete cascade;

grant select on "qbase"."choice_questions" to anon, authenticated;
grant insert, update, delete on "qbase"."choice_questions" to authenticated;
grant all on "qbase"."choice_questions" to service_role;

alter table "qbase"."choice_questions" enable row level security;

create policy "choice questions follow bank visibility"
  on "qbase"."choice_questions" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      where "q"."node_id" = "choice_questions"."question_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert choice questions"
  on "qbase"."choice_questions" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "choice_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update choice questions"
  on "qbase"."choice_questions" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "choice_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete choice questions"
  on "qbase"."choice_questions" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."questions" "q"
      join "qbase"."bank_nodes" "n" on "n"."id" = "q"."node_id"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "q"."node_id" = "choice_questions"."question_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
