-- ============================================
-- FIX URGENCY CONSTRAINT PERMANENTLY
-- ============================================

-- 1. Drop the old constraint
ALTER TABLE review_requests
DROP CONSTRAINT IF EXISTS review_requests_urgency_check;

-- 2. Add the correct constraint (matching TypeScript: 'low', 'medium', 'high')
ALTER TABLE review_requests
ADD CONSTRAINT review_requests_urgency_check
CHECK (urgency IN ('low', 'medium', 'high'));

-- 3. Update any existing rows with wrong urgency values
UPDATE review_requests
SET urgency = 'high'
WHERE urgency = 'critical' OR urgency NOT IN ('low', 'medium', 'high');

-- 4. Set default for new rows
ALTER TABLE review_requests
ALTER COLUMN urgency SET DEFAULT 'medium';

-- 5. Refresh schema cache
NOTIFY pgrst, 'reload schema';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Urgency constraint fixed!';
  RAISE NOTICE 'Allowed values: low, medium, high';
END $$;
