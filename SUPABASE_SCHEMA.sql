-- ============================================
-- VIBE CODER: SUPABASE DATABASE SCHEMA
-- Uber-Style Reviewer/User Matching System
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE 1: USERS
-- Stores all users (both reviewers and regular users)
-- ============================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('reviewer', 'user')),
    status TEXT NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'in_session')),
    avatar TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster lookups by role and status
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);

-- ============================================
-- TABLE 2: REVIEW_REQUESTS
-- Tracks when users request help from reviewers
-- ============================================

CREATE TABLE IF NOT EXISTS review_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    accepted_at TIMESTAMPTZ
);

-- Index for faster lookups by user and status
CREATE INDEX IF NOT EXISTS idx_review_requests_user_id ON review_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_review_requests_status ON review_requests(status);
CREATE INDEX IF NOT EXISTS idx_review_requests_accepted_by ON review_requests(accepted_by);

-- ============================================
-- TABLE 3: SESSIONS
-- Active review sessions between reviewer and user
-- ============================================

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    reviewer_name TEXT NOT NULL,
    live_share_url TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

-- Index for faster lookups by user, reviewer, and status
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_reviewer_id ON sessions(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);

-- ============================================
-- TABLE 4: MESSAGES
-- Chat messages within review sessions
-- ============================================

CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('reviewer', 'user')),
    content TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster lookups by session
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);

-- ============================================
-- REALTIME PUBLICATION (Enable Realtime for all tables)
-- ============================================

-- Enable realtime for users table (for presence tracking)
ALTER PUBLICATION supabase_realtime ADD TABLE users;

-- Enable realtime for review_requests table (for notifications)
ALTER PUBLICATION supabase_realtime ADD TABLE review_requests;

-- Enable realtime for sessions table (for session updates)
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;

-- Enable realtime for messages table (for chat)
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- For now, we'll allow all operations for simplicity
-- In production, you'd want more restrictive policies
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated and anonymous users
-- (For development - tighten in production)

CREATE POLICY "Allow all operations on users" ON users
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on review_requests" ON review_requests
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on sessions" ON sessions
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on messages" ON messages
    FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- FUNCTIONS: Auto-update last_seen on user activity
-- ============================================

CREATE OR REPLACE FUNCTION update_user_last_seen()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE users
    SET last_seen = NOW()
    WHERE id = NEW.user_id OR id = NEW.sender_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update last_seen when review request is created
CREATE TRIGGER trigger_update_last_seen_on_review_request
    AFTER INSERT ON review_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_user_last_seen();

-- Trigger to update last_seen when message is sent
CREATE TRIGGER trigger_update_last_seen_on_message
    AFTER INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_user_last_seen();

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================

-- Insert sample users
-- INSERT INTO users (name, role, status) VALUES
--     ('Hassan', 'reviewer', 'online'),
--     ('Sarah', 'user', 'online'),
--     ('Mike', 'reviewer', 'offline'),
--     ('Alex', 'user', 'online');

-- ============================================
-- NOTES FOR DEPLOYMENT
-- ============================================

-- 1. Run this SQL in your Supabase SQL Editor
-- 2. Enable Realtime in Supabase Dashboard:
--    - Go to Database > Replication
--    - Enable realtime for: users, review_requests, sessions, messages
-- 3. Copy your Supabase URL and anon key to .env:
--    - NEXT_PUBLIC_SUPABASE_URL=your_url
--    - NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
-- 4. (Optional) Adjust RLS policies for production security

-- ============================================
-- END OF SCHEMA
-- ============================================
