SET local check_function_bodies = off;

REVOKE ALL ON FUNCTION "public"."find_users"(text, uuid[], integer) FROM "anon";
