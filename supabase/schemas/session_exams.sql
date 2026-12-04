create table "session"."session_exams" (
  "id" uuid primary key default gen_random_uuid(),
  "session_id" uuid not null references "session"."sessions" ("id") on delete cascade,
  "name" text not null,
  "question_ids" uuid[] not null default '{}',
  "current_question_id" uuid,
  "position" integer not null default 0,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "session_exams_position_non_negative" check ("position" >= 0)
);

create index "session_exams_session_id_position_idx"
  on "session"."session_exams" ("session_id", "position");

alter table "session"."session_exams" enable row level security;

create policy "users can read their session exams"
  on "session"."session_exams" for select
  to authenticated
  using (
    exists (
      select 1 from "session"."sessions" s
      where s.id = "session"."session_exams"."session_id"
        and s.user_id = (select auth.uid())
    )
  );

create policy "users can insert their session exams"
  on "session"."session_exams" for insert
  to authenticated
  with check (
    exists (
      select 1 from "session"."sessions" s
      where s.id = "session"."session_exams"."session_id"
        and s.user_id = (select auth.uid())
    )
  );

create policy "users can update their session exams"
  on "session"."session_exams" for update
  to authenticated
  using (
    exists (
      select 1 from "session"."sessions" s
      where s.id = "session"."session_exams"."session_id"
        and s.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from "session"."sessions" s
      where s.id = "session"."session_exams"."session_id"
        and s.user_id = (select auth.uid())
    )
  );

create policy "users can delete their session exams"
  on "session"."session_exams" for delete
  to authenticated
  using (
    exists (
      select 1 from "session"."sessions" s
      where s.id = "session"."session_exams"."session_id"
        and s.user_id = (select auth.uid())
    )
  );
