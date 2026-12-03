ALTER TABLE "qbase"."banks"
  DROP COLUMN "tags";

CREATE TABLE "qbase"."bank_tags" (
  "bank_id"    uuid                     NOT NULL,
  "tag_id"     uuid                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "bank_tags_pkey" PRIMARY KEY (bank_id, tag_id)
);

ALTER TABLE "qbase"."bank_tags"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "qbase"."tags" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"       text                     NOT NULL,
  "slug"       text                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "tags_name_key" UNIQUE (name),
  CONSTRAINT "tags_pkey" PRIMARY KEY (id),
  CONSTRAINT "tags_slug_key" UNIQUE (slug)
);

ALTER TABLE "qbase"."tags"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "qbase"."bank_tags"
  ADD CONSTRAINT "bank_tags_bank_id_fkey" FOREIGN KEY (bank_id) REFERENCES qbase.banks(id) ON DELETE CASCADE;

ALTER TABLE "qbase"."bank_tags"
  ADD CONSTRAINT "bank_tags_tag_id_fkey" FOREIGN KEY (tag_id) REFERENCES qbase.tags(id) ON DELETE CASCADE;

CREATE POLICY "bank authors can attach tags" ON "qbase"."bank_tags"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_tags.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank authors can remove tags" ON "qbase"."bank_tags"
  FOR DELETE
  TO "authenticated"
  USING ((public.has_role('admin'::public.user_role) OR (EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE ((b.id = bank_tags.bank_id) AND (b.author_id = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "bank tags follow bank visibility" ON "qbase"."bank_tags"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM qbase.banks b
  WHERE
    ((b.id = bank_tags.bank_id) AND ((b.visibility = 'public'::qbase.bank_visibility) OR (b.author_id = ( SELECT auth.uid() AS uid)) OR
    public.has_role('admin'::public.user_role))))));

CREATE POLICY "admins can delete tags" ON "qbase"."tags"
  FOR DELETE
  TO "authenticated"
  USING (public.has_role('admin'::public.user_role));

CREATE POLICY "admins can insert tags" ON "qbase"."tags"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.has_role('admin'::public.user_role));

CREATE POLICY "admins can update tags" ON "qbase"."tags"
  FOR UPDATE
  TO "authenticated"
  USING (public.has_role('admin'::public.user_role))
  WITH CHECK (public.has_role('admin'::public.user_role));

CREATE POLICY "tags are readable by everyone" ON "qbase"."tags"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

GRANT SELECT ON TABLE "qbase"."bank_tags" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."bank_tags" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."bank_tags" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_tags" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."bank_tags" TO "service_role";

GRANT SELECT ON TABLE "qbase"."tags" TO "anon";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "qbase"."tags" TO "authenticated";

REVOKE ALL ON TABLE "qbase"."tags" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."tags" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "qbase"."tags" TO "service_role";
