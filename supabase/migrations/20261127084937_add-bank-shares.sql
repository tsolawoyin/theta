SET local check_function_bodies = off;

DROP POLICY "bank nodes follow bank visibility" ON "qbase"."bank_nodes";

DROP POLICY "bank tags follow bank visibility" ON "qbase"."bank_tags";

DROP POLICY "choice questions follow bank visibility" ON "qbase"."choice_questions";

DROP POLICY "folders follow bank visibility" ON "qbase"."folders";

DROP POLICY "numeric questions follow bank visibility" ON "qbase"."numeric_questions";

DROP POLICY "questions follow bank visibility" ON "qbase"."questions";

DROP POLICY "short answer questions follow bank visibility" ON "qbase"."short_answer_questions";

DROP POLICY "true false questions follow bank visibility" ON "qbase"."true_false_questions";

CREATE TABLE "qbase"."bank_shares" (
  "bank_id"    uuid                     NOT NULL,
  "user_id"    uuid                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "bank_shares_pkey" PRIMARY KEY (bank_id, user_id)
);

ALTER TABLE "qbase"."bank_shares"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION qbase.can_read_bank (
  p_bank_id uuid
)
  RETURNS boolean
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION qbase.save_bank (
  p_bank_id           uuid,
  p_expected_revision integer,
  p_title             text,
  p_description       text,
  p_visibility        qbase.bank_visibility,
  p_tag_ids           uuid[],
  p_nodes             jsonb
)
  RETURNS qbase.banks
  LANGUAGE plpgsql
  AS $function$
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
$function$;

ALTER TABLE "qbase"."bank_shares"
  ADD CONSTRAINT "bank_shares_bank_id_fkey" FOREIGN KEY (bank_id) REFERENCES qbase.banks(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."bank_shares"
  ADD CONSTRAINT "bank_shares_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

CREATE INDEX bank_shares_user_id_idx ON qbase.bank_shares USING btree (user_id);

CREATE POLICY "bank nodes follow bank visibility" ON "qbase"."bank_nodes"
  FOR SELECT
  TO "anon", "authenticated"
  USING (qbase.can_read_bank(bank_id));

CREATE POLICY "bank authors can revoke shares" ON "qbase"."bank_shares"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_shares.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can share their banks" ON "qbase"."bank_shares"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_shares.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank shares are readable by the author, recipient, and admins" ON "qbase"."bank_shares"
  FOR SELECT
  TO "authenticated"
  USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_shares.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank tags follow bank visibility" ON "qbase"."bank_tags"
  FOR SELECT
  TO "anon", "authenticated"
  USING (qbase.can_read_bank(bank_id));

CREATE POLICY "shared banks are readable by recipients" ON "qbase"."banks"
  FOR SELECT
  TO "authenticated"
  USING (qbase.can_read_bank(id));

CREATE POLICY "choice questions follow bank visibility" ON "qbase"."choice_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
  WHERE ((q.node_id = choice_questions.question_id) AND qbase.can_read_bank(n.bank_id)))));

CREATE POLICY "folders follow bank visibility" ON "qbase"."folders"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM qbase.bank_nodes n
  WHERE ((n.id = folders.node_id) AND qbase.can_read_bank(n.bank_id)))));

CREATE POLICY "numeric questions follow bank visibility" ON "qbase"."numeric_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
  WHERE ((q.node_id = numeric_questions.question_id) AND qbase.can_read_bank(n.bank_id)))));

CREATE POLICY "questions follow bank visibility" ON "qbase"."questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM qbase.bank_nodes n
  WHERE ((n.id = questions.node_id) AND qbase.can_read_bank(n.bank_id)))));

CREATE POLICY "short answer questions follow bank visibility" ON "qbase"."short_answer_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
  WHERE ((q.node_id = short_answer_questions.question_id) AND qbase.can_read_bank(n.bank_id)))));

CREATE POLICY "true false questions follow bank visibility" ON "qbase"."true_false_questions"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM (qbase.questions q
     JOIN qbase.bank_nodes n ON ((n.id = q.node_id)))
  WHERE ((q.node_id = true_false_questions.question_id) AND qbase.can_read_bank(n.bank_id)))));

REVOKE ALL ON FUNCTION "qbase"."can_read_bank"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "qbase"."can_read_bank"(uuid) TO "anon", "authenticated", "service_role";

GRANT SELECT ON TABLE "qbase"."bank_shares" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."bank_shares" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."bank_shares" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_shares" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_shares" TO "service_role";
