create table "qbase"."bank_tags" (
  "bank_id" uuid not null,
  "tag_id" uuid not null,
  "created_at" timestamptz not null default now(),
  primary key ("bank_id", "tag_id")
);

alter table "qbase"."bank_tags" add constraint "bank_tags_bank_id_fkey"
  foreign key ("bank_id") references "qbase"."banks" ("id") on delete cascade;

alter table "qbase"."bank_tags" add constraint "bank_tags_tag_id_fkey"
  foreign key ("tag_id") references "qbase"."tags" ("id") on delete cascade;

grant select on "qbase"."bank_tags" to anon, authenticated;
grant insert, update, delete on "qbase"."bank_tags" to authenticated;
grant all on "qbase"."bank_tags" to service_role;

alter table "qbase"."bank_tags" enable row level security;

create policy "bank tags follow bank visibility"
  on "qbase"."bank_tags" for select
  to anon, authenticated
  using (qbase.can_read_bank("bank_tags"."bank_id"));

create policy "bank authors can attach tags"
  on "qbase"."bank_tags" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_tags"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can remove tags"
  on "qbase"."bank_tags" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_tags"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
