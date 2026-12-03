-- Read-only grants for private banks. The bank row keeps its own visibility;
-- a share row is a per-user exception that lets the recipient read the bank
-- and all of its child rows. Shares never grant write access.

-- SECURITY DEFINER is what keeps this safe from RLS recursion: policies on
-- banks, on bank_shares and on the child tables all call it, and inside it
-- RLS is bypassed. An empty search_path keeps lookups fully qualified.
-- plpgsql lets this be created before the tables it reads exist, which breaks
-- the otherwise circular dependency between banks.sql and this file.
create or replace function "qbase"."can_read_bank"(p_bank_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return public.has_role('admin') or exists (
    select 1
    from "qbase"."banks" "b"
    where "b"."id" = p_bank_id
      and (
        "b"."visibility" = 'public'
        or "b"."author_id" = (select auth.uid())
        or exists (
          select 1
          from "qbase"."bank_shares" "s"
          where "s"."bank_id" = "b"."id"
            and "s"."user_id" = (select auth.uid())
        )
      )
  );
end;
$$;

revoke all on function "qbase"."can_read_bank"(uuid) from public;
grant execute on function "qbase"."can_read_bank"(uuid)
  to anon, authenticated, service_role;

create table "qbase"."bank_shares" (
  "bank_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamptz not null default now(),
  primary key ("bank_id", "user_id")
);

alter table "qbase"."bank_shares" add constraint "bank_shares_bank_id_fkey"
  foreign key ("bank_id") references "qbase"."banks" ("id") on delete cascade;

alter table "qbase"."bank_shares" add constraint "bank_shares_user_id_fkey"
  foreign key ("user_id") references "public"."users" ("id") on delete cascade;

create index "bank_shares_user_id_idx" on "qbase"."bank_shares" ("user_id");

grant select on "qbase"."bank_shares" to anon, authenticated;
grant insert, update, delete on "qbase"."bank_shares" to authenticated;
grant all on "qbase"."bank_shares" to service_role;

alter table "qbase"."bank_shares" enable row level security;

create policy "bank shares are readable by the author, recipient, and admins"
  on "qbase"."bank_shares" for select
  to authenticated
  using (
    "user_id" = (select auth.uid())
    or public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_shares"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can share their banks"
  on "qbase"."bank_shares" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_shares"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can revoke shares"
  on "qbase"."bank_shares" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_shares"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
