'use client';

import type { ReviewRequest, UserProfile } from '@/lib/types-enhanced';
import { supabase } from '@/lib/supabase';
import { useState } from 'react';

interface PeekModalProps {
  request: ReviewRequest;
  reviewer: UserProfile;
  onClose: () => void;
  onAccept: () => void;
  onPass: () => void;
}

export default function PeekModal({ request, reviewer, onClose, onAccept, onPass }: PeekModalProps) {
  const [accepting, setAccepting] = useState(false);
  const [passing, setPassing] = useState(false);

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'low':
        return 'bg-green-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'critical':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'low':
        return '🟢';
      case 'medium':
        return '🟡';
      case 'critical':
        return '🔴';
      default:
        return '⚪';
    }
  };

  const handleAccept = async () => {
    setAccepting(true);

    try {
      // Atomic claim transaction
      const { error } = await supabase
        .from('review_requests')
        .update({
          status: 'claimed',
          accepted_by: reviewer.id,
          reviewer_name: reviewer.username,
          accepted_at: new Date().toISOString(),
        })
        .eq('id', request.id)
        .eq('status', 'pending'); // Only update if still pending (prevents race condition)

      if (error) {
        console.error('Error claiming request:', error);
        alert('Failed to claim request. It may have been claimed by another reviewer.');
        return;
      }

      onAccept();
    } catch (error) {
      console.error('Error accepting request:', error);
      alert('An error occurred');
    } finally {
      setAccepting(false);
    }
  };

  const handlePass = async () => {
    setPassing(true);

    try {
      // Store passed request in localStorage to hide for 5 minutes
      const passedRequests = JSON.parse(localStorage.getItem('passedRequests') || '{}');
      passedRequests[request.id] = Date.now() + (5 * 60 * 1000); // 5 minutes from now
      localStorage.setItem('passedRequests', JSON.stringify(passedRequests));

      onPass();
    } catch (error) {
      console.error('Error passing request:', error);
    } finally {
      setPassing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border-4 border-white/30 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-white/10 backdrop-blur-md border-b-2 border-white/20 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold text-white">Request Details</h2>
            <button
              onClick={onClose}
              className="text-white/70 hover:text-white text-2xl transition-all"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Urgency & Language */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-lg">{getUrgencyIcon(request.urgency)}</span>
              <span className={`px-4 py-2 rounded-full text-white font-bold ${getUrgencyColor(request.urgency)}`}>
                {request.urgency.toUpperCase()} PRIORITY
              </span>
            </div>
            {request.programming_language && (
              <div className="px-4 py-2 bg-white/10 border-2 border-white/20 rounded-full text-white font-semibold">
                {request.programming_language}
              </div>
            )}
          </div>

          {/* Problem */}
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
            <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              🐛 Problem Description
            </h3>
            <p className="text-white/90 leading-relaxed whitespace-pre-wrap">
              {request.description}
            </p>
          </div>

          {/* Suspected Location */}
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
            <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              📍 Suspected Location
            </h3>
            <p className="text-white/90 leading-relaxed">
              {request.error_location || 'Not specified'}
            </p>
          </div>

          {/* Code Snippet */}
          {request.code_snippet && (
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
                💻 Code Snippet
              </h3>
              <pre className="bg-black/40 p-4 rounded-lg text-white text-sm overflow-x-auto">
                <code>{request.code_snippet}</code>
              </pre>
            </div>
          )}

          {/* Tech Stack */}
          {request.tech_stack && request.tech_stack.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
                🛠️ Tech Stack Context
              </h3>
              <div className="flex flex-wrap gap-2">
                {request.tech_stack.map((tech, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-2 bg-blue-500/30 border-2 border-blue-400/50 rounded-full text-white font-semibold"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* User Info */}
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
            <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              👤 Requester
            </h3>
            <div className="text-white/90">
              <p><span className="font-semibold">Username:</span> @{request.user_name}</p>
              <p><span className="font-semibold">Request ID:</span> {request.id.substring(0, 8)}...</p>
              <p><span className="font-semibold">Submitted:</span> {new Date(request.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="sticky bottom-0 bg-white/10 backdrop-blur-md border-t-2 border-white/20 p-6">
          <div className="flex gap-4">
            <button
              onClick={handlePass}
              disabled={passing || accepting}
              className="flex-1 px-6 py-4 bg-white/10 hover:bg-white/20 border-2 border-white/30 text-white font-bold text-lg rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {passing ? 'Passing...' : '👋 Pass (Hide 5 min)'}
            </button>
            <button
              onClick={handleAccept}
              disabled={accepting || passing}
              className="flex-1 px-6 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-bold text-lg rounded-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {accepting ? 'Accepting...' : '✅ Accept & Claim'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
