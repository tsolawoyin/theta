DROP POLICY "admins can insert tags" ON "qbase"."tags";

CREATE POLICY "authenticated users can insert tags" ON "qbase"."tags"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (true);
