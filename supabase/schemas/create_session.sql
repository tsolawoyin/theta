-- Atomic session creation for /session/new. The client sends selections, not
-- question ids: the server resolves the question set, shuffles, caps, and
-- inserts the session plus its exams in one transaction.
--
-- p_exams: [{ "bank_id": uuid, "folder_ids": uuid[], "count": int }]
-- An empty folder_ids array means the whole bank.

create or replace function session.create_session(
  p_mode session.session_mode,
  p_immediate_feedback boolean,
  p_duration_seconds integer,
  p_exams jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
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
$$;

revoke all on function session.create_session(
  session.session_mode, boolean, integer, jsonb
) from public;
grant execute on function session.create_session(
  session.session_mode, boolean, integer, jsonb
) to authenticated, service_role;
