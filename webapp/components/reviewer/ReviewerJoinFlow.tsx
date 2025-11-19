'use client';

import { useEffect, useState } from 'react';
import type { ReviewRequest } from '@/lib/types-enhanced';
import { supabase } from '@/lib/supabase';

interface ReviewerJoinFlowProps {
  request: ReviewRequest;
  onBack: () => void;
}

export default function ReviewerJoinFlow({ request: initialRequest, onBack }: ReviewerJoinFlowProps) {
  const [request, setRequest] = useState(initialRequest);

  // Subscribe to request updates
  useEffect(() => {
    const channel = supabase
      .channel(`reviewer_request_${request.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'review_requests',
        filter: `id=eq.${request.id}`,
      }, (payload) => {
        const updatedRequest = payload.new as ReviewRequest;
        setRequest(updatedRequest);
        console.log('Request updated:', updatedRequest.status);
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [request.id]);

  const handleJoinLiveShare = () => {
    if (!request.live_share_url) return;

    // In VS Code extension, this would call: vscode.open(Uri.parse(liveShareUrl))
    // For web app, open in new window or show instructions
    if (request.live_share_url.startsWith('vsls://')) {
      // Try to open the VS Code Live Share link
      window.location.href = request.live_share_url;
    } else {
      // Fallback: copy to clipboard and show message
      navigator.clipboard.writeText(request.live_share_url);
      alert('Live Share URL copied to clipboard! Paste it in VS Code to join.');
    }
  };

  // STATE: claimed - Waiting for Live Share URL
  if (request.status === 'claimed' || (request.status === 'accepted' && !request.live_share_url)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={onBack}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 border-2 border-white/20 text-white rounded-xl font-semibold transition-all mb-4"
            >
              ← Back to Radar
            </button>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
            <div className="text-center space-y-6">
              {/* Waiting animation */}
              <div className="inline-block relative">
                <div className="w-24 h-24 rounded-full bg-yellow-500/20 flex items-center justify-center animate-pulse">
                  <div className="w-16 h-16 rounded-full bg-yellow-500/40 flex items-center justify-center">
                    <div className="text-4xl">⏳</div>
                  </div>
                </div>
                <div className="absolute inset-0 rounded-full border-4 border-yellow-400/30 border-t-yellow-400 animate-spin"></div>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-white">
                  Waiting for User's Live Share Link...
                </h2>
                <p className="text-white/70 text-lg">
                  You've claimed this request. The user is setting up Live Share.
                </p>
              </div>

              {/* Request details */}
              <div className="bg-white/5 rounded-xl p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">Request Details</h3>
                <div className="space-y-3 text-white/80">
                  <div>
                    <span className="font-semibold">User:</span>
                    <span className="ml-2">@{request.user_name}</span>
                  </div>
                  <div>
                    <span className="font-semibold">Error Location:</span>
                    <p className="text-white mt-1">{request.error_location}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Description:</span>
                    <p className="text-white mt-1">{request.description}</p>
                  </div>
                  {request.programming_language && (
                    <div>
                      <span className="font-semibold">Language:</span>
                      <span className="ml-2">{request.programming_language}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Info box */}
              <div className="bg-blue-500/10 border-2 border-blue-400/40 rounded-xl p-4">
                <p className="text-white/90">
                  💡 You're locked into this request. Once the user submits their Live Share link,
                  you'll be able to join the session.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STATE: live - Ready to join
  if (request.status === 'live' && request.live_share_url) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={onBack}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 border-2 border-white/20 text-white rounded-xl font-semibold transition-all mb-4"
            >
              ← Back to Dashboard
            </button>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
            <div className="text-center space-y-6">
              {/* Live icon with pulse */}
              <div className="inline-block relative">
                <div className="w-32 h-32 rounded-full bg-green-500/20 flex items-center justify-center animate-pulse">
                  <div className="w-24 h-24 rounded-full bg-green-500/40 flex items-center justify-center">
                    <div className="text-6xl">🎥</div>
                  </div>
                </div>
                <div className="absolute -top-2 -right-2">
                  <div className="w-8 h-8 bg-red-500 rounded-full animate-pulse"></div>
                </div>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-white">
                  Live Share Link Ready!
                </h2>
                <p className="text-white/70 text-lg">
                  The user has started their Live Share session. Click below to join.
                </p>
              </div>

              {/* Join button - Large and pulsing */}
              <div className="py-6">
                <button
                  onClick={handleJoinLiveShare}
                  className="w-full max-w-md px-8 py-6 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-bold text-2xl rounded-2xl transition-all hover:scale-105 shadow-2xl animate-pulse"
                >
                  🚀 Join Live Share Session
                </button>
              </div>

              {/* Live Share URL display */}
              <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-3">Live Share URL:</h3>
                <div className="bg-black/30 p-4 rounded-lg">
                  <code className="text-white/80 text-sm break-all">
                    {request.live_share_url}
                  </code>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(request.live_share_url!);
                    alert('Live Share URL copied to clipboard!');
                  }}
                  className="mt-3 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
                >
                  📋 Copy URL
                </button>
              </div>

              {/* Request details */}
              <div className="bg-white/5 rounded-xl p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">Session Details</h3>
                <div className="space-y-3 text-white/80">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">User:</span>
                    <span>@{request.user_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Language:</span>
                    <span>{request.programming_language || 'General'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Urgency:</span>
                    <span className={`px-3 py-1 rounded-full text-white ${
                      request.urgency === 'low' ? 'bg-green-500' :
                      request.urgency === 'medium' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}>
                      {request.urgency.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-blue-500/10 border-2 border-blue-400/40 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-white mb-2">💡 Tips for a great session:</h3>
                <ul className="text-white/90 text-left space-y-1 text-sm">
                  <li>✓ Start by understanding the problem thoroughly</li>
                  <li>✓ Ask clarifying questions</li>
                  <li>✓ Explain your thought process as you debug</li>
                  <li>✓ Teach, don't just fix - help them learn</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20 text-center">
          <p className="text-white">Request status: {request.status}</p>
          <button
            onClick={onBack}
            className="mt-4 px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl font-semibold transition-all"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
