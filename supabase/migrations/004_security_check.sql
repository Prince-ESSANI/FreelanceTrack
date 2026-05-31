-- Verify RLS is enabled on all user-data tables
DO $$
DECLARE
  t text;
  tables text[] := ARRAY['profiles', 'clients', 'documents', 'line_items'];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename = t
        AND rowsecurity = true
    ) THEN
      RAISE EXCEPTION 'RLS not enabled on table: %', t;
    END IF;
  END LOOP;
  RAISE NOTICE 'Security check passed: RLS enabled on all tables.';
END $$;

-- Ensure no policies allow cross-user data access (audit view)
CREATE OR REPLACE VIEW public.rls_policy_audit AS
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'clients', 'documents', 'line_items')
ORDER BY tablename, policyname;
