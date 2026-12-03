SET local check_function_bodies = off;

CREATE TABLE "public"."user_roles" (
  "user_id" uuid NOT NULL,
  CONSTRAINT "user_roles_pkey" PRIMARY KEY (user_id)
);

ALTER TABLE "public"."user_roles"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."user_roles" FROM "anon", "authenticated";

ALTER TABLE "public"."users"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "public"."user_role" AS ENUM (
  'admin',
  'user'
);

ALTER TABLE "public"."user_roles"
  ADD COLUMN "role" public.user_role NOT NULL DEFAULT 'user'::public.user_role;

CREATE OR REPLACE FUNCTION public.create_user_role()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  insert into "public"."user_roles" ("user_id", "role")
  values (new."id", 'user')
  on conflict ("user_id") do nothing;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.has_role (
  p_role public.user_role
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select exists (
    select 1
    from "public"."user_roles" "ur"
    where "ur"."user_id" = (select auth.uid())
      and "ur"."role" = p_role
  );
$function$;

ALTER TABLE "public"."user_roles"
  ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

CREATE TRIGGER users_create_default_role
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_user_role();

CREATE POLICY "users can insert their own profile" ON "public"."users"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "users can read their own profile" ON "public"."users"
  FOR SELECT
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "users can update their own profile" ON "public"."users"
  FOR UPDATE
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

GRANT EXECUTE ON FUNCTION "public"."create_user_role"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."create_user_role"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_user_role"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_user_role"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."has_role"(public.user_role) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."has_role"(public.user_role) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."has_role"(public.user_role) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."has_role"(public.user_role) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."has_role"(public.user_role) TO "service_role";

REVOKE ALL ON TABLE "public"."user_roles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_roles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_roles" TO "service_role";
