# 🚀 Vibe Coder - Reviewer System Setup Guide

## Overview

You've successfully transformed Vibe Coder into an **Uber-style reviewer/user matching platform**! This guide will help you set up and test the reviewer flow.

---

## 📋 What's Been Built (Reviewer Flow)

### ✅ Components Created

1. **RoleSelection** - Initial screen to choose Reviewer or User role
2. **ReviewerDashboard** - Shows active users with real-time updates
3. **LiveCommunication** - Chat interface between reviewer and user
4. **Comprehensive Type System** - TypeScript types for all entities
5. **Supabase Integration** - Database schema and helper functions

### ✅ Features Implemented

- **Role Selection**: Users can choose to be a Reviewer or User
- **Real-time User Presence**: See who's online/offline/in session
- **Review Request Notifications**:
  - Visual notifications (pulsing bell icon 🔔)
  - Audio notifications (beep sound)
- **Reviewer Dashboard**: Lists all users with their status
- **Live Chat**: Real-time messaging between reviewer and user
- **Session Management**: Start and end review sessions
- **Persistent User Data**: Stores user info in localStorage and Supabase

---

## 🔧 Setup Instructions

### Step 1: Set Up Supabase (Optional but Recommended)

Supabase provides real-time functionality. The app works without it (with mock data), but for the full experience:

1. **Create a Supabase Project**
   - Go to [https://supabase.com](https://supabase.com)
   - Sign up / Log in
   - Click "New Project"
   - Fill in project details
   - Wait for database to initialize (~2 minutes)

2. **Run the Database Schema**
   - Open your Supabase project dashboard
   - Go to "SQL Editor" (left sidebar)
   - Click "New Query"
   - Copy the contents of `/Users/hassan/vibe-coder/SUPABASE_SCHEMA.sql`
   - Paste into the SQL editor
   - Click "Run"
   - You should see: "Success. No rows returned"

3. **Enable Realtime**
   - Go to "Database" → "Replication" (left sidebar)
   - Find these tables and toggle Realtime ON:
     - `users`
     - `review_requests`
     - `sessions`
     - `messages`

4. **Get Your API Keys**
   - Go to "Settings" → "API" (left sidebar)
   - Copy:
     - `Project URL` (looks like: `https://xxxxx.supabase.co`)
     - `anon public` key (under "Project API keys")

5. **Configure Environment Variables**
   ```bash
   cd /Users/hassan/vibe-coder/webapp
   ```

   Edit `.env` and add:
   ```bash
   # Google Gemini API Key (already there)
   GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyCfAN6UOjWSeIZYi3N957uE5X-r18Q__Es

   # Supabase Configuration
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```

6. **Restart the webapp**
   ```bash
   # Stop the current server (Ctrl+C)
   npm run dev
   ```

---

### Step 2: Test the Reviewer Flow (Without Extension)

You can test the webapp directly in your browser:

1. **Start the webapp** (if not already running):
   ```bash
   cd /Users/hassan/vibe-coder/webapp
   npm run dev
   ```

2. **Open in browser**: http://localhost:3001

3. **Test the flow**:

   **Window 1 - Reviewer:**
   - Open http://localhost:3001
   - Click "Reviewer"
   - Enter name: "Hassan" (or your name)
   - You'll see the Reviewer Dashboard (empty for now)

   **Window 2 - User (in Incognito/Private window):**
   - Open http://localhost:3001 in an incognito window
   - Click "User"
   - Enter name: "Sarah"
   - You'll see "User Dashboard Coming Soon"

4. **Simulate a review request** (manually via Supabase for now):
   - Go to Supabase Dashboard → Table Editor → `review_requests`
   - Click "Insert row"
   - Fill in:
     - `user_id`: Copy the user ID from the `users` table for Sarah
     - `user_name`: Sarah
     - `status`: pending
   - Click "Save"

5. **Watch the magic happen**:
   - In Window 1 (Reviewer), you should:
     - Hear a notification beep
     - See Sarah's name appear with a 🔔 icon
   - Click on Sarah's name
   - You'll enter the chat screen
   - Start messaging!

---

## 🎯 How the Reviewer Flow Works

### 1. **Initial Screen (RoleSelection)**
```
┌─────────────────────────────────────┐
│         VIBE CODER                  │
│                                     │
│   I am a:                          │
│                                     │
│   ┌──────────────┐ ┌─────────────┐│
│   │  REVIEWER👨‍💼│ │   USER👨‍💻  ││
│   └──────────────┘ └─────────────┘│
└─────────────────────────────────────┘
```

### 2. **Reviewer Dashboard**
```
┌─────────────────────────────────────┐
│  ACTIVE USERS WAITING FOR REVIEW    │
├─────────────────────────────────────┤
│                                     │
│  🟢 Sarah                      [🔔]│  ← Pending request (click to help!)
│     Waiting for 2 min...            │
│                                     │
│  🟢 Mike                            │
│     Online, no request              │
│                                     │
│  ⚪ Alex                            │
│     Offline                         │
└─────────────────────────────────────┘
```

### 3. **Live Communication**
```
┌─────────────────────────────────────┐
│  SESSION WITH: Sarah               │
│  Live Share: [Copy URL] [Join]     │
├─────────────────────────────────────┤
│  CHAT                              │
│                                     │
│  Sarah: I need help with...        │
│  Hassan: Sure, let me take a look  │
│  Sarah: Thanks!                    │
│                                     │
│  [Type your message...]  [Send]    │
│                                     │
│  [End Session]                     │
└─────────────────────────────────────┘
```

---

## 🔔 Notification System

### Visual Notifications
- **🔔 Pulsing bell icon** appears next to users with pending requests
- **Red dot animation** on the bell
- **User row highlights** with subtle color
- **Badge shows "NEW REQUEST"**

### Audio Notifications
- **Beep sound** plays when a new request arrives
- **Toggle on/off** with the 🔔/🔕 button in the dashboard
- Uses Web Audio API (no external files needed)

---

## 📊 Data Flow

```
User opens extension
    ↓
Selects role (Reviewer/User)
    ↓
Saved to localStorage + Supabase
    ↓
[IF REVIEWER]
    ↓
Reviewer Dashboard loads
    ↓
Subscribes to real-time updates:
  - User presence (who's online)
  - Review requests (new pings)
    ↓
User sends review request
    ↓
Notification triggers:
  - Audio beep
  - Visual bell icon
    ↓
Reviewer clicks on user
    ↓
Session created in Supabase
    ↓
Live Communication screen opens
    ↓
Real-time chat via Supabase
    ↓
Reviewer can start Live Share
    ↓
End session → Back to dashboard
```

---

## 🚧 What's Next (User Flow)

The **User flow** will be built next, including:
- User dashboard
- "Request Help" button
- Waiting screen while searching for reviewer
- Match notification when reviewer accepts
- Same chat interface

---

## 🛠️ Troubleshooting

### Issue: "No users showing up in dashboard"

**Solution:**
- Make sure Supabase is configured (check `.env`)
- Run the schema SQL in Supabase
- Check browser console for errors
- If no Supabase, it uses mock data (you'll see Hassan and Sarah)

### Issue: "Notifications not working"

**Solution:**
- Check that Realtime is enabled in Supabase (Database → Replication)
- Make sure you're subscribed to the right tables
- Check browser console for WebSocket errors
- Audio notifications require user interaction first (click something on the page)

### Issue: "Can't send messages"

**Solution:**
- Verify Supabase connection
- Check that `messages` table exists
- Ensure session was created properly
- Check browser console for errors

### Issue: "Real-time updates not working"

**Solution:**
- Enable Realtime for all tables in Supabase
- Check WebSocket connection in browser Network tab
- Verify Supabase URL and anon key are correct
- Try refreshing the page

---

## 📁 Files Created

| File | Purpose |
|------|---------|
| `SUPABASE_SCHEMA.sql` | Database schema (run in Supabase) |
| `lib/types.ts` | TypeScript interfaces for all entities |
| `lib/supabase.ts` | Database helper functions |
| `components/RoleSelection.tsx` | Initial role selection screen |
| `components/ReviewerDashboard.tsx` | Reviewer's main dashboard |
| `components/LiveCommunication.tsx` | Chat interface |
| `app/page.tsx` | Main app orchestrator |
| `REVIEWER_SETUP_GUIDE.md` | This guide! |

---

## 🎨 Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes
- **Database**: Supabase (PostgreSQL)
- **Real-time**: Supabase Realtime (WebSockets)
- **State**: React hooks (useState, useEffect)
- **Storage**: localStorage + Supabase

---

## ✅ Testing Checklist

- [ ] Webapp starts successfully (`npm run dev`)
- [ ] Role selection screen appears
- [ ] Can select "Reviewer" role
- [ ] Name input works
- [ ] Reviewer dashboard loads
- [ ] Mock users appear (if no Supabase)
- [ ] Real users appear (if Supabase configured)
- [ ] Can click on user with pending request
- [ ] Chat screen opens
- [ ] Can send messages
- [ ] Messages appear in real-time
- [ ] Can copy Live Share URL
- [ ] Can end session
- [ ] Returns to dashboard after ending
- [ ] Logout works
- [ ] User persists after refresh

---

## 🎉 Success!

You now have a fully functional **Uber-style reviewer matching system** for the reviewer side!

**Next Steps:**
1. Set up Supabase for full real-time experience
2. Test the reviewer flow
3. Build the user flow (coming next)

---

## 📞 Need Help?

- Check the browser console for errors
- Verify Supabase configuration
- Ensure all dependencies are installed (`npm install`)
- Make sure webapp is running on port 3001

---

**Happy Reviewing! 🚀**
