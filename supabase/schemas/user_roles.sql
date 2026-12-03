create type "public"."user_role" as enum ('admin', 'user');

create table "public"."user_roles" (
  "user_id" uuid primary key references "public"."users" ("id") on delete cascade,
  "role" "public"."user_role" not null default 'user'
);

alter table "public"."user_roles" enable row level security;

revoke all on "public"."user_roles" from anon, authenticated;
grant all on "public"."user_roles" to service_role;

create function "public"."create_user_role"()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into "public"."user_roles" ("user_id", "role")
  values (new."id", 'user')
  on conflict ("user_id") do nothing;

  return new;
end;
$$;

create trigger "users_create_default_role"
after insert on "public"."users"
for each row execute function "public"."create_user_role"();

create function "public"."has_role"(p_role "public"."user_role")
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from "public"."user_roles" "ur"
    where "ur"."user_id" = (select auth.uid())
      and "ur"."role" = p_role
  );
$$;

revoke all on function "public"."has_role"("public"."user_role") from public;
grant execute on function "public"."has_role"("public"."user_role") to anon, authenticated, service_role;
