'use client';

import { useState, useEffect } from 'react';
import type { UserProfile, UrgencyLevel, CreateReviewRequestData, ReviewRequest } from '@/lib/types-enhanced';
import { createReviewRequest, isSupabaseConfigured } from '@/lib/supabase-core';
import { supabase } from '@/lib/supabase';

interface RequestWizardProps {
  user: UserProfile;
  onRequestSubmitted: () => void;
}

type WizardMode = 'form' | 'waiting';

export default function RequestWizard({ user, onRequestSubmitted }: RequestWizardProps) {
  const [mode, setMode] = useState<WizardMode>('form');
  const [loading, setLoading] = useState(false);

  // Current request tracking
  const [currentRequest, setCurrentRequest] = useState<ReviewRequest | null>(null);
  const [liveShareUrl, setLiveShareUrl] = useState('');
  const [submittingLiveShare, setSubmittingLiveShare] = useState(false);

  // Form fields
  const [errorLocation, setErrorLocation] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('medium');
  const [programmingLanguage, setProgrammingLanguage] = useState('');
  const [techStack, setTechStack] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');

  // Validation errors
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  // Subscribe to request status changes
  useEffect(() => {
    if (!currentRequest || !isSupabaseConfigured()) return;

    const channel = supabase
      .channel(`request_${currentRequest.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'review_requests',
        filter: `id=eq.${currentRequest.id}`,
      }, (payload) => {
        const updatedRequest = payload.new as ReviewRequest;
        setCurrentRequest(updatedRequest);
        console.log('Request status updated:', updatedRequest.status);
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [currentRequest]);

  const validateForm = (): boolean => {
    const newErrors: {[key: string]: string} = {};

    if (!errorLocation.trim()) {
      newErrors.errorLocation = 'Please describe where you think the issue is';
    }

    if (!description.trim()) {
      newErrors.description = 'Please describe what is happening';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Parse tech stack from comma-separated string
      const techStackArray = techStack
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      const requestData: CreateReviewRequestData = {
        title: `Help with ${programmingLanguage || 'code'} - ${errorLocation.substring(0, 50)}`,
        description,
        error_location: errorLocation,
        programming_language: programmingLanguage || undefined,
        urgency,
        tech_stack: techStackArray.length > 0 ? techStackArray : undefined,
        code_snippet: codeSnippet || undefined,
      };

      const result = await createReviewRequest(
        user.id,
        user.username,
        requestData
      );

      if (result) {
        // Save the created request
        setCurrentRequest(result);

        // Transition to waiting mode
        setMode('waiting');

        // Notify parent component
        onRequestSubmitted();
      } else {
        alert('Failed to create request. Please check console for details.');
      }
    } catch (error: any) {
      console.error('💥 Error creating request:', error);

      // Show user-friendly error message
      if (error.message) {
        alert(`Error: ${error.message}`);
      } else {
        alert('Failed to create request. Please check your Supabase setup and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (level: UrgencyLevel) => {
    switch (level) {
      case 'low':
        return 'bg-green-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'high':
        return 'bg-red-500';
    }
  };

  const getUrgencyIcon = (level: UrgencyLevel) => {
    switch (level) {
      case 'low':
        return '🟢';
      case 'medium':
        return '🟡';
      case 'high':
        return '🔴';
    }
  };

  // Cancel request handler
  const handleCancelRequest = async () => {
    if (!currentRequest) return;

    if (!confirm('Are you sure you want to cancel this request?')) {
      return;
    }

    try {
      // Update request status to cancelled
      const { error } = await supabase
        .from('review_requests')
        .update({ status: 'cancelled' })
        .eq('id', currentRequest.id);

      if (error) {
        console.error('Error cancelling request:', error);
        alert('Failed to cancel request');
        return;
      }

      // Reset state and return to form
      setCurrentRequest(null);
      setMode('form');
      resetForm();
    } catch (error) {
      console.error('Error cancelling request:', error);
      alert('An error occurred');
    }
  };

  // Submit Live Share URL handler
  const handleSubmitLiveShare = async () => {
    if (!currentRequest || !liveShareUrl.trim()) {
      alert('Please enter a Live Share URL');
      return;
    }

    setSubmittingLiveShare(true);

    try {
      // Update request with Live Share URL and change status to 'live'
      const { error } = await supabase
        .from('review_requests')
        .update({
          live_share_url: liveShareUrl,
          status: 'live',
        })
        .eq('id', currentRequest.id);

      if (error) {
        console.error('Error updating Live Share URL:', error);
        alert('Failed to update Live Share URL');
        return;
      }

      // Update local state
      setCurrentRequest({
        ...currentRequest,
        live_share_url: liveShareUrl,
        status: 'live',
      });
    } catch (error) {
      console.error('Error submitting Live Share URL:', error);
      alert('An error occurred');
    } finally {
      setSubmittingLiveShare(false);
    }
  };

  // End session handler
  const handleEndSession = async () => {
    if (!currentRequest) return;

    if (!confirm('Are you sure you want to end this session?')) {
      return;
    }

    try {
      // Update request status to completed
      const { error } = await supabase
        .from('review_requests')
        .update({ status: 'completed' })
        .eq('id', currentRequest.id);

      if (error) {
        console.error('Error ending session:', error);
        alert('Failed to end session');
        return;
      }

      // Reset state and return to form
      setCurrentRequest(null);
      setLiveShareUrl('');
      setMode('form');
      resetForm();

      alert('Session ended successfully! Thanks for using Vibe Coder.');
    } catch (error) {
      console.error('Error ending session:', error);
      alert('An error occurred');
    }
  };

  // Reset form helper
  const resetForm = () => {
    setErrorLocation('');
    setDescription('');
    setUrgency('medium');
    setProgrammingLanguage('');
    setTechStack('');
    setCodeSnippet('');
    setErrors({});
  };;

  // Waiting Room UI (handles pending, claimed, live states)
  if (mode === 'waiting' && currentRequest) {
    const requestStatus = currentRequest.status;

    // STATE: pending - Searching for reviewer
    if (requestStatus === 'pending') {
      return (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
          <div className="text-center space-y-6">
            {/* Animated scanning icon */}
            <div className="inline-block relative">
              <div className="w-24 h-24 rounded-full bg-blue-500/20 flex items-center justify-center animate-pulse">
                <div className="w-16 h-16 rounded-full bg-blue-500/40 flex items-center justify-center">
                  <div className="text-4xl">🔍</div>
                </div>
              </div>
              <div className="absolute inset-0 rounded-full border-4 border-blue-400/30 border-t-blue-400 animate-spin"></div>
            </div>

            {/* Status text */}
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-white">
                Searching for a Reviewer...
              </h2>
              <p className="text-white/70 text-lg">
                Your request has been submitted. Waiting for a reviewer to accept...
              </p>
            </div>

            {/* Request details */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 text-left max-w-2xl mx-auto">
              <h3 className="text-xl font-semibold text-white mb-4">Your Request</h3>
              <div className="space-y-3 text-white/80">
                <div>
                  <span className="font-semibold">Error Location:</span>
                  <p className="text-white mt-1">{currentRequest.error_location}</p>
                </div>
                <div>
                  <span className="font-semibold">Description:</span>
                  <p className="text-white mt-1">{currentRequest.description}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">Urgency:</span>
                  <span className={`px-3 py-1 rounded-full text-white ${getUrgencyColor(currentRequest.urgency)}`}>
                    {getUrgencyIcon(currentRequest.urgency)} {currentRequest.urgency.charAt(0).toUpperCase() + currentRequest.urgency.slice(1)}
                  </span>
                </div>
                {currentRequest.programming_language && (
                  <div>
                    <span className="font-semibold">Language:</span>
                    <span className="ml-2 text-white">{currentRequest.programming_language}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Cancel button */}
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleCancelRequest}
                className="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 border-2 border-red-400/50 text-white rounded-xl font-semibold transition-all"
              >
                Cancel Request
              </button>
            </div>
          </div>
        </div>
      );
    }

    // STATE: claimed - Reviewer accepted, waiting for Live Share
    if (requestStatus === 'claimed' || requestStatus === 'accepted') {
      return (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
          <div className="text-center space-y-6">
            {/* Success icon */}
            <div className="inline-block">
              <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center">
                <div className="text-6xl">✅</div>
              </div>
            </div>

            {/* Status text */}
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-white">
                Reviewer {currentRequest.reviewer_name || 'Ready'} is ready to help!
              </h2>
              <p className="text-white/70 text-lg">
                Great news! A reviewer has accepted your request.
              </p>
            </div>

            {/* Live Share Instructions */}
            <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded-xl p-6 border-2 border-green-400/40 text-left max-w-2xl mx-auto">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                🎥 Start Live Share Session
              </h3>
              <div className="space-y-4 text-white/90">
                <p className="font-semibold">Follow these steps:</p>
                <ol className="list-decimal list-inside space-y-2 ml-2">
                  <li>Open VS Code and click "Live Share" in your status bar</li>
                  <li>Click "Start Collaboration Session"</li>
                  <li>Copy the generated link (it will look like: vsls://...)</li>
                  <li>Paste the link below and click "Submit"</li>
                </ol>
              </div>
            </div>

            {/* Live Share URL Input */}
            <div className="max-w-2xl mx-auto space-y-4">
              <div>
                <label className="block text-white font-semibold mb-2 text-left">
                  Paste your VS Code Live Share URL:
                </label>
                <input
                  type="text"
                  value={liveShareUrl}
                  onChange={(e) => setLiveShareUrl(e.target.value)}
                  placeholder="vsls://..."
                  className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-green-400"
                />
              </div>

              <button
                onClick={handleSubmitLiveShare}
                disabled={!liveShareUrl.trim() || submittingLiveShare}
                className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-bold text-lg rounded-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingLiveShare ? 'Submitting...' : 'Start Live Share Session'}
              </button>
            </div>

            {/* Cancel button */}
            <div className="flex gap-4 justify-center pt-4">
              <button
                onClick={handleCancelRequest}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all"
              >
                Cancel Request
              </button>
            </div>
          </div>
        </div>
      );
    }

    // STATE: live - Session is active
    if (requestStatus === 'live') {
      return (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
          <div className="text-center space-y-6">
            {/* Live icon with pulse */}
            <div className="inline-block relative">
              <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center animate-pulse">
                <div className="w-16 h-16 rounded-full bg-green-500/40 flex items-center justify-center">
                  <div className="text-4xl">🎥</div>
                </div>
              </div>
              <div className="absolute -top-1 -right-1">
                <div className="w-6 h-6 bg-red-500 rounded-full animate-pulse"></div>
              </div>
            </div>

            {/* Status text */}
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-white">
                Session Active with {currentRequest.reviewer_name || 'Reviewer'}
              </h2>
              <p className="text-white/70 text-lg">
                Your Live Share session is running. The reviewer can now see and edit your code.
              </p>
            </div>

            {/* Session info */}
            <div className="bg-green-500/10 rounded-xl p-6 border-2 border-green-400/40 max-w-2xl mx-auto">
              <div className="space-y-3 text-white/90">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Reviewer:</span>
                  <span className="text-white">{currentRequest.reviewer_name || 'Unknown'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Status:</span>
                  <span className="px-3 py-1 bg-green-500 rounded-full text-white text-sm">
                    🟢 Live
                  </span>
                </div>
                {currentRequest.live_share_url && (
                  <div className="pt-3 border-t border-white/20">
                    <span className="font-semibold block mb-2">Live Share URL:</span>
                    <code className="text-xs text-white/70 bg-black/30 px-3 py-2 rounded block break-all">
                      {currentRequest.live_share_url}
                    </code>
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 max-w-2xl mx-auto text-left">
              <h3 className="text-xl font-semibold text-white mb-3">💡 Tips for a great session:</h3>
              <ul className="space-y-2 text-white/80">
                <li>✓ Explain what you've tried so far</li>
                <li>✓ Ask questions if something is unclear</li>
                <li>✓ Take notes on the solutions provided</li>
                <li>✓ When done, click "End Session" below</li>
              </ul>
            </div>

            {/* End Session button */}
            <div className="flex gap-4 justify-center pt-4">
              <button
                onClick={handleEndSession}
                className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white font-bold text-lg rounded-xl transition-all hover:scale-105"
              >
                End Session
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Fallback for other statuses
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
        <div className="text-center text-white">
          <p>Request status: {requestStatus}</p>
          <button
            onClick={() => setMode('form')}
            className="mt-4 px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl font-semibold transition-all"
          >
            Back to Form
          </button>
        </div>
      </div>
    );
  }

  // Form Mode UI
  return (
    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border-2 border-white/20">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">
          Request Code Review
        </h2>
        <p className="text-white/70">
          Tell us about your issue, and we'll find you an expert to help
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Programming Language (Auto-detect or Manual) */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Programming Language
          </label>
          <input
            type="text"
            value={programmingLanguage}
            onChange={(e) => setProgrammingLanguage(e.target.value)}
            placeholder="e.g., TypeScript, Python, JavaScript"
            className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60"
          />
          <p className="text-white/50 text-sm mt-1">
            💡 In VS Code extension, this will be auto-detected from your file
          </p>
        </div>

        {/* Error Location (Required) */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Where do you think the issue is? <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={errorLocation}
            onChange={(e) => setErrorLocation(e.target.value)}
            placeholder="e.g., 'The loop in the render function' or 'API fetch call in login.ts'"
            className={`w-full px-4 py-3 bg-white/10 border-2 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 ${
              errors.errorLocation ? 'border-red-400' : 'border-white/20'
            }`}
            required
          />
          {errors.errorLocation && (
            <p className="text-red-400 text-sm mt-1">{errors.errorLocation}</p>
          )}
        </div>

        {/* Description (Required) */}
        <div>
          <label className="block text-white font-semibold mb-2">
            What is happening vs what should happen? <span className="text-red-400">*</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the problem you're facing and what you expected to happen..."
            rows={4}
            className={`w-full px-4 py-3 bg-white/10 border-2 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 resize-none ${
              errors.description ? 'border-red-400' : 'border-white/20'
            }`}
            required
          />
          {errors.description && (
            <p className="text-red-400 text-sm mt-1">{errors.description}</p>
          )}
        </div>

        {/* Code Snippet (Optional) */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Code Snippet (Optional)
          </label>
          <textarea
            value={codeSnippet}
            onChange={(e) => setCodeSnippet(e.target.value)}
            placeholder="Paste relevant code here..."
            rows={6}
            className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 resize-none font-mono text-sm"
          />
        </div>

        {/* Tech Stack (Optional) */}
        <div>
          <label className="block text-white font-semibold mb-2">
            Tech Stack (Optional)
          </label>
          <input
            type="text"
            value={techStack}
            onChange={(e) => setTechStack(e.target.value)}
            placeholder="e.g., React, Next.js, PostgreSQL (comma-separated)"
            className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60"
          />
        </div>

        {/* Urgency Toggle - Traffic Light UI */}
        <div>
          <label className="block text-white font-semibold mb-3">
            Urgency Level
          </label>
          <div className="flex gap-4">
            {/* Low - Green */}
            <button
              type="button"
              onClick={() => setUrgency('low')}
              className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                urgency === 'low'
                  ? 'bg-green-500/30 border-green-400 scale-105'
                  : 'bg-white/5 border-white/20 hover:bg-white/10'
              }`}
            >
              <div className="text-4xl mb-2">🟢</div>
              <div className="text-white font-semibold">Low</div>
              <div className="text-white/60 text-sm">Not urgent</div>
            </button>

            {/* Medium - Yellow */}
            <button
              type="button"
              onClick={() => setUrgency('medium')}
              className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                urgency === 'medium'
                  ? 'bg-yellow-500/30 border-yellow-400 scale-105'
                  : 'bg-white/5 border-white/20 hover:bg-white/10'
              }`}
            >
              <div className="text-4xl mb-2">🟡</div>
              <div className="text-white font-semibold">Medium</div>
              <div className="text-white/60 text-sm">Need help soon</div>
            </button>

            {/* Critical - Red */}
            <button
              type="button"
              onClick={() => setUrgency('high')}
              className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                urgency === 'high'
                  ? 'bg-red-500/30 border-red-400 scale-105'
                  : 'bg-white/5 border-white/20 hover:bg-white/10'
              }`}
            >
              <div className="text-4xl mb-2">🔴</div>
              <div className="text-white font-semibold">Critical</div>
              <div className="text-white/60 text-sm">Urgent help needed</div>
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-4 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-bold text-lg rounded-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
