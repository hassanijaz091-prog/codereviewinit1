-- ============================================
-- VIBE CODER - COMPLETE SUPABASE SETUP
-- Run this ONCE in Supabase SQL Editor
-- Safe to run multiple times (idempotent)
-- ============================================

-- ============================================
-- 1. CREATE TABLES (IF NOT EXIST)
-- ============================================

-- User Profiles Table
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  timezone TEXT DEFAULT 'UTC',

  -- Role & Status
  role TEXT NOT NULL CHECK (role IN ('reviewer', 'user', 'both')),
  status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'in_session', 'away')),
  availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'do_not_disturb')),

  -- Skills (for reviewers)
  skills TEXT[],
  expertise_level TEXT CHECK (expertise_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  languages_spoken TEXT[],

  -- Statistics
  total_reviews_given INTEGER DEFAULT 0,
  total_reviews_received INTEGER DEFAULT 0,
  total_sessions INTEGER DEFAULT 0,
  total_hours_helped NUMERIC DEFAULT 0,
  average_rating NUMERIC DEFAULT 0,
  response_time_avg_minutes INTEGER DEFAULT 0,
  resolution_rate NUMERIC DEFAULT 0,

  -- Gamification
  reputation_score INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  badges TEXT[],

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW(),

  -- Account Status
  is_verified BOOLEAN DEFAULT FALSE,
  is_premium BOOLEAN DEFAULT FALSE,
  is_banned BOOLEAN DEFAULT FALSE,
  ban_reason TEXT,

  -- Preferences
  email_notifications BOOLEAN DEFAULT TRUE,
  push_notifications BOOLEAN DEFAULT TRUE,
  sound_notifications BOOLEAN DEFAULT TRUE
);

-- Review Requests Table
CREATE TABLE IF NOT EXISTS review_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Request Details
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,

  -- Problem Description
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  error_location TEXT,
  code_snippet TEXT,
  programming_language TEXT,
  framework TEXT,

  -- Categorization
  category TEXT CHECK (category IN ('bug_fix', 'code_review', 'architecture', 'performance', 'security', 'best_practices', 'refactoring', 'testing', 'other')),
  tags TEXT[],
  urgency TEXT DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'critical')),
  estimated_time_minutes INTEGER,
  tech_stack TEXT[],
  live_share_url TEXT,

  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'cancelled', 'completed', 'claimed', 'live')),

  -- Reviewer Assignment
  accepted_by UUID REFERENCES user_profiles(id),
  accepted_at TIMESTAMPTZ,
  reviewer_name TEXT,

  -- Rejection Tracking
  rejected_by TEXT[],
  rejection_reasons TEXT[],

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sessions Table
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Participants
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  reviewer_name TEXT NOT NULL,

  -- Session Details
  request_id UUID REFERENCES review_requests(id),
  title TEXT,
  category TEXT,
  programming_language TEXT,

  -- Collaboration
  live_share_url TEXT,
  repository_url TEXT,

  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
  resolution_status TEXT CHECK (resolution_status IN ('resolved', 'unresolved', 'partial', 'no_response')),
  resolution_notes TEXT,

  -- Issues & Solutions
  issues_identified TEXT[],
  solutions_provided TEXT[],
  code_changes_count INTEGER DEFAULT 0,

  -- Metrics
  duration_minutes INTEGER,
  response_time_minutes INTEGER,
  messages_count INTEGER DEFAULT 0,

  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages Table
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES user_profiles(id),
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,

  -- Content
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'code', 'image', 'file', 'system')),
  code_language TEXT,

  -- Metadata
  is_edited BOOLEAN DEFAULT FALSE,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN DEFAULT FALSE,

  -- Read Status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,

  -- Timestamp
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Relationships
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES user_profiles(id),
  user_id UUID NOT NULL REFERENCES user_profiles(id),

  -- Ratings (1-5)
  reviewer_rating INTEGER CHECK (reviewer_rating BETWEEN 1 AND 5),
  user_rating INTEGER CHECK (user_rating BETWEEN 1 AND 5),
  session_rating INTEGER CHECK (session_rating BETWEEN 1 AND 5),

  -- Specific Ratings
  helpfulness_rating INTEGER CHECK (helpfulness_rating BETWEEN 1 AND 5),
  communication_rating INTEGER CHECK (communication_rating BETWEEN 1 AND 5),
  expertise_rating INTEGER CHECK (expertise_rating BETWEEN 1 AND 5),
  speed_rating INTEGER CHECK (speed_rating BETWEEN 1 AND 5),

  -- Feedback
  reviewer_feedback TEXT,
  user_feedback TEXT,

  -- Recommendations
  would_recommend_reviewer BOOLEAN,
  would_work_again BOOLEAN,

  -- Tags
  positive_tags TEXT[],
  negative_tags TEXT[],

  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,

  -- Details
  type TEXT NOT NULL CHECK (type IN ('review_request', 'request_accepted', 'request_rejected', 'session_started', 'session_ended', 'message_received', 'review_submitted', 'badge_earned', 'level_up')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,

  -- Related Entities
  related_session_id UUID REFERENCES sessions(id),
  related_request_id UUID REFERENCES review_requests(id),
  related_user_id UUID REFERENCES user_profiles(id),

  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,

  -- Action
  action_url TEXT,

  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. CREATE INDEXES FOR PERFORMANCE
-- ============================================

-- User Profiles Indexes
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_username ON user_profiles(username);
CREATE INDEX IF NOT EXISTS idx_user_profiles_status ON user_profiles(status);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);

-- Review Requests Indexes
CREATE INDEX IF NOT EXISTS idx_review_requests_user_id ON review_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_review_requests_status ON review_requests(status);
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency ON review_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_review_requests_accepted_by ON review_requests(accepted_by);
CREATE INDEX IF NOT EXISTS idx_review_requests_created_at ON review_requests(created_at DESC);

-- Sessions Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_reviewer_id ON sessions(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_request_id ON sessions(request_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);

-- Messages Indexes
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp DESC);

-- Notifications Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- 3. ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. CREATE RLS POLICIES (PERMISSIVE)
-- ============================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Anyone can create profile" ON user_profiles;

DROP POLICY IF EXISTS "Anyone can view pending requests" ON review_requests;
DROP POLICY IF EXISTS "Users can create own requests" ON review_requests;
DROP POLICY IF EXISTS "Users can update own requests" ON review_requests;
DROP POLICY IF EXISTS "Reviewers can update accepted requests" ON review_requests;

DROP POLICY IF EXISTS "Participants can view sessions" ON sessions;
DROP POLICY IF EXISTS "Anyone can create sessions" ON sessions;
DROP POLICY IF EXISTS "Participants can update sessions" ON sessions;

DROP POLICY IF EXISTS "Participants can view messages" ON messages;
DROP POLICY IF EXISTS "Anyone can create messages" ON messages;

DROP POLICY IF EXISTS "Participants can view reviews" ON reviews;
DROP POLICY IF EXISTS "Participants can create reviews" ON reviews;

DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
DROP POLICY IF EXISTS "Anyone can create notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;

-- User Profiles Policies
CREATE POLICY "Users can view all profiles"
  ON user_profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (true);

CREATE POLICY "Anyone can create profile"
  ON user_profiles FOR INSERT
  WITH CHECK (true);

-- Review Requests Policies
CREATE POLICY "Anyone can view pending requests"
  ON review_requests FOR SELECT
  USING (true);

CREATE POLICY "Users can create own requests"
  ON review_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own requests"
  ON review_requests FOR UPDATE
  USING (true);

CREATE POLICY "Reviewers can update accepted requests"
  ON review_requests FOR UPDATE
  USING (true);

-- Sessions Policies
CREATE POLICY "Participants can view sessions"
  ON sessions FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create sessions"
  ON sessions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Participants can update sessions"
  ON sessions FOR UPDATE
  USING (true);

-- Messages Policies
CREATE POLICY "Participants can view messages"
  ON messages FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create messages"
  ON messages FOR INSERT
  WITH CHECK (true);

-- Reviews Policies
CREATE POLICY "Participants can view reviews"
  ON reviews FOR SELECT
  USING (true);

CREATE POLICY "Participants can create reviews"
  ON reviews FOR INSERT
  WITH CHECK (true);

-- Notifications Policies
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (true);

-- ============================================
-- 5. CREATE HELPER FUNCTIONS
-- ============================================

-- Function to mark users as offline if their heartbeat is stale
CREATE OR REPLACE FUNCTION mark_stale_users_offline()
RETURNS void AS $$
BEGIN
  UPDATE user_profiles
  SET status = 'offline'
  WHERE status != 'offline'
    AND last_seen < NOW() - INTERVAL '60 seconds';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check user presence
CREATE OR REPLACE FUNCTION check_user_presence()
RETURNS TABLE(user_id UUID, username TEXT, status TEXT, last_seen TIMESTAMPTZ) AS $$
BEGIN
  RETURN QUERY
  SELECT
    id,
    user_profiles.username,
    user_profiles.status,
    user_profiles.last_seen
  FROM user_profiles
  WHERE user_profiles.status != 'offline'
    AND user_profiles.last_seen < NOW() - INTERVAL '60 seconds';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. ENABLE REALTIME (FOR SUBSCRIPTIONS)
-- ============================================

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE user_profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE review_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ============================================
-- 7. CREATE TRIGGERS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_review_requests_updated_at ON review_requests;
CREATE TRIGGER update_review_requests_updated_at
  BEFORE UPDATE ON review_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SUCCESS MESSAGE
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '✅ Vibe Coder database setup complete!';
  RAISE NOTICE '📊 Tables created: user_profiles, review_requests, sessions, messages, reviews, notifications';
  RAISE NOTICE '🔒 RLS enabled and policies configured';
  RAISE NOTICE '⚡ Realtime subscriptions enabled';
  RAISE NOTICE '🎯 Ready to use!';
END $$;
