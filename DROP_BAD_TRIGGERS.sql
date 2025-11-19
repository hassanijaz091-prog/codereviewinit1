-- ============================================
-- DROP BAD TRIGGERS - Fix sender_id error
-- ============================================

-- 1. Drop ALL triggers on review_requests table
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT tgname FROM pg_trigger WHERE tgrelid = 'review_requests'::regclass)
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(r.tgname) || ' ON review_requests CASCADE';
        RAISE NOTICE 'Dropped trigger: %', r.tgname;
    END LOOP;
END $$;

-- 2. Recreate only the necessary trigger (updated_at)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON review_requests;
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON review_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Ensure columns exist
ALTER TABLE review_requests
  ADD COLUMN IF NOT EXISTS error_location TEXT,
  ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[],
  ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- 4. Fix constraint
ALTER TABLE review_requests DROP CONSTRAINT IF EXISTS review_requests_urgency_check;
ALTER TABLE review_requests ADD CONSTRAINT review_requests_urgency_check
  CHECK (urgency IS NULL OR urgency IN ('low', 'medium', 'high'));

-- 5. FORCE schema refresh
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- 6. Test insert
DO $$
BEGIN
    -- Try a test insert
    INSERT INTO review_requests (
        user_id, user_name, title, description,
        error_location, urgency, tech_stack, status
    ) VALUES (
        gen_random_uuid(), 'Test User', 'Test', 'Test description',
        'test.ts:1', 'medium', ARRAY['test'], 'pending'
    );

    -- If we got here, it worked!
    DELETE FROM review_requests WHERE user_name = 'Test User';
    RAISE NOTICE '✅ INSERT TEST SUCCESSFUL!';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ INSERT FAILED: %', SQLERRM;
    RAISE;
END $$;
