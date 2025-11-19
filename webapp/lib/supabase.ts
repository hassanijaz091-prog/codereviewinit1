import { createClient, RealtimeChannel } from '@supabase/supabase-js';
import type {
  User,
  ReviewRequest,
  Session,
  ChatMessage,
  UserRole,
  UserStatus,
  PresenceState
} from './types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Create Supabase client only if configured, otherwise create a dummy client
// This prevents errors when Supabase is not set up
let supabaseClient: any = null;

try {
  if (supabaseUrl && supabaseAnonKey && supabaseUrl !== '' && supabaseAnonKey !== '') {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }
} catch (error) {
  console.warn('Supabase client creation failed. Running in offline mode.');
}

// Export a safe client that won't throw errors
export const supabase = supabaseClient || {
  from: () => ({
    select: () => ({ data: null, error: new Error('Supabase not configured') }),
    insert: () => ({ data: null, error: new Error('Supabase not configured') }),
    update: () => ({ data: null, error: new Error('Supabase not configured') }),
    upsert: () => ({ data: null, error: new Error('Supabase not configured') }),
  }),
  channel: () => ({
    on: () => ({ subscribe: () => ({}) }),
    subscribe: () => ({}),
    unsubscribe: () => {},
    track: () => Promise.resolve(),
    presenceState: () => ({}),
  }),
};

// ============================================
// USER MANAGEMENT
// ============================================

/**
 * Create or update a user
 */
export async function upsertUser(userId: string, name: string, role: UserRole): Promise<User> {
  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({
      id: userId,
      name,
      role,
      status: 'online' as UserStatus,
      last_seen: new Date().toISOString(),
    }, {
      onConflict: 'id'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update user status (online, offline, in_session)
 */
export async function updateUserStatus(userId: string, status: UserStatus): Promise<User> {
  const { data, error } = await supabase
    .from('user_profiles')
    .update({
      status,
      last_seen: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get all users (for reviewer dashboard)
 */
export async function getAllUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .order('status', { ascending: false }) // online users first
    .order('last_seen', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return null;
  return data;
}

// ============================================
// REVIEW REQUEST MANAGEMENT
// ============================================

/**
 * Create a new review request (user asks for help)
 */
export async function createReviewRequest(userId: string, userName: string): Promise<ReviewRequest> {
  const { data, error } = await supabase
    .from('review_requests')
    .insert({
      user_id: userId,
      user_name: userName,
      status: 'pending',
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Accept a review request (reviewer accepts)
 */
export async function acceptReviewRequest(requestId: string, reviewerId: string): Promise<ReviewRequest> {
  const { data, error } = await supabase
    .from('review_requests')
    .update({
      status: 'accepted',
      accepted_by: reviewerId,
      accepted_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get all pending review requests
 */
export async function getPendingReviewRequests(): Promise<ReviewRequest[]> {
  const { data, error } = await supabase
    .from('review_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

/**
 * Get review requests for a specific user
 */
export async function getReviewRequestsByUser(userId: string): Promise<ReviewRequest[]> {
  const { data, error } = await supabase
    .from('review_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ============================================
// SESSION MANAGEMENT
// ============================================

/**
 * Create a new review session
 */
export async function createReviewSession(
  userId: string,
  userName: string,
  reviewerId: string,
  reviewerName: string,
  liveShareUrl?: string
): Promise<Session> {
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      user_id: userId,
      reviewer_id: reviewerId,
      user_name: userName,
      reviewer_name: reviewerName,
      live_share_url: liveShareUrl,
      status: 'active',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update session with Live Share URL
 */
export async function updateSessionLiveShareUrl(sessionId: string, liveShareUrl: string): Promise<Session> {
  const { data, error } = await supabase
    .from('sessions')
    .update({
      live_share_url: liveShareUrl,
    })
    .eq('id', sessionId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * End a review session
 */
export async function endReviewSession(sessionId: string): Promise<Session> {
  const { data, error } = await supabase
    .from('sessions')
    .update({
      status: 'completed',
      ended_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get active session for a user or reviewer
 */
export async function getActiveSession(userId: string): Promise<Session | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('status', 'active')
    .or(`user_id.eq.${userId},reviewer_id.eq.${userId}`)
    .single();

  if (error) return null;
  return data;
}

// ============================================
// MESSAGE MANAGEMENT
// ============================================

/**
 * Send a chat message
 */
export async function sendChatMessage(
  sessionId: string,
  senderId: string,
  senderName: string,
  senderRole: UserRole,
  content: string
): Promise<ChatMessage> {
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

  if (error) throw error;
  return data;
}

/**
 * Get all messages for a session
 */
export async function getSessionMessages(sessionId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('timestamp', { ascending: true });

  if (error) throw error;
  return data || [];
}

// ============================================
// REAL-TIME SUBSCRIPTIONS
// ============================================

/**
 * Subscribe to user presence changes
 */
export function subscribeToUserPresence(callback: (users: User[]) => void): RealtimeChannel {
  return supabase
    .channel('users')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'users',
    }, async () => {
      // Fetch updated user list
      const users = await getAllUsers();
      callback(users);
    })
    .subscribe();
}

/**
 * Subscribe to review request changes (for notifications)
 */
export function subscribeToReviewRequests(callback: (request: ReviewRequest) => void): RealtimeChannel {
  return supabase
    .channel('review_requests')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'review_requests',
    }, (payload) => {
      callback(payload.new as ReviewRequest);
    })
    .subscribe();
}

/**
 * Subscribe to messages in a session (for chat)
 */
export function subscribeToSessionMessages(sessionId: string, callback: (message: ChatMessage) => void): RealtimeChannel {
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

/**
 * Track presence (online/offline status)
 * Uses Supabase Presence API for real-time user tracking
 */
export function trackPresence(userId: string, name: string, role: UserRole): RealtimeChannel {
  const channel = supabase.channel('online_users', {
    config: {
      presence: {
        key: userId,
      },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const presenceState = channel.presenceState();
      console.log('Presence state:', presenceState);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: userId,
          name,
          role,
          online_at: new Date().toISOString(),
        } as PresenceState);
      }
    });

  return channel;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if Supabase is configured
 */
export function isSupabaseConfigured(): boolean {
  return supabaseClient !== null;
}
