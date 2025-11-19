// ============================================
// CORE SUPABASE OPERATIONS (Enhanced)
// Essential functions for the enhanced schema
// ============================================

import { supabase } from './supabase';
import type {
  UserProfile,
  ReviewRequest,
  Session,
  ChatMessage,
  Review,
  EndSessionData,
  SubmitReviewData,
  CreateReviewRequestData,
  ResolutionStatus,
} from './types-enhanced';

// ============================================
// USER PROFILE OPERATIONS
// ============================================

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }

  return data as UserProfile;
}

export async function updateUserStatus(userId: string, status: string) {
  return await supabase
    .from('user_profiles')
    .update({ status, last_active: new Date().toISOString() })
    .eq('id', userId);
}

// ============================================
// HEARTBEAT PRESENCE SYSTEM
// ============================================

let heartbeatInterval: NodeJS.Timeout | null = null;

/**
 * Update user's last_seen timestamp (heartbeat ping)
 */
export async function sendHeartbeat(userId: string): Promise<void> {
  try {
    await supabase
      .from('user_profiles')
      .update({
        last_seen: new Date().toISOString(),
        last_active: new Date().toISOString()
      })
      .eq('id', userId);
  } catch (error) {
    console.error('Error sending heartbeat:', error);
  }
}

/**
 * Start the heartbeat interval (sends heartbeat every 30 seconds)
 */
export function startHeartbeat(userId: string): void {
  // Clear any existing interval
  stopHeartbeat();

  // Send initial heartbeat immediately
  sendHeartbeat(userId);

  // Set up interval to send heartbeat every 30 seconds
  heartbeatInterval = setInterval(() => {
    sendHeartbeat(userId);
  }, 30000); // 30 seconds

  console.log(`Heartbeat started for user ${userId}`);
}

/**
 * Stop the heartbeat interval
 */
export function stopHeartbeat(): void {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
    console.log('Heartbeat stopped');
  }
}

/**
 * Mark user as offline and stop heartbeat
 */
export async function markUserOffline(userId: string): Promise<void> {
  stopHeartbeat();
  await updateUserStatus(userId, 'offline');
}

/**
 * Check for stale users and mark them as offline (call periodically from client)
 * This calls the database function to mark users with stale heartbeats as offline
 */
export async function checkAndMarkStaleUsers(): Promise<void> {
  try {
    // Call the PostgreSQL function to mark stale users as offline
    const { error } = await supabase.rpc('mark_stale_users_offline');

    if (error) {
      console.error('Error marking stale users offline:', error);
    }
  } catch (error) {
    console.error('Error checking stale users:', error);
  }
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .order('status', { ascending: false })
    .order('last_seen', { ascending: false });

  if (error) {
    console.error('Error fetching users:', error);
    return [];
  }

  return (data || []) as UserProfile[];
}

// ============================================
// REVIEW REQUEST OPERATIONS
// ============================================

export async function createReviewRequest(
  userId: string,
  userName: string,
  data: CreateReviewRequestData
): Promise<ReviewRequest | null> {
  try {
    // FULL FEATURE MODE - All columns available!
    const insertData = {
      user_id: userId,
      user_name: userName,
      title: data.title,
      description: data.description,
      error_location: data.error_location || null,
      code_snippet: data.code_snippet || null,
      programming_language: data.programming_language || null,
      framework: data.framework || null,
      category: data.category || null,
      tags: data.tags || null,
      urgency: data.urgency || 'medium',
      estimated_time_minutes: data.estimated_time_minutes || null,
      tech_stack: data.tech_stack || null,
      live_share_url: data.live_share_url || null,
      status: 'pending' as const,
    };

    console.log('✨ Creating review request with FULL FEATURES enabled');
    console.log('Data:', insertData);

    const { data: request, error } = await supabase
      .from('review_requests')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('❌ Supabase error creating review request:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);

      // Handle specific errors
      if (error.code === 'PGRST204' || error.code === '42703') {
        console.warn('⚠️ Running in BASIC MODE - some columns missing from database');
        console.warn('📋 To enable full features, run: /Users/hassan/vibe-coder/SUPABASE_COMPLETE_SETUP.sql');
        throw new Error('Database needs migration. App is running in basic mode. Check console for details.');
      }

      if (error.code === '42P01') {
        throw new Error('Table does not exist! Please check your Supabase setup.');
      }

      if (error.code === '23505') {
        throw new Error('Duplicate request. Please try again.');
      }

      if (error.code === '23503') {
        throw new Error('User not found. Please log in again.');
      }

      // Generic error
      throw new Error(error.message || 'Failed to create review request');
    }

    console.log('✅ Review request created successfully:', request.id);
    return request as ReviewRequest;

  } catch (error: any) {
    console.error('💥 Exception creating review request:', error);

    // Show user-friendly error in browser console
    if (error.message.includes('SUPABASE_COMPLETE_SETUP.sql')) {
      console.error('\n\n' + '='.repeat(80));
      console.error('🔧 DATABASE SETUP REQUIRED');
      console.error('='.repeat(80));
      console.error(error.message);
      console.error('='.repeat(80) + '\n\n');
    }

    throw error;
  }
}

export async function getPendingReviewRequests(): Promise<ReviewRequest[]> {
  const { data, error } = await supabase
    .from('review_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching review requests:', error);
    return [];
  }

  return (data || []) as ReviewRequest[];
}

export async function acceptReviewRequest(
  requestId: string,
  reviewerId: string,
  reviewerName: string
): Promise<ReviewRequest | null> {
  const { data, error } = await supabase
    .from('review_requests')
    .update({
      status: 'accepted',
      accepted_by: reviewerId,
      reviewer_name: reviewerName,
      accepted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .single();

  if (error) {
    console.error('Error accepting review request:', error);
    return null;
  }

  return data as ReviewRequest;
}

// ============================================
// SESSION OPERATIONS (With Resolution)
// ============================================

export async function createSession(
  userId: string,
  userName: string,
  reviewerId: string,
  reviewerName: string,
  requestId?: string,
  title?: string
): Promise<Session | null> {
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      user_id: userId,
      reviewer_id: reviewerId,
      user_name: userName,
      reviewer_name: reviewerName,
      request_id: requestId,
      title,
      status: 'active',
      started_at: new Date().toISOString(),
      last_activity_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating session:', error);
    return null;
  }

  return data as Session;
}

export async function endSession(
  sessionId: string,
  endData: EndSessionData
): Promise<Session | null> {
  const { data, error } = await supabase
    .from('sessions')
    .update({
      status: 'completed',
      resolution_status: endData.resolution_status,
      resolution_notes: endData.resolution_notes,
      issues_identified: endData.issues_identified,
      solutions_provided: endData.solutions_provided,
      code_changes_count: endData.code_changes_count || 0,
      ended_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .select()
    .single();

  if (error) {
    console.error('Error ending session:', error);
    return null;
  }

  return data as Session;
}

export async function getActiveSession(userId: string): Promise<Session | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('status', 'active')
    .or(`user_id.eq.${userId},reviewer_id.eq.${userId}`)
    .single();

  if (error) return null;
  return data as Session;
}

// ============================================
// MESSAGE OPERATIONS
// ============================================

export async function sendMessage(
  sessionId: string,
  senderId: string,
  senderName: string,
  senderRole: string,
  content: string
): Promise<ChatMessage | null> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      session_id: sessionId,
      sender_id: senderId,
      sender_name: senderName,
      sender_role: senderRole,
      content,
      timestamp: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Error sending message:', error);
    return null;
  }

  return data as ChatMessage;
}

export async function getSessionMessages(sessionId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('timestamp', { ascending: true });

  if (error) {
    console.error('Error fetching messages:', error);
    return [];
  }

  return (data || []) as ChatMessage[];
}

// ============================================
// REVIEW/FEEDBACK OPERATIONS
// ============================================

export async function submitReview(
  reviewData: SubmitReviewData
): Promise<Review | null> {
  // Get session to determine user_id and reviewer_id
  const { data: session } = await supabase
    .from('sessions')
    .select('user_id, reviewer_id')
    .eq('id', reviewData.session_id)
    .single();

  if (!session) {
    console.error('Session not found');
    return null;
  }

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      ...reviewData,
      reviewer_id: session.reviewer_id,
      user_id: session.user_id,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Error submitting review:', error);
    return null;
  }

  return data as Review;
}

// ============================================
// REAL-TIME SUBSCRIPTIONS
// ============================================

export function subscribeToUserPresence(callback: (users: UserProfile[]) => void) {
  return supabase
    .channel('users_presence')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'user_profiles',
    }, async () => {
      const users = await getAllUsers();
      callback(users);
    })
    .subscribe();
}

export function subscribeToReviewRequests(callback: (request: ReviewRequest) => void) {
  return supabase
    .channel('review_requests_changes')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'review_requests',
    }, (payload) => {
      callback(payload.new as ReviewRequest);
    })
    .subscribe();
}

export function subscribeToSessionMessages(
  sessionId: string,
  callback: (message: ChatMessage) => void
) {
  return supabase
    .channel(`session_messages:${sessionId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `session_id=eq.${sessionId}`,
    }, (payload) => {
      callback(payload.new as ChatMessage);
    })
    .subscribe();
}

// ============================================
// HELPER: Check if Supabase is configured
// ============================================

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && key && url !== '' && key !== '');
}
