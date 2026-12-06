SET local check_function_bodies = off;

CREATE TABLE "public"."user_practice_banks" (
  "user_id"    uuid                     NOT NULL,
  "bank_id"    uuid                     NOT NULL,
  "position"   integer                  NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "user_practice_banks_pkey" PRIMARY KEY (user_id, bank_id)
);

ALTER TABLE "public"."user_practice_banks"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION qbase.list_practice_banks()
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION session.create_session (
  p_mode               session.session_mode,
  p_immediate_feedback boolean,
  p_duration_seconds   integer,
  p_exams              jsonb
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  v_user_id uuid := auth.uid();
  v_session_id uuid := gen_random_uuid();
  v_first_exam_id uuid;
  v_position integer := 0;
  v_exam jsonb;
  v_bank_id uuid;
  v_bank_title text;
  v_count integer;
  v_folder_ids uuid[];
  v_question_ids uuid[];
  v_exam_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if p_exams is null
     or jsonb_typeof(p_exams) <> 'array'
     or jsonb_array_length(p_exams) = 0 then
    raise exception 'Select at least one exam' using errcode = '22023';
  end if;

  if p_mode = 'study' and p_duration_seconds is not null then
    raise exception 'Study sessions must be untimed' using errcode = '22023';
  end if;

  if p_mode = 'exam'
     and (p_duration_seconds is null or p_duration_seconds < 1) then
    raise exception 'Exam sessions need a positive duration'
      using errcode = '22023';
  end if;

  insert into session.sessions (
    id, user_id, mode, immediate_feedback, duration_seconds
  ) values (
    v_session_id,
    v_user_id,
    p_mode,
    coalesce(p_immediate_feedback, false),
    p_duration_seconds
  );

  for v_exam in
    select elem
    from jsonb_array_elements(p_exams) as t(elem)
  loop
    v_bank_id := (v_exam->>'bank_id')::uuid;

    if v_bank_id is null then
      raise exception 'Bank is not available' using errcode = '42501';
    end if;

    if not qbase.can_read_bank(v_bank_id) then
      raise exception 'Bank is not available' using errcode = '42501';
    end if;

    v_count := (v_exam->>'count')::integer;

    if v_count is null or v_count < 1 or v_count > 100 then
      raise exception 'Question count must be between 1 and 100'
        using errcode = '22023';
    end if;

    select b.title
      into v_bank_title
      from qbase.banks b
      where b.id = v_bank_id;

    if v_bank_title is null then
      raise exception 'Bank is not available' using errcode = '42501';
    end if;

    select coalesce(array_agg(t.value::uuid), '{}'::uuid[])
      into v_folder_ids
      from jsonb_array_elements_text(
        coalesce(v_exam->'folder_ids', '[]'::jsonb)
      ) as t(value);

    if array_length(v_folder_ids, 1) is not null then
      if exists (
        select 1
        from unnest(v_folder_ids) as fid
        where not exists (
          select 1
          from qbase.bank_nodes n
          where n.id = fid
            and n.bank_id = v_bank_id
            and n.kind = 'folder'
        )
      ) then
        raise exception 'Folder does not belong to bank'
          using errcode = 'P0001';
      end if;

      with recursive descendants as (
        select n.id
        from qbase.bank_nodes n
        where n.bank_id = v_bank_id
          and n.id = any(v_folder_ids)
        union
        select child.id
        from qbase.bank_nodes child
        join descendants d on child.parent_id = d.id
        where child.bank_id = v_bank_id
      )
      select array_agg(n.id)
        into v_question_ids
        from descendants d
        join qbase.bank_nodes n on n.id = d.id
        where n.kind = 'question';
    else
      select array_agg(n.id)
        into v_question_ids
        from qbase.bank_nodes n
        where n.bank_id = v_bank_id
          and n.kind = 'question';
    end if;

    if v_question_ids is null
       or array_length(v_question_ids, 1) is null then
      raise exception 'Bank has no questions' using errcode = 'P0002';
    end if;

    -- Pick a random subset and keep a random presentation order.
    v_question_ids := (
      select array_agg(ranked.id order by ranked.rn)
      from (
        select t.id, row_number() over (order by random()) as rn
        from unnest(v_question_ids) as t(id)
      ) as ranked
      where ranked.rn <= v_count
    );

    v_exam_id := gen_random_uuid();

    insert into session.session_exams (
      id, session_id, name, question_ids, current_question_id, position
    ) values (
      v_exam_id,
      v_session_id,
      v_bank_title,
      v_question_ids,
      v_question_ids[1],
      v_position
    );

    if v_first_exam_id is null then
      v_first_exam_id := v_exam_id;
    end if;

    v_position := v_position + 1;
  end loop;

  update session.sessions
    set current_exam_id = v_first_exam_id
    where id = v_session_id;

  return v_session_id;
end;
$function$;

ALTER TABLE "public"."user_practice_banks"
  ADD CONSTRAINT "user_practice_banks_bank_id_fkey" FOREIGN KEY (bank_id) REFERENCES qbase.banks(id) ON DELETE CASCADE;

ALTER TABLE "public"."user_practice_banks"
  ADD CONSTRAINT "user_practice_banks_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

CREATE INDEX user_practice_banks_user_id_position_idx ON public.user_practice_banks USING btree (user_id, "position", created_at);

CREATE POLICY "users can add their practice banks" ON "public"."user_practice_banks"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND qbase.can_read_bank(bank_id)));

CREATE POLICY "users can read their practice banks" ON "public"."user_practice_banks"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "users can remove their practice banks" ON "public"."user_practice_banks"
  FOR DELETE
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "users can update their practice banks" ON "public"."user_practice_banks"
  FOR UPDATE
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON FUNCTION "qbase"."list_practice_banks"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "qbase"."list_practice_banks"() TO "authenticated", "service_role";

REVOKE ALL ON FUNCTION "session"."create_session"(session.session_mode, boolean, integer, jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "session"."create_session"(session.session_mode, boolean, integer, jsonb) TO "authenticated", "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_practice_banks" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."user_practice_banks" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_practice_banks" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_practice_banks" TO "service_role";
