'use client';

import { useState, useEffect } from 'react';
import AuthPage from '@/components/auth/AuthPage';
import ReviewerDashboard from '@/components/ReviewerDashboard';
import UserDashboard from '@/components/user/UserDashboard';
import ReviewerSessionView from '@/components/reviewer/ReviewerSessionView';
import type { User, UserRole, Session } from '@/lib/types';
import type { UserProfile } from '@/lib/types-enhanced';
import { getCurrentUser, isAuthenticated, logout } from '@/lib/auth';
import { updateUserStatus, isSupabaseConfigured } from '@/lib/supabase';
import { startHeartbeat, stopHeartbeat, markUserOffline } from '@/lib/supabase-core';

type AppView = 'auth' | 'reviewer-dashboard' | 'user-dashboard' | 'reviewer-session';

export default function Home() {
  const [currentView, setCurrentView] = useState<AppView>('auth');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check authentication on mount
  useEffect(() => {
    checkAuthAndLoadUser();
  }, []);

  // Update user status to online and start heartbeat when they're active
  useEffect(() => {
    if (currentUser && isSupabaseConfigured()) {
      updateUserStatus(currentUser.id, 'online');

      // Start heartbeat to keep presence updated
      startHeartbeat(currentUser.id);

      // Set status to offline and stop heartbeat when user closes the tab
      const handleBeforeUnload = () => {
        markUserOffline(currentUser.id);
      };

      // Also handle visibility change (tab switching, minimizing)
      const handleVisibilityChange = () => {
        if (document.hidden) {
          // Tab is hidden, but don't mark offline yet - heartbeat will handle it
          console.log('Tab hidden - heartbeat continues');
        } else {
          // Tab is visible again, ensure status is online
          updateUserStatus(currentUser.id, 'online');
          console.log('Tab visible - status refreshed');
        }
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        stopHeartbeat();
      };
    }
  }, [currentUser]);

  async function checkAuthAndLoadUser() {
    setLoading(true);

    try {
      // Check if user is authenticated using new auth system (synchronous)
      const authenticated = isAuthenticated();

      if (authenticated) {
        // Get current user profile
        const user = getCurrentUser();

        if (user) {
          setCurrentUser(user);

          // Update status to online if Supabase is configured
          if (isSupabaseConfigured()) {
            try {
              await updateUserStatus(user.id, 'online');
            } catch (statusError) {
              console.warn('Failed to update user status:', statusError);
              // Continue anyway - not critical
            }
          }

          // Navigate to appropriate dashboard based on role
          if (user.role === 'reviewer' || user.role === 'both') {
            setCurrentView('reviewer-dashboard');
          } else {
            setCurrentView('user-dashboard');
          }
        } else {
          // No user found, show auth page
          setCurrentView('auth');
        }
      } else {
        // Not authenticated, show auth page
        setCurrentView('auth');
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
      setCurrentView('auth');
    } finally {
      setLoading(false);
    }
  }


  function handleUserClick(user: User, session: Session) {
    setOtherUser(user);
    setActiveSession(session);
    setCurrentView('reviewer-session');

    // Update current user status to in_session
    if (currentUser && isSupabaseConfigured()) {
      try {
        updateUserStatus(currentUser.id, 'in_session');
      } catch (error) {
        console.warn('Failed to update status:', error);
      }
    }
  }

  function handleEndSession() {
    setActiveSession(null);
    setOtherUser(null);

    // Update current user status back to online
    if (currentUser && isSupabaseConfigured()) {
      updateUserStatus(currentUser.id, 'online');
    }

    // Navigate back to dashboard
    if (currentUser?.role === 'reviewer') {
      setCurrentView('reviewer-dashboard');
    } else {
      setCurrentView('user-dashboard');
    }
  }

  async function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
      // Stop heartbeat and mark user as offline
      if (currentUser && isSupabaseConfigured()) {
        await markUserOffline(currentUser.id);
      }

      // Use new logout function from auth system
      await logout();
      setCurrentUser(null);
      setCurrentView('auth');
    }
  }

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Show authentication page if not authenticated
  if (currentView === 'auth') {
    return <AuthPage />;
  }

  // Ensure user is loaded for other views
  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700">
        <div className="text-white text-xl">Loading user...</div>
      </div>
    );
  }

  if (currentView === 'reviewer-dashboard') {
    return <ReviewerDashboard currentUser={currentUser} onLogout={handleLogout} />;
  }

  if (currentView === 'user-dashboard') {
    return <UserDashboard />;
  }

  if (currentView === 'reviewer-session' && activeSession && otherUser && currentUser) {
    // Convert User to UserProfile for the new component
    const otherUserProfile: UserProfile = {
      id: otherUser.id,
      email: `${otherUser.name.toLowerCase()}@example.com`,
      username: otherUser.name.toLowerCase().replace(/\s+/g, '_'),
      password_hash: '',
      full_name: otherUser.name,
      role: otherUser.role as any,
      status: otherUser.status as any,
      created_at: otherUser.created_at,
      last_seen: otherUser.last_seen,
      total_sessions: 0,
      resolved_count: 0,
    };

    return (
      <ReviewerSessionView
        reviewer={currentUser}
        user={otherUserProfile}
        sessionId={activeSession.id}
        onEndSession={handleEndSession}
      />
    );
  }

  return null;
}
