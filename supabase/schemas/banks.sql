create type "qbase"."bank_visibility" as enum ('public', 'private', 'unlisted');

create table "qbase"."banks" (
  "id" uuid primary key default gen_random_uuid(),
  "author_id" uuid not null,
  "title" text not null,
  "description" text not null default '',
  "visibility" "qbase"."bank_visibility" not null default 'private',
  "revision" integer not null default 1 check ("revision" >= 0),
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now()
);

alter table "qbase"."banks" add constraint "banks_author_id_fkey"
  foreign key ("author_id") references "public"."users" ("id") on delete cascade;

grant usage on schema "qbase" to anon, authenticated, service_role;

grant select on all tables in schema "qbase" to anon, authenticated;
grant insert, update, delete on all tables in schema "qbase" to authenticated;
grant all on all tables in schema "qbase" to service_role;

alter default privileges in schema "qbase"
  grant select on tables to anon, authenticated;

alter default privileges in schema "qbase"
  grant insert, update, delete on tables to authenticated;

alter default privileges in schema "qbase"
  grant all on tables to service_role;

alter table "qbase"."banks" enable row level security;

create policy "public banks are readable by everyone"
  on "qbase"."banks" for select
  to anon, authenticated
  using ("visibility" = 'public');

create policy "authors can read their banks"
  on "qbase"."banks" for select
  to authenticated
  using ("author_id" = (select auth.uid()));

create policy "shared banks are readable by recipients"
  on "qbase"."banks" for select
  to authenticated
  using (qbase.can_read_bank("id"));

create policy "authors can insert their banks"
  on "qbase"."banks" for insert
  to authenticated
  with check ("author_id" = (select auth.uid()));

create policy "authors can update their banks"
  on "qbase"."banks" for update
  to authenticated
  using ("author_id" = (select auth.uid()))
  with check ("author_id" = (select auth.uid()));

create policy "authors can delete their banks"
  on "qbase"."banks" for delete
  to authenticated
  using ("author_id" = (select auth.uid()));
