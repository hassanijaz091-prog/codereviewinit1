'use client';

import { useState, useEffect } from 'react';
import { getCurrentUser, logout } from '@/lib/auth';
import type { UserProfile } from '@/lib/types-enhanced';
import RequestWizard from './RequestWizard';

export default function UserDashboard() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'wizard' | 'stats'>('wizard');

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };

  const handleRequestSubmitted = () => {
    console.log('Request submitted successfully');
    // Could add notifications or other actions here
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 flex items-center justify-center">
        <div className="text-white text-xl">Please log in</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">
            Welcome, {user.full_name || user.username}!
          </h1>
          <p className="text-purple-100">Request code reviews from expert developers</p>
        </div>
        <button
          onClick={handleLogout}
          className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl font-semibold transition-all"
        >
          Logout
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveView('wizard')}
          className={`px-6 py-3 rounded-xl font-semibold transition-all ${
            activeView === 'wizard'
              ? 'bg-white/20 text-white border-2 border-white/40'
              : 'bg-white/5 text-white/70 border-2 border-white/10 hover:bg-white/10'
          }`}
        >
          📝 New Request
        </button>
        <button
          onClick={() => setActiveView('stats')}
          className={`px-6 py-3 rounded-xl font-semibold transition-all ${
            activeView === 'stats'
              ? 'bg-white/20 text-white border-2 border-white/40'
              : 'bg-white/5 text-white/70 border-2 border-white/10 hover:bg-white/10'
          }`}
        >
          📊 Profile & Stats
        </button>
      </div>

      {/* Main Content */}
      {activeView === 'wizard' ? (
        <RequestWizard user={user} onRequestSubmitted={handleRequestSubmitted} />
      ) : (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
          <h2 className="text-2xl font-bold text-white mb-6">Profile & Statistics</h2>

          <div className="space-y-6">
            {/* Profile Info */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-xl font-semibold text-white mb-4">Your Profile</h3>
              <div className="space-y-2 text-white/80">
                <p><span className="font-semibold">Email:</span> {user.email}</p>
                <p><span className="font-semibold">Username:</span> {user.username}</p>
                <p><span className="font-semibold">Role:</span> {user.role}</p>
                <p><span className="font-semibold">Status:</span> <span className="text-green-300">{user.status}</span></p>
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-xl font-semibold text-white mb-4">Your Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white">{user.total_reviews_received || 0}</div>
                  <div className="text-white/60 text-sm">Reviews Received</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white">{user.total_sessions || 0}</div>
                  <div className="text-white/60 text-sm">Total Sessions</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white">{user.resolved_count || 0}</div>
                  <div className="text-white/60 text-sm">Issues Resolved</div>
                </div>
              </div>
            </div>

            {/* Coming Soon */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h3 className="text-xl font-semibold text-white mb-4">Coming Soon</h3>
              <div className="space-y-3 text-white/70">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👥</span>
                  <span>Browse available reviewers</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📊</span>
                  <span>Track your review history</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⭐</span>
                  <span>Rate and provide feedback</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
