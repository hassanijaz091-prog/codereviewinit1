'use client';

import { useState, useEffect } from 'react';
import type { UserProfile, ReviewRequest } from '@/lib/types-enhanced';
import {
  getPendingReviewRequests,
  subscribeToReviewRequests,
  isSupabaseConfigured,
} from '@/lib/supabase-core';
import { supabase } from '@/lib/supabase';
import RequestCard from './reviewer/RequestCard';
import PeekModal from './reviewer/PeekModal';
import ReviewerJoinFlow from './reviewer/ReviewerJoinFlow';

interface ReviewerDashboardProps {
  currentUser: UserProfile;
  onLogout: () => void;
}

type ViewMode = 'radar' | 'claimed' | 'live';
type FilterMode = 'my-languages' | 'all';

export default function ReviewerDashboard({ currentUser, onLogout }: ReviewerDashboardProps) {
  const [requests, setRequests] = useState<ReviewRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<ReviewRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<FilterMode>('my-languages');

  // Modal state
  const [peekRequest, setPeekRequest] = useState<ReviewRequest | null>(null);

  // Claimed/Live state
  const [viewMode, setViewMode] = useState<ViewMode>('radar');
  const [claimedRequest, setClaimedRequest] = useState<ReviewRequest | null>(null);

  // Load initial data
  useEffect(() => {
    loadRequests();
    checkForClaimedRequest();
  }, []);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      console.warn('Supabase not configured - real-time updates disabled');
      return;
    }

    // Subscribe to new review requests
    const requestChannel = subscribeToReviewRequests((newRequest) => {
      setRequests((prev) => [newRequest, ...prev]);
    });

    // Subscribe to updates on requests (status changes)
    const updateChannel = supabase
      .channel('review_requests_updates')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'review_requests',
      }, () => {
        // Reload requests when any request is updated
        loadRequests();
      })
      .subscribe();

    return () => {
      requestChannel.unsubscribe();
      updateChannel.unsubscribe();
    };
  }, []);

  // Filter requests based on filter mode
  useEffect(() => {
    filterRequests();
  }, [requests, filterMode]);

  async function loadRequests() {
    try {
      if (isSupabaseConfigured()) {
        const requestsData = await getPendingReviewRequests();
        setRequests(requestsData || []);
      } else {
        setRequests([]);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  async function checkForClaimedRequest() {
    try {
      // Check if reviewer has an active claimed/live request
      const { data, error } = await supabase
        .from('review_requests')
        .select('*')
        .eq('accepted_by', currentUser.id)
        .in('status', ['claimed', 'accepted', 'live'])
        .order('accepted_at', { ascending: false })
        .limit(1)
        .single();

      if (data && !error) {
        setClaimedRequest(data as ReviewRequest);
        if (data.status === 'live') {
          setViewMode('live');
        } else {
          setViewMode('claimed');
        }
      }
    } catch (error) {
      console.log('No claimed request found');
    }
  }

  function filterRequests() {
    // Get passed requests from localStorage
    const passedRequestsStr = localStorage.getItem('passedRequests');
    const passedRequests = passedRequestsStr ? JSON.parse(passedRequestsStr) : {};

    // Clean up expired passed requests
    const now = Date.now();
    Object.keys(passedRequests).forEach(reqId => {
      if (passedRequests[reqId] < now) {
        delete passedRequests[reqId];
      }
    });
    localStorage.setItem('passedRequests', JSON.stringify(passedRequests));

    // Filter out passed requests
    let filtered = requests.filter(req => !passedRequests[req.id]);

    // Apply language filter
    if (filterMode === 'my-languages' && currentUser.skills && currentUser.skills.length > 0) {
      filtered = filtered.filter(req => {
        if (!req.programming_language) return true; // Include requests without language
        const reqLang = req.programming_language.toLowerCase();
        return currentUser.skills!.some(skill =>
          reqLang.includes(skill.toLowerCase()) ||
          skill.toLowerCase().includes(reqLang)
        );
      });
    }

    setFilteredRequests(filtered);
  }

  const handlePeek = (request: ReviewRequest) => {
    setPeekRequest(request);
  };

  const handleClosePeek = () => {
    setPeekRequest(null);
  };

  const handleAccept = () => {
    setPeekRequest(null);
    checkForClaimedRequest();
  };

  const handlePass = () => {
    setPeekRequest(null);
    filterRequests(); // Re-filter to hide passed request
  };

  const handleBackToRadar = () => {
    setViewMode('radar');
    setClaimedRequest(null);
    loadRequests();
  };

  // Show claimed/live view if reviewer has an active request
  if (viewMode !== 'radar' && claimedRequest) {
    return <ReviewerJoinFlow request={claimedRequest} onBack={handleBackToRadar} />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                🎯 Reviewer Radar
              </h1>
              <p className="text-purple-100">
                Welcome back, {currentUser.full_name || currentUser.username}!
              </p>
            </div>

            <button
              onClick={onLogout}
              className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl font-semibold transition-all"
            >
              Logout
            </button>
          </div>

          {/* Stats Bar */}
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-4">
            <div className="flex items-center gap-6 text-white">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse" />
                <span className="font-semibold">{filteredRequests.length} requests in queue</span>
              </div>
              <div className="flex items-center gap-2">
                <span>⭐</span>
                <span>Rating: {currentUser.average_rating?.toFixed(1) || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>🎯</span>
                <span>{currentUser.total_reviews_given || 0} reviews given</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setFilterMode('my-languages')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all ${
              filterMode === 'my-languages'
                ? 'bg-white/20 text-white border-2 border-white/40'
                : 'bg-white/5 text-white/70 border-2 border-white/10 hover:bg-white/10'
            }`}
          >
            🎯 My Languages
          </button>
          <button
            onClick={() => setFilterMode('all')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all ${
              filterMode === 'all'
                ? 'bg-white/20 text-white border-2 border-white/40'
                : 'bg-white/5 text-white/70 border-2 border-white/10 hover:bg-white/10'
            }`}
          >
            🌍 All Requests
          </button>
        </div>

        {/* Request Cards Grid */}
        {filteredRequests.length === 0 ? (
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-8 text-center">
            <div className="text-6xl mb-4">🎯</div>
            <h2 className="text-2xl font-bold text-white mb-2">
              No requests available
            </h2>
            <p className="text-white/70">
              {filterMode === 'my-languages'
                ? 'Try switching to "All Requests" to see more options'
                : 'Check back soon for new review requests'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onPeek={handlePeek}
              />
            ))}
          </div>
        )}
      </div>

      {/* Peek Modal */}
      {peekRequest && (
        <PeekModal
          request={peekRequest}
          reviewer={currentUser}
          onClose={handleClosePeek}
          onAccept={handleAccept}
          onPass={handlePass}
        />
      )}
    </div>
  );
}
