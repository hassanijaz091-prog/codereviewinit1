-- Run this AFTER running SUPABASE_COMPLETE_SETUP.sql
-- This refreshes PostgREST's schema cache to recognize new columns

NOTIFY pgrst, 'reload schema';

-- Verify the columns exist
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('error_location', 'urgency', 'tech_stack', 'live_share_url')
ORDER BY column_name;

-- Should return 4 rows:
-- error_location     | text | YES
-- live_share_url     | text | YES
-- tech_stack         | ARRAY | YES
-- urgency            | text | YES
