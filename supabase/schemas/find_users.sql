-- public.users is self-only under RLS, so authors need a narrow way to look up
-- accounts before they can grant a share. This returns usernames only, caps
-- the result set, and treats the search text as a literal substring (no
-- ILIKE wildcards an anonymous caller could abuse to enumerate accounts).

create or replace function "public"."find_users"(
  p_query text default '',
  p_user_ids uuid[] default null,
  p_limit integer default 20
)
returns table ("id" uuid, "username" text)
language plpgsql
stable
security definer
set search_path = ''
as $$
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
$$;

revoke all on function "public"."find_users"(text, uuid[], integer) from public;
revoke execute on function "public"."find_users"(text, uuid[], integer) from anon;
grant execute on function "public"."find_users"(text, uuid[], integer)
  to authenticated, service_role;
