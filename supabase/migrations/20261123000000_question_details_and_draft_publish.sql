-- Support every current question type in one published bank snapshot.
-- Local drafts live in Dexie; Supabase only receives data on explicit Publish.

alter table "qbase"."questions"
  add column if not exists "details" jsonb not null default '{}'::jsonb;

update "qbase"."questions" q
set "details" = jsonb_build_object(
  'options', m."options",
  'correct_index', m."correct_index"
)
from "qbase"."mcq_questions" m
where m."question_id" = q."node_id"
  and q."details" = '{}'::jsonb;

-- The compound true/false model was removed from the app. Map any stale rows
-- to MCQ before narrowing the enum so the migration cannot fail.
update "qbase"."questions"
set "type" = 'mcq'
where "type"::text = 'compound_true_false';

-- The RPC signature depends on the enum type, so drop it before rebuilding
-- the enum without the removed value.
drop function if exists qbase.save_bank(
  uuid, integer, text, text, qbase.bank_visibility, uuid[], jsonb
);

alter table "qbase"."questions"
  alter column "type" type text using "type"::text;

drop type if exists "qbase"."question_type";

create type "qbase"."question_type" as enum (
  'mcq',
  'multiple_response',
  'true_false',
  'short_answer',
  'numeric'
);

grant usage on type "qbase"."question_type" to anon, authenticated;

alter table "qbase"."questions"
  alter column "type" type "qbase"."question_type"
  using "type"::"qbase"."question_type";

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
security invoker
as $$
declare
  v_bank qbase.banks;
begin
  if p_title is null or btrim(p_title) = '' then
    raise exception 'bank title is required' using errcode = '22023';
  end if;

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
    coalesce(t.node->'details', '{}'::jsonb) as details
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
    where kind = 'question' and jsonb_typeof(details) <> 'object'
  ) then
    raise exception 'question details must be an object' using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'mcq'
      and (
        jsonb_typeof(details->'options') <> 'array'
        or jsonb_array_length(details->'options') < 2
        or details->>'correct_index' is null
        or (details->>'correct_index')::integer < 0
        or (details->>'correct_index')::integer >= jsonb_array_length(details->'options')
      )
  ) then
    raise exception 'mcq questions need options and a correct index'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'multiple_response'
      and (
        jsonb_typeof(details->'options') <> 'array'
        or jsonb_array_length(details->'options') < 2
        or jsonb_typeof(details->'correct_indices') <> 'array'
      )
  ) then
    raise exception 'multiple response questions need options and correct indices'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'true_false'
      and details->>'is_true' is null
  ) then
    raise exception 'true/false questions need an is_true value'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'short_answer'
      and (
        jsonb_typeof(details->'acceptable_answers') <> 'array'
        or jsonb_array_length(details->'acceptable_answers') = 0
      )
  ) then
    raise exception 'short answer questions need acceptable answers'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from _incoming_nodes
    where question_type = 'numeric'
      and (
        details->>'correct_value' is null
        or details->>'tolerance' is null
      )
  ) then
    raise exception 'numeric questions need a correct value and tolerance'
      using errcode = '22023';
  end if;

  delete from qbase.bank_nodes n
  where n.bank_id = p_bank_id
    and not exists (select 1 from _incoming_nodes i where i.id = n.id);

  insert into qbase.bank_nodes (id, bank_id, parent_id, rank, kind, updated_at)
  select i.id, p_bank_id, null, i.rank, i.kind, now()
  from _incoming_nodes i
  on conflict (id) do update set
    rank = excluded.rank,
    kind = excluded.kind,
    updated_at = excluded.updated_at;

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

  insert into qbase.questions (node_id, type, body, explanation, details)
  select i.id, i.question_type, i.body, i.explanation, i.details
  from _incoming_nodes i
  where i.kind = 'question'
  on conflict (node_id) do update set
    type = excluded.type,
    body = excluded.body,
    explanation = excluded.explanation,
    details = excluded.details;

  delete from qbase.questions q
  using qbase.bank_nodes n
  where q.node_id = n.id
    and n.bank_id = p_bank_id
    and n.kind <> 'question';

  insert into qbase.mcq_questions (question_id, options, correct_index)
  select
    i.id,
    array(select jsonb_array_elements_text(i.details->'options')),
    (i.details->>'correct_index')::integer
  from _incoming_nodes i
  where i.question_type = 'mcq'
  on conflict (question_id) do update set
    options = excluded.options,
    correct_index = excluded.correct_index;

  delete from qbase.mcq_questions m
  using qbase.questions q
  join qbase.bank_nodes n on n.id = q.node_id
  where m.question_id = q.node_id
    and n.bank_id = p_bank_id
    and q.type <> 'mcq';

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
