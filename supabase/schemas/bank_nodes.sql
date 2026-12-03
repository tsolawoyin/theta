create type "qbase"."bank_node_kind" as enum ('folder', 'question');

create table "qbase"."bank_nodes" (
  "id" uuid primary key default gen_random_uuid(),
  "bank_id" uuid not null,
  "parent_id" uuid,
  "rank" text not null default 'a0',
  "kind" "qbase"."bank_node_kind" not null,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  unique ("id", "bank_id")
);

alter table "qbase"."bank_nodes" add constraint "bank_nodes_bank_id_fkey"
  foreign key ("bank_id") references "qbase"."banks" ("id") on delete cascade;

-- Composite FK keeps a node's parent inside the same bank.
-- A null parent_id skips the constraint (MATCH SIMPLE), which is what we want
-- for root-level nodes.
alter table "qbase"."bank_nodes" add constraint "bank_nodes_parent_id_fkey"
  foreign key ("parent_id", "bank_id")
  references "qbase"."bank_nodes" ("id", "bank_id") on delete cascade;

create index "bank_nodes_bank_id_parent_id_rank_idx"
  on "qbase"."bank_nodes" ("bank_id", "parent_id", "rank");

grant select on "qbase"."bank_nodes" to anon, authenticated;
grant insert, update, delete on "qbase"."bank_nodes" to authenticated;
grant all on "qbase"."bank_nodes" to service_role;

alter table "qbase"."bank_nodes" enable row level security;

create policy "bank nodes follow bank visibility"
  on "qbase"."bank_nodes" for select
  to anon, authenticated
  using (qbase.can_read_bank("bank_nodes"."bank_id"));

create policy "bank authors can insert nodes"
  on "qbase"."bank_nodes" for insert
  to authenticated
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_nodes"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can update nodes"
  on "qbase"."bank_nodes" for update
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_nodes"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  )
  with check (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_nodes"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );

create policy "bank authors can delete nodes"
  on "qbase"."bank_nodes" for delete
  to authenticated
  using (
    public.has_role('admin')
    or exists (
      select 1
      from "qbase"."banks" "b"
      where "b"."id" = "bank_nodes"."bank_id"
        and "b"."author_id" = (select auth.uid())
    )
  );
