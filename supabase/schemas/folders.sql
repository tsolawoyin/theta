create table "qbase"."folders" (
  "node_id" uuid primary key,
  "title" text not null
);

alter table "qbase"."folders" add constraint "folders_node_id_fkey"
  foreign key ("node_id") references "qbase"."bank_nodes" ("id") on delete cascade;

grant select on "qbase"."folders" to anon, authenticated;
grant insert, update, delete on "qbase"."folders" to authenticated;
grant all on "qbase"."folders" to service_role;

alter table "qbase"."folders" enable row level security;

create policy "folders follow bank visibility"
  on "qbase"."folders" for select
  to anon, authenticated
  using (
    exists (
      select 1
      from "qbase"."bank_nodes" "n"
      where "n"."id" = "folders"."node_id"
        and qbase.can_read_bank("n"."bank_id")
    )
  );

create policy "bank authors can insert folders"
  on "qbase"."folders" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "folders"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update folders"
  on "qbase"."folders" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "folders"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete folders"
  on "qbase"."folders" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."bank_nodes" "n"
      join "qbase"."banks" "b" on "b"."id" = "n"."bank_id"
      where "n"."id" = "folders"."node_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
