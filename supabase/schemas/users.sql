create table "users" (
  "id" uuid primary key references "auth"."users" ("id") on delete cascade,
  "email" text not null unique,
  "username" text not null unique
);

alter table "public"."users" enable row level security;

create policy "users can read their own profile"
  on "public"."users" for select
  to authenticated
  using ("id" = (select auth.uid()));

create policy "users can insert their own profile"
  on "public"."users" for insert
  to authenticated
  with check ("id" = (select auth.uid()));

create policy "users can update their own profile"
  on "public"."users" for update
  to authenticated
  using ("id" = (select auth.uid()))
  with check ("id" = (select auth.uid()));
