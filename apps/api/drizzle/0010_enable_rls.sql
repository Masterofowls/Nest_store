-- Supabase exposes the public schema through its Data API. The backend
-- connects as the table owner, which bypasses RLS; without policies, API keys
-- for the anon and authenticated roles cannot read or change any rows.
DO $$
DECLARE
  table_name text;
BEGIN
  FOR table_name IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END
$$;
