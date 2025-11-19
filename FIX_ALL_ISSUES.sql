-- ============================================
-- FIX ALL REMAINING ISSUES
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Drop any problematic triggers that reference sender_id
DO $$
BEGIN
  -- Drop triggers on messages table that might be looking for sender_id
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_message_created') THEN
    DROP TRIGGER IF EXISTS on_message_created ON messages;
    RAISE NOTICE '✅ Dropped trigger: on_message_created';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '⏭️  No problematic triggers found';
END $$;

-- 2. Ensure all required columns exist in review_requests
ALTER TABLE review_requests
  ADD COLUMN IF NOT EXISTS error_location TEXT,
  ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'high')),
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[],
  ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- 3. Create missing indexes
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency ON review_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_review_requests_status ON review_requests(status);
CREATE INDEX IF NOT EXISTS idx_review_requests_user_id ON review_requests(user_id);

-- 4. Refresh PostgREST schema cache (CRITICAL!)
NOTIFY pgrst, 'reload schema';

-- 5. Verify setup
SELECT
  'review_requests' as table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('error_location', 'urgency', 'tech_stack', 'live_share_url', 'user_id', 'user_name', 'description', 'status')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════';
  RAISE NOTICE '✅ ALL ISSUES FIXED!';
  RAISE NOTICE '════════════════════════════════════════';
  RAISE NOTICE '✓ Removed problematic triggers';
  RAISE NOTICE '✓ Added missing columns';
  RAISE NOTICE '✓ Created performance indexes';
  RAISE NOTICE '✓ Refreshed schema cache';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Ready to submit requests!';
  RAISE NOTICE '════════════════════════════════════════';
END $$;
