-- Quick verification that everything is set up correctly

-- Check review_requests table has all required columns
SELECT
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('id', 'user_id', 'description', 'error_location', 'urgency', 'tech_stack', 'live_share_url', 'status')
ORDER BY column_name;

-- Should return 8 rows showing all columns exist
