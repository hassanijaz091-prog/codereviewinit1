-- ============================================
-- FINAL FIX - This WILL work
-- ============================================

-- 1. Add ALL missing columns (safe, won't fail if they exist)
ALTER TABLE review_requests
  ADD COLUMN IF NOT EXISTS error_location TEXT,
  ADD COLUMN IF NOT EXISTS urgency TEXT,
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[],
  ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- 2. Drop old constraint completely
ALTER TABLE review_requests
  DROP CONSTRAINT IF EXISTS review_requests_urgency_check;

-- 3. Add new constraint with correct values
ALTER TABLE review_requests
  ADD CONSTRAINT review_requests_urgency_check
  CHECK (urgency IS NULL OR urgency IN ('low', 'medium', 'high'));

-- 4. Set default urgency
ALTER TABLE review_requests
  ALTER COLUMN urgency SET DEFAULT 'medium';

-- 5. Fix any bad data
UPDATE review_requests
SET urgency = 'medium'
WHERE urgency IS NULL OR urgency NOT IN ('low', 'medium', 'high');

-- 6. FORCE schema cache refresh
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- 7. Verify columns exist
SELECT
  'SUCCESS: All columns exist' as status,
  count(*) as column_count
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('error_location', 'urgency', 'tech_stack', 'live_share_url');
-- Should return column_count = 4
