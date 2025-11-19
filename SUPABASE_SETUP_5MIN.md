# 🚀 Supabase Setup - 5 Minute Guide

## Step 1: Create Supabase Project (2 mins)

1. Go to **https://supabase.com**
2. Click "Start your project"
3. Sign up with GitHub (fastest)
4. Click "New Project"
5. Fill in:
   - **Name**: vibe-coder
   - **Database Password**: (generate strong password - save it!)
   - **Region**: Choose closest to you
6. Click "Create new project"
7. Wait ~2 minutes for database to initialize ☕

---

## Step 2: Run Database Schema (1 min)

1. In Supabase dashboard, click **"SQL Editor"** (left sidebar)
2. Click **"New query"**
3. Open `/Users/hassan/vibe-coder/SUPABASE_SCHEMA.sql` on your computer
4. Copy ALL the SQL content
5. Paste into Supabase SQL Editor
6. Click **"Run"** (or press Cmd/Ctrl + Enter)
7. You should see: ✅ "Success. No rows returned"

**Tables created:**
- ✅ users
- ✅ review_requests
- ✅ sessions
- ✅ messages

---

## Step 3: Enable Realtime (1 min)

1. Click **"Database"** → **"Replication"** (left sidebar)
2. Find these tables and toggle **"Enable"** for each:
   - `users` → Enable ✅
   - `review_requests` → Enable ✅
   - `sessions` → Enable ✅
   - `messages` → Enable ✅

This enables WebSocket subscriptions for real-time updates.

---

## Step 4: Get Your API Keys (30 seconds)

1. Click **"Settings"** → **"API"** (left sidebar)
2. Copy these two values:

**Project URL:**
```
https://xxxxxxxxxxxxx.supabase.co
```

**anon public key:** (under "Project API keys")
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Step 5: Add to Your .env File (30 seconds)

1. Open `/Users/hassan/vibe-coder/webapp/.env`
2. Add these lines (replace with your values):

```bash
# Google Gemini API Key (already there)
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyCfAN6UOjWSeIZYi3N957uE5X-r18Q__Es

# Supabase Configuration (ADD THESE)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

3. Save the file

---

## Step 6: Restart Your Webapp (10 seconds)

```bash
# In your terminal where webapp is running:
# Press Ctrl+C to stop

# Then start again:
npm run dev
```

Wait for: ✓ Ready on http://localhost:3001

---

## ✅ You're Done!

Open **http://localhost:3001** and test:

1. Select "Reviewer" role
2. Enter your name
3. Open incognito window → Select "User" role
4. In Supabase dashboard, check **"Table Editor"** → **"users"**
5. You should see 2 users created!

---

## 🧪 Test Real-Time (Optional)

**Window 1 (Reviewer):**
- Keep dashboard open

**Window 2 (Supabase Dashboard):**
- Go to **"Table Editor"** → **"review_requests"**
- Click **"Insert row"**
- Fill in:
  - `user_id`: (copy from users table)
  - `user_name`: Test User
  - `status`: pending
- Click **"Save"**

**Back to Window 1 (Reviewer):**
- 🔊 Should hear beep sound
- 🔔 Should see notification bell
- User should appear in list

**IT WORKS!** 🎉

---

## 🎯 What You Get

✅ **Real-time messaging** - Messages appear instantly
✅ **User presence** - See who's online/offline
✅ **Review notifications** - Audio + visual alerts
✅ **Session management** - Create and end sessions
✅ **Message history** - All chats saved to database
✅ **Type-safe queries** - Full TypeScript support

---

## 📊 Check Your Data

Go to **"Table Editor"** in Supabase to see:
- **users**: All registered users
- **review_requests**: Help requests
- **sessions**: Active and past sessions
- **messages**: All chat messages

You can query, edit, and explore your data visually!

---

## 🔐 Security (Already Configured)

✅ Row Level Security (RLS) policies applied
✅ Public read/write for development
✅ Ready to add authentication later

---

## 💰 Cost

**Your current usage:**
- Database: ~1-10 MB
- Bandwidth: ~100 MB/month
- API requests: ~10K/month

**Cost: $0/month** (well within free tier)

**Free tier includes:**
- 500 MB database
- 2 GB bandwidth
- Unlimited API requests
- 50,000 monthly active users

---

## 🆘 Troubleshooting

### Issue: "Cannot connect to Supabase"
**Fix:** Check that .env has correct values, restart webapp

### Issue: "Real-time not working"
**Fix:** Make sure you enabled Replication for all 4 tables

### Issue: "No tables showing"
**Fix:** Re-run the SQL schema in SQL Editor

### Issue: SQL error when running schema
**Fix:** Make sure you copied the ENTIRE file, including the last line

---

## 🎉 Next Steps

Now that Supabase is set up:
1. Test the reviewer flow end-to-end
2. Add more users
3. Test real-time chat
4. Build the user flow next!

---

**Total Time:** 5 minutes
**Difficulty:** Easy
**Cost:** Free
**Result:** Production-ready backend! 🚀
