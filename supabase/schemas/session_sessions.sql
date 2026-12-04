create type "session"."session_mode" as enum ('study', 'exam');

create table "session"."sessions" (
  "id" uuid primary key default gen_random_uuid(),
  "user_id" uuid not null references "public"."users" ("id") on delete cascade,
  "mode" "session"."session_mode" not null,
  "immediate_feedback" boolean not null default false,
  "duration_seconds" integer,
  "current_exam_id" uuid,
  "created_at" timestamptz not null default now(),
  "submitted_at" timestamptz,
  "updated_at" timestamptz not null default now(),
  constraint "sessions_study_untimed" check (
    "mode" <> 'study' or "duration_seconds" is null
  ),
  constraint "sessions_exam_timed" check (
    "mode" <> 'exam' or "duration_seconds" is not null
  ),
  constraint "sessions_duration_non_negative" check (
    "duration_seconds" is null or "duration_seconds" >= 0
  )
);

create index "sessions_user_id_updated_at_idx"
  on "session"."sessions" ("user_id", "updated_at" desc);

alter table "session"."sessions" enable row level security;

create policy "users can read their sessions"
  on "session"."sessions" for select
  to authenticated
  using ("user_id" = (select auth.uid()));

create policy "users can insert their sessions"
  on "session"."sessions" for insert
  to authenticated
  with check ("user_id" = (select auth.uid()));

create policy "users can update their sessions"
  on "session"."sessions" for update
  to authenticated
  using ("user_id" = (select auth.uid()))
  with check ("user_id" = (select auth.uid()));

create policy "users can delete their sessions"
  on "session"."sessions" for delete
  to authenticated
  using ("user_id" = (select auth.uid()));
