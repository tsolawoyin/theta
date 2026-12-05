-- Returns the ancestor path from root to the given node (inclusive), so the
-- client can resolve breadcrumbs for a deep-linked folder without loading the
-- whole bank. RLS on bank_nodes/folders applies (security invoker).
create or replace function qbase.get_bank_node_path(
  p_bank_id uuid,
  p_node_id uuid
)
returns table (
  id uuid,
  parent_id uuid,
  rank text,
  kind qbase.bank_node_kind,
  folder_title text
)
language sql
stable
as $$
  with recursive path as (
    select
      n.id,
      n.parent_id,
      n.rank,
      n.kind,
      f.title as folder_title,
      1 as depth
    from qbase.bank_nodes n
    left join qbase.folders f on f.node_id = n.id
    where n.bank_id = p_bank_id
      and n.id = p_node_id

    union all

    select
      n.id,
      n.parent_id,
      n.rank,
      n.kind,
      f.title as folder_title,
      p.depth + 1
    from qbase.bank_nodes n
    left join qbase.folders f on f.node_id = n.id
    join path p on n.id = p.parent_id
    where n.bank_id = p_bank_id
  )
  select path.id, path.parent_id, path.rank, path.kind, path.folder_title
  from path
  order by path.depth desc;
$$;

grant execute on function qbase.get_bank_node_path(uuid, uuid) to anon, authenticated;
grant execute on function qbase.get_bank_node_path(uuid, uuid) to service_role;
