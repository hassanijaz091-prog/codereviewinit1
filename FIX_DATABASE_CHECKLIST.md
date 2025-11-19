# Fix Database Error - Complete Checklist

## 🚨 Problem
Error: `PGRST204` - "Could not find the 'error_location' column"

This means the database schema hasn't been updated with the new columns.

---

## ✅ Solution (5 minutes)

### Step 1: Run Complete Setup SQL

1. Open: https://app.supabase.com
2. Select your **vibe-coder** project
3. Click **"SQL Editor"** (left sidebar)
4. Click **"+ New query"**
5. Copy and paste entire contents of: `/Users/hassan/vibe-coder/SUPABASE_COMPLETE_SETUP.sql`
6. Click **"Run"** (or Cmd+Enter)

**Expected output:** ✅ "Vibe Coder database setup complete!"

---

### Step 2: Refresh Schema Cache

Still in SQL Editor:

1. Click **"+ New query"** again
2. Copy and paste entire contents of: `/Users/hassan/vibe-coder/REFRESH_SCHEMA.sql`
3. Click **"Run"**

**Expected output:** 4 rows showing the new columns:
```
error_location | text  | YES
live_share_url | text  | YES
tech_stack     | ARRAY | YES
urgency        | text  | YES
```

---

### Step 3: Verify It Works

In your terminal:

```bash
cd /Users/hassan/vibe-coder/webapp
npx tsx lib/test-db.ts
```

**Expected output:** ✅ "Database schema is correctly configured"

---

### Step 4: Test in Browser

1. Restart your dev server (if running):
   ```bash
   npm run dev
   ```

2. Open: http://localhost:3000

3. Log in as a user

4. Submit a test request

5. Should work with NO errors! ✅

---

## 🔧 If Still Not Working

### Check 1: Verify Columns Exist

Run this in Supabase SQL Editor:

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'review_requests'
ORDER BY column_name;
```

You should see ALL these columns:
- accepted_by_id
- accepted_by_name
- accepted_time
- category
- code_snippet
- completed_time
- created_at
- description
- **error_location** ← Must be here!
- estimated_time_minutes
- framework
- id
- **live_share_url** ← Must be here!
- programming_language
- rating
- review_feedback
- status
- tags
- **tech_stack** ← Must be here!
- title
- **urgency** ← Must be here!
- updated_at
- user_id
- user_name

### Check 2: RLS Policies

If columns exist but still getting errors:

```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'review_requests';

-- Should return: review_requests | t (true)
```

### Check 3: Restart Everything

Sometimes caches need clearing:

1. In Supabase Dashboard → Settings → API → Click "Restart API"
2. In your terminal: Kill dev server (Ctrl+C) and restart: `npm run dev`
3. In browser: Hard refresh (Cmd+Shift+R)

---

## 📞 Still Stuck?

Check the detailed error in browser console:

1. Open browser DevTools (F12 or Cmd+Opt+I)
2. Go to Console tab
3. Look for errors with codes:
   - **PGRST204** = Schema cache issue → Run REFRESH_SCHEMA.sql
   - **42703** = Column doesn't exist → Run SUPABASE_COMPLETE_SETUP.sql
   - **23503** = User doesn't exist → Make sure you're logged in
   - **23505** = Duplicate → Clear old test data

---

## 🎯 Quick Copy Commands

```bash
# Copy setup SQL
cat /Users/hassan/vibe-coder/SUPABASE_COMPLETE_SETUP.sql | pbcopy

# Copy refresh SQL
cat /Users/hassan/vibe-coder/REFRESH_SCHEMA.sql | pbcopy

# Test database
cd /Users/hassan/vibe-coder/webapp && npx tsx lib/test-db.ts

# Restart dev server
cd /Users/hassan/vibe-coder/webapp && npm run dev
```

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ SQL Editor shows "Vibe Coder database setup complete!"
2. ✅ REFRESH_SCHEMA.sql returns 4 rows with new columns
3. ✅ `npx tsx lib/test-db.ts` shows "Database schema is correctly configured"
4. ✅ Webapp lets you submit requests with NO errors
5. ✅ Browser console shows: "✅ Review request created successfully: [id]"

---

## 🚀 After This Works

Your complete vibe-coder platform will be functional:

- ✅ Users can submit requests with urgency + tech stack
- ✅ Reviewers see requests on radar dashboard
- ✅ Peek modal for vetting requests
- ✅ Atomic claim system (no race conditions)
- ✅ Live Share URL handshake
- ✅ Real-time updates everywhere

**Time to test the full flow!** 🎉
