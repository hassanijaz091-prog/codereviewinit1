# Supabase Setup Guide

Complete guide to set up Supabase for vibe-coder platform.

---

## 🚀 Quick Start (5 Minutes)

### 1. Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Click "Start your project"
3. Create a new organization (if needed)
4. Click "New Project"
5. Fill in:
   - **Name**: `vibe-coder`
   - **Database Password**: (save this securely!)
   - **Region**: Choose closest to you
   - **Pricing Plan**: Free tier is fine
6. Click "Create new project"
7. Wait ~2 minutes for setup

---

### 2. Get Your Credentials

Once the project is ready:

1. Go to **Settings** → **API**
2. Copy these values:

```
Project URL: https://YOUR_PROJECT_ID.supabase.co
anon/public key: eyJhbGci...
```

3. Create `.env` file in `/webapp`:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...YOUR_ANON_KEY...
```

---

### 3. Run Database Setup

1. In Supabase Dashboard, go to **SQL Editor**
2. Click **"+ New query"**
3. Copy the entire contents of `SUPABASE_COMPLETE_SETUP.sql`
4. Paste in the SQL Editor
5. Click **"Run"** (or press Cmd+Enter)

You should see:
```
✅ Database setup complete!
🚀 Ready to use!
```

---

### 4. Verify Setup

Run this query in SQL Editor:

```sql
SELECT
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'review_requests'
  AND column_name IN ('error_location', 'urgency', 'tech_stack', 'live_share_url')
ORDER BY column_name;
```

Should return 4 rows showing these columns exist.

---

## 📊 Database Schema

### Tables Created

1. **user_profiles**
   - User authentication and profile data
   - Skills, expertise level, statistics
   - Gamification (reputation, level, badges)

2. **review_requests**
   - Code review requests from users
   - Urgency levels (low, medium, high)
   - Tech stack tagging
   - Error location tracking
   - Live Share URL for collaboration

3. **sessions**
   - Active review sessions
   - Duration tracking
   - Session status management

4. **messages**
   - Real-time chat during sessions
   - Message history

5. **reviews**
   - Post-session ratings and feedback
   - Reviewer performance tracking

6. **notifications**
   - System notifications
   - Real-time alerts

---

## 🔐 Row Level Security (RLS)

All tables have RLS enabled with these policies:

### user_profiles
- Anyone can create a profile (signup)
- Users can view all profiles
- Users can only update their own profile

### review_requests
- Anyone can view pending requests
- Users can create their own requests
- Users can update their own requests
- Reviewers can update requests they've accepted

### sessions
- Anyone can create sessions
- Participants can view their own sessions
- Participants can update their sessions

### messages
- Anyone can create messages
- Participants can view messages in their sessions

### reviews
- Participants can create reviews
- Participants can view their reviews

### notifications
- Users can view their own notifications
- Anyone can create notifications
- Users can update their own notifications

---

## ⚡ Real-time Subscriptions

Enabled on these tables:
- `review_requests` - Live status updates
- `sessions` - Session state changes
- `messages` - Real-time chat
- `notifications` - Instant alerts

---

## 🗂️ Key Columns

### review_requests

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Request creator |
| user_name | text | Creator's name |
| title | text | Request title |
| description | text | Problem description |
| **error_location** | text | Where the error is (e.g., "src/app.ts:42") |
| **urgency** | text | Priority: 'low', 'medium', 'high' |
| **tech_stack** | text[] | Technologies used |
| **live_share_url** | text | VS Code Live Share URL |
| code_snippet | text | Optional code sample |
| programming_language | text | Main language |
| framework | text | Framework (if any) |
| status | text | 'pending', 'claimed', 'live', 'completed' |
| accepted_by_id | uuid | Reviewer who claimed it |
| accepted_by_name | text | Reviewer's name |
| created_at | timestamptz | When created |
| updated_at | timestamptz | Last updated |

---

## 🔧 Troubleshooting

### Error: Column doesn't exist

**Solution:** Run `SUPABASE_COMPLETE_SETUP.sql` in SQL Editor

### Error: PGRST204 (schema cache)

**Solution:** Run this to refresh cache:

```sql
NOTIFY pgrst, 'reload schema';
```

### Error: Row level security

**Solution:** Check RLS policies are created:

```sql
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE schemaname = 'public';
```

### Error: Urgency check constraint

**Solution:** Run `FIX_URGENCY_CONSTRAINT.sql`

---

## 📱 Testing the Setup

### 1. Test User Creation

```sql
INSERT INTO user_profiles (
  email, username, password_hash, full_name, role
) VALUES (
  'test@example.com',
  'testuser',
  'hashed_password_here',
  'Test User',
  'user'
);
```

### 2. Test Request Creation

```sql
INSERT INTO review_requests (
  user_id, user_name, title, description,
  error_location, urgency, tech_stack, status
) VALUES (
  (SELECT id FROM user_profiles WHERE username = 'testuser'),
  'Test User',
  'Test Request',
  'Testing the setup',
  'src/test.ts:10',
  'medium',
  ARRAY['TypeScript', 'React'],
  'pending'
);
```

### 3. Verify

```sql
SELECT * FROM review_requests
WHERE user_name = 'Test User';
```

Should return the test request with all columns populated.

---

## 🚀 Environment Variables

Required in `/webapp/.env`:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE

# Optional: Google Gemini API (for AI features)
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
```

**Never commit `.env` to git!** (Already in `.gitignore`)

---

## 📚 Additional Resources

- **Supabase Docs**: https://supabase.com/docs
- **PostgreSQL Docs**: https://www.postgresql.org/docs/
- **Row Level Security**: https://supabase.com/docs/guides/auth/row-level-security
- **Realtime**: https://supabase.com/docs/guides/realtime

---

## 🆘 Support

If you encounter issues:

1. Check the SQL files in the repo:
   - `SUPABASE_COMPLETE_SETUP.sql` - Main setup
   - `FIX_URGENCY_CONSTRAINT.sql` - Fix urgency issues
   - `DROP_BAD_TRIGGERS.sql` - Remove problematic triggers
   - `VERIFY_SETUP.sql` - Verify everything works

2. Check browser console for detailed errors

3. Verify environment variables are set correctly

4. Ensure Supabase project is active and not paused

---

## ✅ Checklist

- [ ] Supabase project created
- [ ] Environment variables set in `.env`
- [ ] `SUPABASE_COMPLETE_SETUP.sql` executed
- [ ] All 4 columns verified in review_requests
- [ ] Schema cache refreshed
- [ ] Test request created successfully
- [ ] Real-time subscriptions working
- [ ] RLS policies enabled

---

**Once complete, your vibe-coder platform is ready to use!** 🎉
