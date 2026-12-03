create type "qbase"."question_type" as enum (
  'choice',
  'true_false',
  'short_answer',
  'numeric'
);

create table "qbase"."questions" (
  "node_id" uuid primary key,
  "type" "qbase"."question_type" not null,
  "body" text not null,
  "explanation" text
);

alter table "qbase"."questions" add constraint "questions_node_id_fkey"
  foreign key ("node_id") references "qbase"."bank_nodes" ("id") on delete cascade;

create index "questions_type_idx" on "qbase"."questions" ("type");

grant select on "qbase"."questions" to anon, authenticated;
grant insert, update, delete on "qbase"."questions" to authenticated;
grant all on "qbase"."questions" to service_role;

alter table "qbase"."questions" enable row level security;

create policy "questions follow bank visibility"
  on "qbase"."questions" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."bank_nodes" "n"
      where "n"."id" = "questions"."node_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert questions"
  on "qbase"."questions" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "questions"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update questions"
  on "qbase"."questions" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "questions"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete questions"
  on "qbase"."questions" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "questions"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
