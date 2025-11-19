// ============================================
// USER & ROLE MANAGEMENT
// ============================================

export type UserRole = 'reviewer' | 'user';
export type UserStatus = 'online' | 'offline' | 'in_session';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string;
  created_at: string;
  last_seen: string;
}

// ============================================
// REVIEW REQUESTS
// ============================================

export type ReviewRequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export interface ReviewRequest {
  id: string;
  user_id: string;
  user_name: string;
  status: ReviewRequestStatus;
  created_at: string;
  accepted_by?: string; // reviewer_id
  accepted_at?: string;
}

// ============================================
// SESSIONS (Updated for reviewer/user matching)
// ============================================

export type SessionStatus = 'active' | 'completed';

export interface Session {
  id: string;
  user_id: string;
  reviewer_id: string;
  user_name: string;
  reviewer_name: string;
  live_share_url?: string;
  status: SessionStatus;
  started_at: string;
  ended_at?: string;
}

// ============================================
// CHAT MESSAGES
// ============================================

export interface ChatMessage {
  id: string;
  session_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  content: string;
  timestamp: string;
}

// ============================================
// PRESENCE TRACKING
// ============================================

export interface PresenceState {
  user_id: string;
  name: string;
  role: UserRole;
  online_at: string;
}

// ============================================
// REAL-TIME EVENTS
// ============================================

export interface UserPresenceUpdate {
  type: 'user_online' | 'user_offline' | 'user_in_session';
  user: User;
}

export interface ReviewRequestEvent {
  type: 'review_request_created' | 'review_request_accepted' | 'review_request_completed';
  request: ReviewRequest;
}

export interface SessionEvent {
  type: 'session_started' | 'session_ended';
  session: Session;
}

export interface ChatEvent {
  type: 'message_received';
  message: ChatMessage;
}

// ============================================
// LEGACY TYPES (keeping for backward compatibility)
// ============================================

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface CodeUpdate {
  id: string;
  sessionId: string;
  filePath: string;
  summary: string;
  timestamp: Date;
}

export interface GenerateRequest {
  prompt: string;
  language?: string;
}

export interface GenerateResponse {
  code: string;
  language: string;
}

export interface SummarizeRequest {
  oldCode: string;
  newCode: string;
  filePath: string;
}

export interface SummarizeResponse {
  summary: string;
}
