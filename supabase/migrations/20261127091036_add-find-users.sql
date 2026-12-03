SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.find_users (
  p_query    text    DEFAULT ''::text,
  p_user_ids uuid[]  DEFAULT NULL::uuid[],
  p_limit    integer DEFAULT 20
)
  RETURNS TABLE (
    id       uuid,
    username text
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  return query
  select "u"."id", "u"."username"
  from "public"."users" "u"
  where case
    when p_user_ids is not null then "u"."id" = any(p_user_ids)
    else coalesce(btrim(p_query), '') <> ''
      and position(lower(btrim(p_query)) in lower("u"."username")) > 0
  end
  order by "u"."username"
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$function$;

REVOKE ALL ON FUNCTION "public"."find_users"(text, uuid[], integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."find_users"(text, uuid[], integer) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."find_users"(text, uuid[], integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."find_users"(text, uuid[], integer) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."find_users"(text, uuid[], integer) TO "service_role";
