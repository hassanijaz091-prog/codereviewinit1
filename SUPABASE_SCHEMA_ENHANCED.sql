-- ============================================
-- VIBE CODER: ENHANCED DATABASE SCHEMA
-- Production-Grade Code Review Platform
-- ============================================
-- Features:
-- ✅ User authentication (email/password)
-- ✅ User profiles (avatar, bio, skills, timezone)
-- ✅ Online/offline presence tracking
-- ✅ Review request acceptance/declining
-- ✅ Resolution tracking (resolved/unresolved/partial)
-- ✅ Session ratings and feedback
-- ✅ Reviewer statistics and reputation
-- ✅ Code snippet storage
-- ✅ Time tracking
-- ✅ Review history analytics
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- TABLE 1: USER_PROFILES (Enhanced with authentication)
-- ============================================

CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Authentication
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, -- bcrypt hashed password

    -- Profile Information
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    timezone TEXT DEFAULT 'UTC',

    -- Role and Status
    role TEXT NOT NULL CHECK (role IN ('reviewer', 'user', 'both')),
    status TEXT NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'in_session', 'away')),
    availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'do_not_disturb')),

    -- Skills and Expertise (for reviewers)
    skills TEXT[], -- e.g., ['JavaScript', 'React', 'Node.js']
    expertise_level TEXT CHECK (expertise_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
    languages_spoken TEXT[], -- e.g., ['English', 'Spanish']

    -- Statistics
    total_reviews_given INTEGER DEFAULT 0, -- for reviewers
    total_reviews_received INTEGER DEFAULT 0, -- for users
    total_sessions INTEGER DEFAULT 0,
    total_hours_helped DECIMAL(10, 2) DEFAULT 0.0,
    average_rating DECIMAL(3, 2) DEFAULT 0.0, -- 0.00 to 5.00
    response_time_avg_minutes INTEGER DEFAULT 0, -- average time to respond
    resolution_rate DECIMAL(5, 2) DEFAULT 0.0, -- percentage of resolved sessions

    -- Reputation and Gamification
    reputation_score INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    badges TEXT[], -- e.g., ['Quick Responder', 'Problem Solver']

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_active TIMESTAMPTZ NOT NULL DEFAULT NOW(),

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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_username ON user_profiles(username);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_status ON user_profiles(status);
CREATE INDEX IF NOT EXISTS idx_user_profiles_skills ON user_profiles USING GIN(skills);

-- ============================================
-- TABLE 2: REVIEW_REQUESTS (Enhanced)
-- ============================================

CREATE TABLE IF NOT EXISTS review_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Request Details
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,

    -- Problem Description
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    code_snippet TEXT, -- actual code that needs review
    programming_language TEXT, -- e.g., 'JavaScript', 'Python'
    framework TEXT, -- e.g., 'React', 'Django'

    -- Categorization
    category TEXT, -- e.g., 'Bug Fix', 'Code Review', 'Architecture', 'Performance'
    tags TEXT[], -- e.g., ['async', 'api', 'database']
    urgency TEXT DEFAULT 'normal' CHECK (urgency IN ('low', 'normal', 'high', 'urgent')),
    estimated_time_minutes INTEGER, -- how long user thinks it will take

    -- Status Tracking
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'cancelled', 'completed')),

    -- Reviewer Assignment
    accepted_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    accepted_at TIMESTAMPTZ,
    reviewer_name TEXT,

    -- Rejection Tracking
    rejected_by UUID[] DEFAULT '{}', -- array of reviewer IDs who rejected
    rejection_reasons TEXT[], -- reasons for rejection

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- auto-expire after X hours
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_review_requests_user_id ON review_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_review_requests_status ON review_requests(status);
CREATE INDEX IF NOT EXISTS idx_review_requests_accepted_by ON review_requests(accepted_by);
CREATE INDEX IF NOT EXISTS idx_review_requests_category ON review_requests(category);
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency ON review_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_review_requests_language ON review_requests(programming_language);
CREATE INDEX IF NOT EXISTS idx_review_requests_tags ON review_requests USING GIN(tags);

-- ============================================
-- TABLE 3: SESSIONS (Enhanced with resolution tracking)
-- ============================================

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Participants
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    reviewer_name TEXT NOT NULL,

    -- Session Details
    request_id UUID REFERENCES review_requests(id) ON DELETE SET NULL,
    title TEXT,
    category TEXT,
    programming_language TEXT,

    -- Collaboration
    live_share_url TEXT,
    repository_url TEXT, -- GitHub/GitLab repo URL

    -- Status and Resolution
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
    resolution_status TEXT CHECK (resolution_status IN ('resolved', 'unresolved', 'partial', 'no_response')),
    resolution_notes TEXT, -- notes about what was resolved

    -- Issues and Solutions
    issues_identified TEXT[], -- list of problems found
    solutions_provided TEXT[], -- list of solutions given
    code_changes_count INTEGER DEFAULT 0, -- number of code changes made

    -- Metrics
    duration_minutes INTEGER, -- calculated from ended_at - started_at
    response_time_minutes INTEGER, -- time from request to first response
    messages_count INTEGER DEFAULT 0,

    -- Timestamps
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_reviewer_id ON sessions(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_request_id ON sessions(request_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_sessions_resolution_status ON sessions(resolution_status);
CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON sessions(started_at DESC);

-- ============================================
-- TABLE 4: MESSAGES (Enhanced)
-- ============================================

CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Message Details
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('reviewer', 'user')),

    -- Content
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'code', 'image', 'file', 'system')),

    -- Code-specific
    code_language TEXT, -- if message_type is 'code'

    -- Metadata
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMPTZ,
    is_deleted BOOLEAN DEFAULT FALSE,

    -- Read Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,

    -- Timestamp
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);

-- ============================================
-- TABLE 5: REVIEWS (Ratings and Feedback)
-- ============================================

CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Relationships
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,

    -- Ratings (1-5 stars)
    reviewer_rating INTEGER CHECK (reviewer_rating >= 1 AND reviewer_rating <= 5), -- user rates reviewer
    user_rating INTEGER CHECK (user_rating >= 1 AND user_rating <= 5), -- reviewer rates user
    session_rating INTEGER CHECK (session_rating >= 1 AND session_rating <= 5), -- overall session

    -- Specific Ratings
    helpfulness_rating INTEGER CHECK (helpfulness_rating >= 1 AND helpfulness_rating <= 5),
    communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
    expertise_rating INTEGER CHECK (expertise_rating >= 1 AND expertise_rating <= 5),
    speed_rating INTEGER CHECK (speed_rating >= 1 AND speed_rating <= 5),

    -- Feedback
    reviewer_feedback TEXT, -- user's feedback about reviewer
    user_feedback TEXT, -- reviewer's feedback about user

    -- Recommendations
    would_recommend_reviewer BOOLEAN,
    would_work_again BOOLEAN,

    -- Tags
    positive_tags TEXT[], -- e.g., ['patient', 'knowledgeable', 'clear']
    negative_tags TEXT[], -- e.g., ['slow', 'unclear']

    -- Timestamp
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reviews_session_id ON reviews(session_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);

-- ============================================
-- TABLE 6: REVIEWER_AVAILABILITY (Schedule)
-- ============================================

CREATE TABLE IF NOT EXISTS reviewer_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reviewer_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,

    -- Day of Week (0 = Sunday, 6 = Saturday)
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),

    -- Time Range (in reviewer's timezone)
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    -- Active/Inactive
    is_active BOOLEAN DEFAULT TRUE,

    UNIQUE(reviewer_id, day_of_week, start_time)
);

CREATE INDEX IF NOT EXISTS idx_reviewer_availability_reviewer_id ON reviewer_availability(reviewer_id);

-- ============================================
-- TABLE 7: NOTIFICATIONS
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Recipient
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,

    -- Notification Details
    type TEXT NOT NULL, -- e.g., 'review_request', 'session_started', 'message_received'
    title TEXT NOT NULL,
    message TEXT NOT NULL,

    -- Related Entities
    related_session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    related_request_id UUID REFERENCES review_requests(id) ON DELETE SET NULL,
    related_user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,

    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,

    -- Action URL
    action_url TEXT,

    -- Timestamp
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- TABLE 8: SESSION_LOGS (Audit Trail)
-- ============================================

CREATE TABLE IF NOT EXISTS session_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,

    -- Event Details
    event_type TEXT NOT NULL, -- e.g., 'started', 'message_sent', 'code_shared', 'ended'
    event_data JSONB, -- flexible data storage
    actor_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,

    -- Timestamp
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_session_logs_session_id ON session_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_session_logs_created_at ON session_logs(created_at DESC);

-- ============================================
-- REALTIME PUBLICATION
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE user_profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE review_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviewer_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_logs ENABLE ROW LEVEL SECURITY;

-- For development: Allow all operations
-- TODO: Tighten these policies for production

CREATE POLICY "Allow all on user_profiles" ON user_profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on review_requests" ON review_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on sessions" ON sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on messages" ON messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on reviews" ON reviews FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on reviewer_availability" ON reviewer_availability FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on notifications" ON notifications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on session_logs" ON session_logs FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- FUNCTIONS: Auto-update timestamps and stats
-- ============================================

-- Function: Update last_seen on activity
CREATE OR REPLACE FUNCTION update_user_last_seen()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE user_profiles
    SET last_seen = NOW(), last_active = NOW()
    WHERE id = NEW.user_id OR id = NEW.sender_id OR id = NEW.reviewer_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER trigger_update_last_seen_on_review_request
    AFTER INSERT ON review_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_user_last_seen();

CREATE TRIGGER trigger_update_last_seen_on_message
    AFTER INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_user_last_seen();

-- Function: Calculate session duration on end
CREATE OR REPLACE FUNCTION calculate_session_duration()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.ended_at IS NOT NULL AND OLD.ended_at IS NULL THEN
        NEW.duration_minutes := EXTRACT(EPOCH FROM (NEW.ended_at - NEW.started_at)) / 60;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calculate_duration
    BEFORE UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION calculate_session_duration();

-- Function: Update reviewer stats after session
CREATE OR REPLACE FUNCTION update_reviewer_stats()
RETURNS TRIGGER AS $$
DECLARE
    avg_rating DECIMAL(3,2);
    total_sessions INTEGER;
    resolved_count INTEGER;
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Update total sessions
        UPDATE user_profiles
        SET total_reviews_given = total_reviews_given + 1,
            total_sessions = total_sessions + 1,
            total_hours_helped = total_hours_helped + (NEW.duration_minutes / 60.0)
        WHERE id = NEW.reviewer_id;

        UPDATE user_profiles
        SET total_reviews_received = total_reviews_received + 1,
            total_sessions = total_sessions + 1
        WHERE id = NEW.user_id;

        -- Update resolution rate
        SELECT COUNT(*) INTO resolved_count
        FROM sessions
        WHERE reviewer_id = NEW.reviewer_id
        AND resolution_status = 'resolved';

        SELECT COUNT(*) INTO total_sessions
        FROM sessions
        WHERE reviewer_id = NEW.reviewer_id
        AND status = 'completed';

        IF total_sessions > 0 THEN
            UPDATE user_profiles
            SET resolution_rate = (resolved_count::DECIMAL / total_sessions::DECIMAL) * 100
            WHERE id = NEW.reviewer_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_reviewer_stats
    AFTER UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_reviewer_stats();

-- Function: Update average rating after review
CREATE OR REPLACE FUNCTION update_average_rating()
RETURNS TRIGGER AS $$
DECLARE
    avg_reviewer_rating DECIMAL(3,2);
BEGIN
    -- Update reviewer's average rating
    SELECT AVG(reviewer_rating) INTO avg_reviewer_rating
    FROM reviews
    WHERE reviewer_id = NEW.reviewer_id
    AND reviewer_rating IS NOT NULL;

    UPDATE user_profiles
    SET average_rating = COALESCE(avg_reviewer_rating, 0.0)
    WHERE id = NEW.reviewer_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_average_rating
    AFTER INSERT OR UPDATE ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_average_rating();

-- ============================================
-- VIEWS: Useful Analytics Views
-- ============================================

-- View: Reviewer Statistics
CREATE OR REPLACE VIEW reviewer_stats AS
SELECT
    up.id,
    up.username,
    up.full_name,
    up.average_rating,
    up.total_reviews_given,
    up.total_hours_helped,
    up.resolution_rate,
    up.response_time_avg_minutes,
    COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'active') as active_sessions,
    COUNT(DISTINCT rr.id) FILTER (WHERE rr.status = 'pending') as pending_requests
FROM user_profiles up
LEFT JOIN sessions s ON up.id = s.reviewer_id
LEFT JOIN review_requests rr ON up.id = rr.accepted_by
WHERE up.role IN ('reviewer', 'both')
GROUP BY up.id, up.username, up.full_name, up.average_rating,
         up.total_reviews_given, up.total_hours_helped,
         up.resolution_rate, up.response_time_avg_minutes;

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================

-- Insert sample reviewer (password: "password123")
-- INSERT INTO user_profiles (
--     email, username, password_hash, full_name, role, skills, expertise_level
-- ) VALUES (
--     'reviewer@test.com',
--     'expert_reviewer',
--     '$2a$10$rKXVZJWgRKmW4K4WmwGfNepbmYZcYWzQeGkYQMZ1vRxBKQqLGYmX6', -- password123
--     'Expert Reviewer',
--     'reviewer',
--     ARRAY['JavaScript', 'React', 'Node.js', 'TypeScript'],
--     'expert'
-- );

-- ============================================
-- NOTES FOR PRODUCTION
-- ============================================

-- 1. Update RLS policies for security:
--    - Users can only see their own profile
--    - Reviewers can see pending requests
--    - Only participants can see session messages
--
-- 2. Enable Realtime in Supabase Dashboard:
--    Database → Replication → Enable for all tables
--
-- 3. Set up email auth in Supabase Dashboard:
--    Authentication → Providers → Enable Email
--
-- 4. Configure SMTP for email notifications
--
-- 5. Add rate limiting for API requests
--
-- 6. Set up backup schedule
--
-- 7. Monitor performance and add indexes as needed

-- ============================================
-- END OF SCHEMA
-- ============================================
