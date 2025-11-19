-- ============================================
-- VERIFY AND FIX DATABASE SETUP
-- Safe to run multiple times (idempotent)
-- ============================================

-- 1. Verify columns exist
DO $$
DECLARE
  missing_cols TEXT[] := ARRAY[]::TEXT[];
  col TEXT;
BEGIN
  -- Check each required column
  FOREACH col IN ARRAY ARRAY['error_location', 'urgency', 'tech_stack', 'live_share_url'] LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_name = 'review_requests'
        AND column_name = col
    ) THEN
      missing_cols := array_append(missing_cols, col);
    END IF;
  END LOOP;

  IF array_length(missing_cols, 1) > 0 THEN
    RAISE NOTICE '⚠️  Missing columns: %', array_to_string(missing_cols, ', ');
  ELSE
    RAISE NOTICE '✅ All required columns exist!';
  END IF;
END $$;

-- 2. Add missing columns if needed (idempotent)
ALTER TABLE review_requests
  ADD COLUMN IF NOT EXISTS error_location TEXT,
  ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'high')),
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[],
  ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- 3. Add to realtime publication (idempotent - the SAFE way)
DO $$
DECLARE
  tbl TEXT;
  tables_to_add TEXT[] := ARRAY[
    'user_profiles', 'review_requests', 'sessions', 'messages',
    'reviews', 'notifications'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables_to_add LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_rel pr
      JOIN pg_class c ON c.oid = pr.prrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_publication p ON p.oid = pr.prpubid
      WHERE p.pubname = 'supabase_realtime'
        AND n.nspname = 'public'
        AND c.relname = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      RAISE NOTICE '✅ Added % to realtime publication', tbl;
    ELSE
      RAISE NOTICE '⏭️  % already in realtime publication', tbl;
    END IF;
  END LOOP;
END $$;

-- 4. Create indexes if not exist
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency ON review_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_review_requests_error_location ON review_requests(error_location);
CREATE INDEX IF NOT EXISTS idx_review_requests_tech_stack ON review_requests USING GIN(tech_stack);

-- 5. Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- 6. Final verification
SELECT
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('error_location', 'urgency', 'tech_stack', 'live_share_url')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════';
  RAISE NOTICE '✅ DATABASE SETUP COMPLETE!';
  RAISE NOTICE '════════════════════════════════════════';
  RAISE NOTICE 'All columns verified and configured.';
  RAISE NOTICE 'Realtime subscriptions configured.';
  RAISE NOTICE 'Schema cache refreshed.';
  RAISE NOTICE '';
  RAISE NOTICE 'Your vibe-coder platform is ready! 🚀';
  RAISE NOTICE '════════════════════════════════════════';
END $$;
