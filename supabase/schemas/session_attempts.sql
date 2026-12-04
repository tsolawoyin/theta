create table "session"."attempts" (
  "id" uuid primary key default gen_random_uuid(),
  "user_id" uuid not null references "public"."users" ("id") on delete cascade,
  "session_id" uuid not null references "session"."sessions" ("id") on delete cascade,
  "exam_id" uuid not null references "session"."session_exams" ("id") on delete cascade,
  "question_id" uuid not null,
  "question_version" integer not null default 1,
  "question_type" "qbase"."question_type" not null,
  "session_mode" "session"."session_mode" not null,
  "immediate_feedback" boolean not null default false,
  "presented_at" timestamptz,
  "submitted_at" timestamptz,
  "first_answered_at" timestamptz,
  "last_interacted_at" timestamptz,
  "flagged" boolean not null default false,
  "answer" jsonb not null default '{}'::jsonb,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "attempts_question_version_positive" check ("question_version" > 0),
  constraint "attempts_unique_question" unique ("session_id", "exam_id", "question_id")
);

create index "attempts_session_id_idx"
  on "session"."attempts" ("session_id");

create index "attempts_user_id_question_id_idx"
  on "session"."attempts" ("user_id", "question_id");

create index "attempts_session_id_submitted_at_idx"
  on "session"."attempts" ("session_id", "submitted_at");

alter table "session"."attempts" enable row level security;

create policy "users can read their attempts"
  on "session"."attempts" for select
  to authenticated
  using ("user_id" = (select auth.uid()));

create policy "users can insert their attempts"
  on "session"."attempts" for insert
  to authenticated
  with check ("user_id" = (select auth.uid()));

create policy "users can update their attempts"
  on "session"."attempts" for update
  to authenticated
  using ("user_id" = (select auth.uid()))
  with check ("user_id" = (select auth.uid()));

create policy "users can delete their attempts"
  on "session"."attempts" for delete
  to authenticated
  using ("user_id" = (select auth.uid()));
