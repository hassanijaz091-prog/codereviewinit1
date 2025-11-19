// ============================================
// ENHANCED TYPES FOR VIBE CODER
// Production-Grade Code Review Platform
// ============================================

// ============================================
// USER PROFILES & AUTHENTICATION
// ============================================

export type UserRole = 'reviewer' | 'user' | 'both';
export type UserStatus = 'online' | 'offline' | 'in_session' | 'away';
export type AvailabilityStatus = 'available' | 'busy' | 'do_not_disturb';
export type ExpertiseLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface UserProfile {
  id: string;

  // Authentication
  email: string;
  username: string;
  password_hash: string; // Never expose to frontend

  // Profile
  full_name: string;
  avatar_url?: string;
  bio?: string;
  timezone: string;

  // Role & Status
  role: UserRole;
  status: UserStatus;
  availability_status: AvailabilityStatus;

  // Skills (for reviewers)
  skills?: string[];
  expertise_level?: ExpertiseLevel;
  languages_spoken?: string[];

  // Statistics
  total_reviews_given: number;
  total_reviews_received: number;
  total_sessions: number;
  total_hours_helped: number;
  average_rating: number;
  response_time_avg_minutes: number;
  resolution_rate: number;

  // Gamification
  reputation_score: number;
  level: number;
  badges?: string[];

  // Timestamps
  created_at: string;
  last_seen: string;
  last_active: string;

  // Account Status
  is_verified: boolean;
  is_premium: boolean;
  is_banned: boolean;
  ban_reason?: string;

  // Preferences
  email_notifications: boolean;
  push_notifications: boolean;
  sound_notifications: boolean;
}

// Client-safe user profile (no sensitive data)
export type UserProfilePublic = Omit<UserProfile, 'password_hash' | 'email'>;

// Login/Signup forms
export interface LoginCredentials {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface SignupData {
  email: string;
  username: string;
  password: string;
  full_name: string;
  role: UserRole;
  skills?: string[];
  expertise_level?: ExpertiseLevel;
  timezone?: string;
}

export interface AuthResponse {
  user: UserProfile | null;
  error?: string;
}

// ============================================
// REVIEW REQUESTS
// ============================================

export type ReviewRequestStatus = 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled' | 'completed' | 'claimed' | 'live';
export type ReviewCategory = 'bug_fix' | 'code_review' | 'architecture' | 'performance' | 'security' | 'best_practices' | 'refactoring' | 'testing' | 'other';
export type UrgencyLevel = 'low' | 'medium' | 'high';

export interface ReviewRequest {
  id: string;

  // Request Details
  user_id: string;
  user_name: string;

  // Problem Description
  title: string;
  description: string;
  error_location?: string; // User's estimate of where the error is (e.g., "Auth logic in login.ts")
  code_snippet?: string;
  programming_language?: string;
  framework?: string;

  // Categorization
  category?: ReviewCategory;
  tags?: string[];
  urgency: UrgencyLevel;
  estimated_time_minutes?: number;
  tech_stack?: string[]; // Technologies/frameworks used (e.g., ["React", "TypeScript", "Node.js"])
  live_share_url?: string; // VS Code Live Share URL for real-time collaboration

  // Status
  status: ReviewRequestStatus;

  // Reviewer Assignment
  accepted_by?: string;
  accepted_at?: string;
  reviewer_name?: string;

  // Rejection Tracking
  rejected_by?: string[];
  rejection_reasons?: string[];

  // Timestamps
  created_at: string;
  expires_at?: string;
  updated_at: string;
}

export interface CreateReviewRequestData {
  title: string;
  description: string;
  error_location?: string;
  code_snippet?: string;
  programming_language?: string;
  framework?: string;
  category?: ReviewCategory;
  tags?: string[];
  urgency?: UrgencyLevel;
  estimated_time_minutes?: number;
  tech_stack?: string[];
  live_share_url?: string;
}

// ============================================
// SESSIONS
// ============================================

export type SessionStatus = 'active' | 'paused' | 'completed' | 'abandoned';
export type ResolutionStatus = 'resolved' | 'unresolved' | 'partial' | 'no_response';

export interface Session {
  id: string;

  // Participants
  user_id: string;
  reviewer_id: string;
  user_name: string;
  reviewer_name: string;

  // Session Details
  request_id?: string;
  title?: string;
  category?: string;
  programming_language?: string;

  // Collaboration
  live_share_url?: string;
  repository_url?: string;

  // Status
  status: SessionStatus;
  resolution_status?: ResolutionStatus;
  resolution_notes?: string;

  // Issues & Solutions
  issues_identified?: string[];
  solutions_provided?: string[];
  code_changes_count: number;

  // Metrics
  duration_minutes?: number;
  response_time_minutes?: number;
  messages_count: number;

  // Timestamps
  started_at: string;
  ended_at?: string;
  last_activity_at: string;
}

export interface EndSessionData {
  resolution_status: ResolutionStatus;
  resolution_notes?: string;
  issues_identified?: string[];
  solutions_provided?: string[];
  code_changes_count?: number;
}

// ============================================
// MESSAGES
// ============================================

export type MessageType = 'text' | 'code' | 'image' | 'file' | 'system';

export interface ChatMessage {
  id: string;
  session_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;

  // Content
  content: string;
  message_type: MessageType;
  code_language?: string;

  // Metadata
  is_edited: boolean;
  edited_at?: string;
  is_deleted: boolean;

  // Read Status
  is_read: boolean;
  read_at?: string;

  // Timestamp
  timestamp: string;
}

export interface SendMessageData {
  content: string;
  message_type?: MessageType;
  code_language?: string;
}

// ============================================
// REVIEWS & FEEDBACK
// ============================================

export interface Review {
  id: string;

  // Relationships
  session_id: string;
  reviewer_id: string;
  user_id: string;

  // Ratings (1-5)
  reviewer_rating?: number; // user rates reviewer
  user_rating?: number; // reviewer rates user
  session_rating?: number;

  // Specific Ratings
  helpfulness_rating?: number;
  communication_rating?: number;
  expertise_rating?: number;
  speed_rating?: number;

  // Feedback
  reviewer_feedback?: string;
  user_feedback?: string;

  // Recommendations
  would_recommend_reviewer?: boolean;
  would_work_again?: boolean;

  // Tags
  positive_tags?: string[];
  negative_tags?: string[];

  // Timestamp
  created_at: string;
}

export interface SubmitReviewData {
  session_id: string;
  reviewer_rating?: number;
  user_rating?: number;
  session_rating?: number;
  helpfulness_rating?: number;
  communication_rating?: number;
  expertise_rating?: number;
  speed_rating?: number;
  reviewer_feedback?: string;
  user_feedback?: string;
  would_recommend_reviewer?: boolean;
  would_work_again?: boolean;
  positive_tags?: string[];
  negative_tags?: string[];
}

// ============================================
// REVIEWER AVAILABILITY
// ============================================

export interface ReviewerAvailability {
  id: string;
  reviewer_id: string;
  day_of_week: number; // 0-6 (Sunday-Saturday)
  start_time: string; // HH:MM format
  end_time: string;
  is_active: boolean;
}

// ============================================
// NOTIFICATIONS
// ============================================

export type NotificationType =
  | 'review_request'
  | 'request_accepted'
  | 'request_rejected'
  | 'session_started'
  | 'session_ended'
  | 'message_received'
  | 'review_submitted'
  | 'badge_earned'
  | 'level_up';

export interface Notification {
  id: string;
  user_id: string;

  // Details
  type: NotificationType;
  title: string;
  message: string;

  // Related Entities
  related_session_id?: string;
  related_request_id?: string;
  related_user_id?: string;

  // Status
  is_read: boolean;
  read_at?: string;

  // Action
  action_url?: string;

  // Timestamp
  created_at: string;
}

// ============================================
// SESSION LOGS
// ============================================

export type SessionEventType =
  | 'started'
  | 'message_sent'
  | 'code_shared'
  | 'file_shared'
  | 'paused'
  | 'resumed'
  | 'ended'
  | 'resolution_marked';

export interface SessionLog {
  id: string;
  session_id: string;
  event_type: SessionEventType;
  event_data?: Record<string, any>;
  actor_id?: string;
  created_at: string;
}

// ============================================
// ANALYTICS & STATISTICS
// ============================================

export interface ReviewerStats {
  id: string;
  username: string;
  full_name: string;
  average_rating: number;
  total_reviews_given: number;
  total_hours_helped: number;
  resolution_rate: number;
  response_time_avg_minutes: number;
  active_sessions: number;
  pending_requests: number;
}

export interface UserAnalytics {
  total_sessions: number;
  total_hours: number;
  average_duration: number;
  sessions_this_week: number;
  sessions_this_month: number;
  most_used_languages: { language: string; count: number }[];
  peak_hours: number[];
  resolution_breakdown: {
    resolved: number;
    unresolved: number;
    partial: number;
  };
}

// ============================================
// REAL-TIME EVENTS
// ============================================

export interface PresenceState {
  user_id: string;
  name: string;
  role: UserRole;
  online_at: string;
}

export interface RealtimeEvent<T = any> {
  type: string;
  payload: T;
  timestamp: string;
}

// ============================================
// UI STATE TYPES
// ============================================

export type AppView =
  | 'landing'
  | 'login'
  | 'signup'
  | 'role-selection'
  | 'reviewer-dashboard'
  | 'user-dashboard'
  | 'live-communication'
  | 'profile'
  | 'settings'
  | 'analytics';

export interface AppState {
  currentView: AppView;
  currentUser: UserProfile | null;
  activeSession: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// ============================================
// FORM VALIDATION
// ============================================

export interface ValidationError {
  field: string;
  message: string;
}

export interface FormErrors {
  [key: string]: string;
}

// ============================================
// API RESPONSES
// ============================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: ValidationError[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  has_more: boolean;
}

// ============================================
// SEARCH & FILTERS
// ============================================

export interface ReviewRequestFilters {
  category?: ReviewCategory;
  urgency?: UrgencyLevel;
  language?: string;
  tags?: string[];
  status?: ReviewRequestStatus;
}

export interface SessionFilters {
  status?: SessionStatus;
  resolution_status?: ResolutionStatus;
  date_from?: string;
  date_to?: string;
  reviewer_id?: string;
  user_id?: string;
}

// ============================================
// UTILITY TYPES
// ============================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type Timestamps = {
  created_at: string;
  updated_at: string;
};

// ============================================
// EXPORT ALL LEGACY TYPES (for backward compatibility)
// ============================================

// Legacy types from original implementation
export type { User, ReviewRequest as LegacyReviewRequest } from './types';
