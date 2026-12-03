-- Atomic whole-tree bank save.
--
-- The client sends the full node set for the bank. Nodes missing from the
-- payload are deleted (cascades clear folders/questions/subtypes). A revision
-- guard prevents a stale client from overwriting newer work.
--
-- SECURITY DEFINER avoids re-running every table's RLS policy for each of the
-- thousands of rows in a large bank. Authorization is checked explicitly once
-- below, before any node is written, so this stays limited to the bank author
-- (or an admin).

create or replace function qbase.save_bank(
  p_bank_id uuid,
  p_expected_revision integer,
  p_title text,
  p_description text,
  p_visibility qbase.bank_visibility,
  p_tag_ids uuid[],
  p_nodes jsonb
) returns qbase.banks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bank qbase.banks;
begin
  if p_title is null or btrim(p_title) = '' then
    raise exception 'bank title is required' using errcode = '22023';
  end if;

  -- Optimistic-concurrency update for an existing bank. If no row matches,
  -- this is either a brand-new bank or a stale/unauthorized client. We try an
  -- insert; a primary-key collision means the bank exists but the guarded
  -- update did not match, which we surface as a stale/unauthorized error.
  update qbase.banks b
  set title = btrim(p_title),
      description = coalesce(p_description, ''),
      visibility = coalesce(p_visibility, 'private'::qbase.bank_visibility),
      revision = b.revision + 1,
      updated_at = now()
  where b.id = p_bank_id
    and b.revision = p_expected_revision
    and (b.author_id = (select auth.uid()) or public.has_role('admin'))
  returning b.* into v_bank;

  if not found then
    begin
      insert into qbase.banks (
        id, author_id, title, description, visibility,
        revision, created_at, updated_at
      )
      values (
        p_bank_id,
        (select auth.uid()),
        btrim(p_title),
        coalesce(p_description, ''),
        coalesce(p_visibility, 'private'::qbase.bank_visibility),
        1,
        now(),
        now()
      )
      returning * into v_bank;
    exception when unique_violation then
      raise exception 'bank not found, stale revision, or not authorized'
        using errcode = '40001';
    end;
  end if;

  -- SECURITY DEFINER bypasses the row policies that would otherwise run once
  -- per inserted/updated/deleted row. Re-check the same authorization here so
  -- only the author (or an admin) can reach the node writes below.
  if not (v_bank.author_id = (select auth.uid()) or public.has_role('admin')) then
    raise exception 'bank not found, stale revision, or not authorized'
      using errcode = '40001';
  end if;

  drop table if exists _incoming_nodes;

  create temp table _incoming_nodes on commit drop as
  select
    (t.node->>'id')::uuid as id,
    nullif(t.node->>'parent_id', '')::uuid as parent_id,
    coalesce(nullif(t.node->>'rank', ''), 'a0') as rank,
    (t.node->>'kind')::qbase.bank_node_kind as kind,
    nullif(btrim(t.node->>'folder_title'), '') as folder_title,
    nullif(t.node->>'question_type', '')::qbase.question_type as question_type,
    nullif(btrim(t.node->>'body'), '') as body,
    nullif(t.node->>'explanation', '') as explanation,
    case
      when jsonb_typeof(t.node->'options') = 'array'
      then array(select jsonb_array_elements_text(t.node->'options'))
      else null::text[]
    end as options,
    (t.node->>'is_true')::boolean as is_true,
    (t.node->>'selection_mode')::qbase.selection_mode as selection_mode,
    case
      when jsonb_typeof(t.node->'correct_indices') = 'array'
      then array(
        select x.value::integer
        from jsonb_array_elements_text(t.node->'correct_indices') as x(value)
      )
      else null::integer[]
    end as correct_indices,
    case
      when jsonb_typeof(t.node->'acceptable_answers') = 'array'
      then array(select jsonb_array_elements_text(t.node->'acceptable_answers'))
      else null::text[]
    end as acceptable_answers,
    (t.node->>'correct_value')::double precision as correct_value,
    coalesce((t.node->>'tolerance')::double precision, 0) as tolerance
  from jsonb_array_elements(coalesce(p_nodes, '[]'::jsonb)) as t(node);

  if exists (select 1 from _incoming_nodes where id is null or kind is null) then
    raise exception 'every node needs an id and kind' using errcode = '22023';
  end if;

  if exists (
    select 1 from qbase.bank_nodes n
    join _incoming_nodes i on i.id = n.id
    where n.bank_id <> p_bank_id
  ) then
    raise exception 'node id belongs to another bank' using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where kind = 'folder' and folder_title is null
  ) then
    raise exception 'folder nodes need a title' using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where kind = 'question' and (question_type is null or body is null)
  ) then
    raise exception 'question nodes need a type and body' using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'choice'
      and (
        options is null
        or cardinality(options) < 2
        or selection_mode is null
        or correct_indices is null
        or (selection_mode = 'one' and cardinality(correct_indices) <> 1)
      )
  ) then
    raise exception 'choice questions need options, a selection mode, and a valid answer key'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'true_false' and is_true is null
  ) then
    raise exception 'true/false questions need an is_true value'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes i
    where i.question_type = 'choice'
      and exists (
        select 1
        from unnest(i.correct_indices) as x(idx)
        where x.idx < 0 or x.idx >= cardinality(i.options)
      )
  ) then
    raise exception 'choice correct indices must point to an option'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'short_answer'
      and (acceptable_answers is null or cardinality(acceptable_answers) < 1)
  ) then
    raise exception 'short answer questions need acceptable answers'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'numeric'
      and (correct_value is null or tolerance < 0)
  ) then
    raise exception 'numeric questions need a correct value and a non-negative tolerance'
      using errcode = '22023';
  end if;

  -- Reconcile deletions. Cascades clear folder/question/subtype rows.
  delete from qbase.bank_nodes n
  where n.bank_id = p_bank_id
    and not exists (select 1 from _incoming_nodes i where i.id = n.id);

  -- Pass 1: insert/update all nodes with no parent, so every row exists before
  -- parent ids are wired. This avoids FK ordering problems for deep trees.
  insert into qbase.bank_nodes (id, bank_id, parent_id, rank, kind, updated_at)
  select i.id, p_bank_id, null, i.rank, i.kind, now()
  from _incoming_nodes i
  on conflict (id) do update set
    rank = excluded.rank,
    kind = excluded.kind,
    updated_at = excluded.updated_at;

  -- Pass 2: wire parents once every node exists.
  update qbase.bank_nodes n
  set parent_id = i.parent_id
  from _incoming_nodes i
  where n.id = i.id and n.bank_id = p_bank_id;

  insert into qbase.folders (node_id, title)
  select i.id, i.folder_title
  from _incoming_nodes i
  where i.kind = 'folder'
  on conflict (node_id) do update set title = excluded.title;

  delete from qbase.folders f
  using qbase.bank_nodes n
  where f.node_id = n.id
    and n.bank_id = p_bank_id
    and n.kind <> 'folder';

  insert into qbase.questions (node_id, type, body, explanation)
  select i.id, i.question_type, i.body, i.explanation
  from _incoming_nodes i
  where i.kind = 'question'
  on conflict (node_id) do update set
    type = excluded.type,
    body = excluded.body,
    explanation = excluded.explanation;

  delete from qbase.questions q
  using qbase.bank_nodes n
  where q.node_id = n.id
    and n.bank_id = p_bank_id
    and n.kind <> 'question';

  insert into qbase.true_false_questions (question_id, is_true)
  select i.id, i.is_true
  from _incoming_nodes i
  where i.question_type = 'true_false'
  on conflict (question_id) do update set is_true = excluded.is_true;

  delete from qbase.true_false_questions tf
  using qbase.questions q
  join qbase.bank_nodes n on n.id = q.node_id
  where tf.question_id = q.node_id
    and n.bank_id = p_bank_id
    and q.type <> 'true_false';

  insert into qbase.choice_questions (question_id, options, correct_indices, selection_mode)
  select i.id, i.options, i.correct_indices, i.selection_mode
  from _incoming_nodes i
  where i.question_type = 'choice'
  on conflict (question_id) do update set
    options = excluded.options,
    correct_indices = excluded.correct_indices,
    selection_mode = excluded.selection_mode;

  delete from qbase.choice_questions c
  using qbase.questions q
  join qbase.bank_nodes n on n.id = q.node_id
  where c.question_id = q.node_id
    and n.bank_id = p_bank_id
    and q.type <> 'choice';

  insert into qbase.short_answer_questions (question_id, acceptable_answers)
  select i.id, i.acceptable_answers
  from _incoming_nodes i
  where i.question_type = 'short_answer'
  on conflict (question_id) do update set acceptable_answers = excluded.acceptable_answers;

  delete from qbase.short_answer_questions sa
  using qbase.questions q
  join qbase.bank_nodes n on n.id = q.node_id
  where sa.question_id = q.node_id
    and n.bank_id = p_bank_id
    and q.type <> 'short_answer';

  insert into qbase.numeric_questions (question_id, correct_value, tolerance)
  select i.id, i.correct_value, i.tolerance
  from _incoming_nodes i
  where i.question_type = 'numeric'
  on conflict (question_id) do update set
    correct_value = excluded.correct_value,
    tolerance = excluded.tolerance;

  delete from qbase.numeric_questions nq
  using qbase.questions q
  join qbase.bank_nodes n on n.id = q.node_id
  where nq.question_id = q.node_id
    and n.bank_id = p_bank_id
    and q.type <> 'numeric';

  delete from qbase.bank_tags where bank_id = p_bank_id;

  insert into qbase.bank_tags (bank_id, tag_id)
  select p_bank_id, t
  from unnest(coalesce(p_tag_ids, '{}'::uuid[])) as t
  on conflict do nothing;

  return v_bank;
end;
$$;

revoke all on function qbase.save_bank(uuid, integer, text, text, qbase.bank_visibility, uuid[], jsonb) from public;
revoke all on function qbase.save_bank(uuid, integer, text, text, qbase.bank_visibility, uuid[], jsonb) from anon;
grant execute on function qbase.save_bank(uuid, integer, text, text, qbase.bank_visibility, uuid[], jsonb) to authenticated;
grant execute on function qbase.save_bank(uuid, integer, text, text, qbase.bank_visibility, uuid[], jsonb) to service_role;
