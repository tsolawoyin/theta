-- Per-user practice allowlist. A user chooses which banks appear on
-- /session/new; membership is a UX filter, while qbase.can_read_bank remains
-- the actual permission check during reads and session creation.

create table "public"."user_practice_banks" (
  "user_id" uuid not null,
  "bank_id" uuid not null,
  "position" integer not null default 0,
  "created_at" timestamp with time zone not null default now(),
  constraint "user_practice_banks_pkey" primary key ("user_id", "bank_id")
);

alter table "public"."user_practice_banks"
  add constraint "user_practice_banks_user_id_fkey"
  foreign key ("user_id") references "public"."users" ("id") on delete cascade;

alter table "public"."user_practice_banks"
  add constraint "user_practice_banks_bank_id_fkey"
  foreign key ("bank_id") references "qbase"."banks" ("id") on delete cascade;

create index "user_practice_banks_user_id_position_idx"
  on "public"."user_practice_banks" ("user_id", "position", "created_at");

grant select, insert, update, delete
  on "public"."user_practice_banks" to authenticated;
grant all on "public"."user_practice_banks" to service_role;

alter table "public"."user_practice_banks" enable row level security;

create policy "users can read their practice banks"
  on "public"."user_practice_banks" for select
  to authenticated
  using ("user_id" = (select auth.uid()));

create policy "users can add their practice banks"
  on "public"."user_practice_banks" for insert
  to authenticated
  with check (
    "user_id" = (select auth.uid())
    and qbase.can_read_bank("bank_id")
  );

create policy "users can update their practice banks"
  on "public"."user_practice_banks" for update
  to authenticated
  using ("user_id" = (select auth.uid()))
  with check ("user_id" = (select auth.uid()));

create policy "users can remove their practice banks"
  on "public"."user_practice_banks" for delete
  to authenticated
  using ("user_id" = (select auth.uid()));
