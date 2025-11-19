'use client';

import { useState, useEffect, useRef } from 'react';
import type { UserProfile, ReviewRequest } from '@/lib/types-enhanced';
import type { User, Session } from '@/lib/types';
import {
  getAllUsers,
  getPendingReviewRequests,
  subscribeToUserPresence,
  subscribeToReviewRequests,
  isSupabaseConfigured,
  checkAndMarkStaleUsers,
} from '@/lib/supabase-core';

interface ReviewerDashboardProps {
  currentUser: UserProfile;
  onUserClick: (user: User, session: Session) => void;
}

export default function ReviewerDashboard({ currentUser, onUserClick }: ReviewerDashboardProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<ReviewRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasPlayedNotification = useRef<Set<string>>(new Set());

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      console.warn('Supabase not configured - real-time updates disabled');
      return;
    }

    // Subscribe to user presence changes
    const userChannel = subscribeToUserPresence((updatedUsers) => {
      setUsers(updatedUsers);
    });

    // Subscribe to review request changes
    const requestChannel = subscribeToReviewRequests((newRequest) => {
      setPendingRequests((prev) => [...prev, newRequest]);

      // Play notification sound
      if (audioEnabled && !hasPlayedNotification.current.has(newRequest.id)) {
        playNotificationSound();
        hasPlayedNotification.current.add(newRequest.id);
      }
    });

    return () => {
      userChannel.unsubscribe();
      requestChannel.unsubscribe();
    };
  }, [audioEnabled]);

  // Check for stale users periodically (heartbeat presence system)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    // Check immediately on mount
    checkAndMarkStaleUsers();

    // Then check every 30 seconds
    const staleCheckInterval = setInterval(() => {
      checkAndMarkStaleUsers();
    }, 30000); // 30 seconds

    return () => {
      clearInterval(staleCheckInterval);
    };
  }, []);

  async function loadData() {
    try {
      if (isSupabaseConfigured()) {
        try {
          const usersData = await getAllUsers();
          const requestsData = await getPendingReviewRequests();
          setUsers(usersData || []);
          setPendingRequests(requestsData || []);
        } catch (dbError) {
          console.warn('Database query failed, using empty state:', dbError);
          setUsers([]);
          setPendingRequests([]);
        }
      } else {
        // Mock data for development (empty for now)
        setUsers([]);
        setPendingRequests([]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setUsers([]);
      setPendingRequests([]);
    } finally {
      setLoading(false);
    }
  }

  function playNotificationSound() {
    try {
      // Use Web Audio API for notification sound (beep)
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800; // Frequency in Hz
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }

  function getUserPendingRequest(userId: string): ReviewRequest | undefined {
    return pendingRequests.find((req) => req.user_id === userId && req.status === 'pending');
  }

  function getWaitingTime(createdAt: string): string {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMinutes = Math.floor((now.getTime() - created.getTime()) / 1000 / 60);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes === 1) return '1 min';
    if (diffMinutes < 60) return `${diffMinutes} mins`;

    const hours = Math.floor(diffMinutes / 60);
    return `${hours}h ${diffMinutes % 60}m`;
  }

  async function handleUserClick(clickedUser: UserProfile) {
    // Skip if clicking on yourself
    if (clickedUser.id === currentUser.id) {
      alert('You cannot start a session with yourself');
      return;
    }

    // Convert UserProfile to User for compatibility
    const userForSession: User = {
      id: clickedUser.id,
      name: clickedUser.full_name || clickedUser.username,
      role: clickedUser.role as any,
      status: clickedUser.status as any,
      created_at: clickedUser.created_at,
      last_seen: clickedUser.last_seen || new Date().toISOString(),
    };

    // Create a temporary session ID
    const tempSessionId = `session-${clickedUser.id}-${currentUser.id}-${Date.now()}`;

    // Navigate to communication screen with user and session info
    onUserClick(userForSession, {
      id: tempSessionId,
      user_id: clickedUser.id,
      reviewer_id: currentUser.id,
      user_name: clickedUser.username,
      reviewer_name: currentUser.username,
      status: 'active',
      started_at: new Date().toISOString(),
      last_activity_at: new Date().toISOString(),
    } as any);
  }

  const getStatusIcon = (status: UserProfile['status']) => {
    switch (status) {
      case 'online':
        return '🟢';
      case 'in_session':
        return '🔵';
      case 'away':
        return '🟡';
      case 'offline':
      default:
        return '⚪';
    }
  };

  const getStatusText = (status: UserProfile['status']) => {
    switch (status) {
      case 'online':
        return 'Online';
      case 'in_session':
        return 'In session';
      case 'away':
        return 'Away';
      case 'offline':
      default:
        return 'Offline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                Reviewer Dashboard
              </h1>
              <p className="text-purple-100">
                Welcome back, {currentUser.full_name || currentUser.username}!
              </p>
            </div>

            {/* Audio Toggle */}
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl px-4 py-2 text-white hover:bg-white/20 transition-all"
              title={audioEnabled ? 'Mute notifications' : 'Unmute notifications'}
            >
              {audioEnabled ? '🔔' : '🔕'}
            </button>
          </div>

          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-4">
            <div className="flex items-center gap-4 text-white">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
                <span>{users.filter(u => u.status === 'online').length} users online</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse" />
                <span>{pendingRequests.length} pending requests</span>
              </div>
            </div>
          </div>
        </div>

        {/* User List */}
        <div className="space-y-3">
          <h2 className="text-2xl font-bold text-white mb-4">
            Active Users
          </h2>

          {users.length === 0 ? (
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-8 text-center text-white">
              No users online yet
            </div>
          ) : (
            users.map((user) => {
              const pendingRequest = getUserPendingRequest(user.id);
              const hasPendingRequest = !!pendingRequest;
              const isCurrentUser = user.id === currentUser.id;

              return (
                <div
                  key={user.id}
                  onClick={() => !isCurrentUser && handleUserClick(user)}
                  className={`
                    bg-white/10 backdrop-blur-md border-2 rounded-xl p-6
                    transition-all duration-300
                    ${isCurrentUser
                      ? 'border-purple-400/50 cursor-default opacity-70'
                      : hasPendingRequest
                      ? 'cursor-pointer hover:bg-white/20 hover:scale-102 hover:shadow-xl border-red-400/50'
                      : 'cursor-pointer hover:bg-white/20 hover:scale-102 hover:shadow-xl border-white/20'
                    }
                  `}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      {/* Status Icon */}
                      <div className="text-2xl">
                        {getStatusIcon(user.status)}
                      </div>

                      {/* User Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-bold text-white">
                            {user.full_name || user.username}
                          </h3>

                          {/* Current User Label */}
                          {isCurrentUser && (
                            <span className="bg-purple-500 px-3 py-1 rounded-full text-white text-xs font-semibold">
                              You
                            </span>
                          )}

                          {/* Notification Bell */}
                          {hasPendingRequest && !isCurrentUser && (
                            <div className="relative">
                              <div className="text-2xl animate-bounce">
                                🔔
                              </div>
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-4 mt-1">
                          <span className="text-purple-200 text-sm">
                            {getStatusText(user.status)}
                          </span>

                          {hasPendingRequest && pendingRequest && (
                            <span className="text-red-300 text-sm font-semibold">
                              Waiting for {getWaitingTime(pendingRequest.created_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Indicator */}
                    {hasPendingRequest && (
                      <div className="text-white/60 text-sm">
                        Click to help →
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Help Text */}
        {pendingRequests.length > 0 && (
          <div className="mt-6 bg-green-500/20 backdrop-blur-md border-2 border-green-400/40 rounded-xl p-4 text-center">
            <p className="text-green-100">
              💡 Click on a user with a 🔔 to start helping them!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
