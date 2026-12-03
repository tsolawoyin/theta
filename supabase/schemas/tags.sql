create table "qbase"."tags" (
  "id" uuid primary key default gen_random_uuid(),
  "name" text not null unique,
  "slug" text not null unique,
  "created_at" timestamptz not null default now()
);

grant select on "qbase"."tags" to anon, authenticated;
grant insert, update, delete on "qbase"."tags" to authenticated;
grant all on "qbase"."tags" to service_role;

alter table "qbase"."tags" enable row level security;

create policy "tags are readable by everyone"
  on "qbase"."tags" for select
  to anon, authenticated
  using (true);

create policy "authenticated users can insert tags"
  on "qbase"."tags" for insert
  to authenticated
  with check (true);

create policy "admins can update tags"
  on "qbase"."tags" for update
  to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "admins can delete tags"
  on "qbase"."tags" for delete
  to authenticated
  using (public.has_role('admin'));
