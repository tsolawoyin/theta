-- One network call for /session/new: returns the signed-in user's allowlisted,
-- readable banks with their folder tree and question counts. Question bodies
-- and options are intentionally not part of this payload.

create or replace function qbase.list_practice_banks()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with recursive allowed as (
    select
      b.id,
      b.title,
      upb.position,
      upb.created_at as added_at
    from public.user_practice_banks upb
    join qbase.banks b on b.id = upb.bank_id
    where upb.user_id = (select auth.uid())
      and qbase.can_read_bank(b.id)
  ),
  allowed_nodes as (
    select n.id, n.bank_id, n.parent_id, n.rank, n.kind
    from qbase.bank_nodes n
    join allowed a on a.id = n.bank_id
  ),
  folder_tree as (
    select n.id as folder_id, n.id as descendant_id
    from allowed_nodes n
    where n.kind = 'folder'
    union
    select ft.folder_id, child.id
    from folder_tree ft
    join allowed_nodes child on child.parent_id = ft.descendant_id
  ),
  folder_counts as (
    select ft.folder_id, count(*)::integer as question_count
    from folder_tree ft
    join allowed_nodes q on q.id = ft.descendant_id and q.kind = 'question'
    group by ft.folder_id
  ),
  bank_counts as (
    select
      n.bank_id,
      count(*) filter (where n.kind = 'question')::integer as question_count,
      count(*) filter (
        where n.kind = 'question' and n.parent_id is null
      )::integer as root_question_count
    from allowed_nodes n
    group by n.bank_id
  ),
  folder_rows as (
    select
      n.bank_id,
      n.rank as sort_rank,
      n.id as sort_id,
      jsonb_build_object(
        'id', n.id,
        'parentId', n.parent_id,
        'rank', n.rank,
        'title', f.title,
        'questionCount', coalesce(fc.question_count, 0)
      ) as folder
    from allowed_nodes n
    join qbase.folders f on f.node_id = n.id
    left join folder_counts fc on fc.folder_id = n.id
    where n.kind = 'folder'
  ),
  bank_folders as (
    select
      fr.bank_id,
      jsonb_agg(fr.folder order by fr.sort_rank, fr.sort_id) as folders
    from folder_rows fr
    group by fr.bank_id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'questionCount', coalesce(bc.question_count, 0),
        'rootQuestionCount', coalesce(bc.root_question_count, 0),
        'folders', coalesce(bf.folders, '[]'::jsonb)
      )
      order by a.position, a.added_at
    ),
    '[]'::jsonb
  )
  from allowed a
  left join bank_counts bc on bc.bank_id = a.id
  left join bank_folders bf on bf.bank_id = a.id;
$$;

revoke all on function qbase.list_practice_banks() from public;
grant execute on function qbase.list_practice_banks()
  to authenticated, service_role;
