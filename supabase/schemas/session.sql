create schema "session";

grant usage on schema "session" to anon, authenticated, service_role;
grant select on all tables in schema "session" to anon, authenticated;
grant insert, update, delete on all tables in schema "session" to authenticated;
grant all on all tables in schema "session" to service_role;

alter default privileges in schema "session"
  grant select on tables to anon, authenticated;
alter default privileges in schema "session"
  grant insert, update, delete on tables to authenticated;
alter default privileges in schema "session"
  grant all on tables to service_role;
