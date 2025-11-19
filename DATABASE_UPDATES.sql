-- ============================================
-- ADD MISSING FIELDS TO REVIEW_REQUESTS TABLE
-- Run this in your Supabase SQL Editor
-- ============================================

-- Add urgency field
ALTER TABLE review_requests
ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'medium'
CHECK (urgency IN ('low', 'medium', 'critical'));

-- Add tech_stack array field
ALTER TABLE review_requests
ADD COLUMN IF NOT EXISTS tech_stack TEXT[];

-- Add live_share_url field
ALTER TABLE review_requests
ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- Add error_location field
ALTER TABLE review_requests
ADD COLUMN IF NOT EXISTS error_location TEXT;

-- Add index for faster filtering by urgency
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency
ON review_requests(urgency);

-- Update existing records to have default urgency
UPDATE review_requests
SET urgency = 'medium'
WHERE urgency IS NULL;

-- Update status constraint to include 'claimed' and 'live' statuses
-- First, drop the existing constraint if it exists
ALTER TABLE review_requests
DROP CONSTRAINT IF EXISTS review_requests_status_check;

-- Add new constraint with all status values
ALTER TABLE review_requests
ADD CONSTRAINT review_requests_status_check
CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'cancelled', 'completed', 'claimed', 'live'));

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON COLUMN review_requests.urgency IS 'Request urgency level: low, medium, or critical';
COMMENT ON COLUMN review_requests.tech_stack IS 'Array of technologies/frameworks used (e.g., ["React", "TypeScript", "Node.js"])';
COMMENT ON COLUMN review_requests.live_share_url IS 'VS Code Live Share URL for real-time collaboration';
COMMENT ON COLUMN review_requests.error_location IS 'User estimate of where the error is located (e.g., "Auth logic in login.ts")';

-- ============================================
-- HEARTBEAT PRESENCE SYSTEM
-- Auto-detect offline users
-- ============================================

-- Function to mark users as offline if their heartbeat is stale (>60 seconds old)
CREATE OR REPLACE FUNCTION mark_stale_users_offline()
RETURNS void AS $$
BEGIN
  UPDATE user_profiles
  SET status = 'offline'
  WHERE status != 'offline'
    AND last_seen < NOW() - INTERVAL '60 seconds';
END;
$$ LANGUAGE plpgsql;

-- Schedule the function to run periodically using pg_cron (if available)
-- Note: pg_cron must be enabled in your Supabase project
-- Alternative: Call this function from your application periodically

-- If you want to use a trigger-based approach instead:
-- Create a function that can be called manually or via a scheduled job
CREATE OR REPLACE FUNCTION check_user_presence()
RETURNS TABLE(user_id UUID, username TEXT, status TEXT, last_seen TIMESTAMPTZ) AS $$
BEGIN
  RETURN QUERY
  SELECT
    id,
    username,
    user_profiles.status,
    user_profiles.last_seen
  FROM user_profiles
  WHERE user_profiles.status != 'offline'
    AND user_profiles.last_seen < NOW() - INTERVAL '60 seconds';
END;
$$ LANGUAGE plpgsql;

-- Usage instructions:
-- 1. To manually check and mark stale users offline:
--    SELECT mark_stale_users_offline();
--
-- 2. To view which users should be marked offline:
--    SELECT * FROM check_user_presence();
--
-- 3. For automatic detection, set up pg_cron or call mark_stale_users_offline()
--    from your application every 30-60 seconds
