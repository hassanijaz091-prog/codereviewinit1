'use client';

import { useState, useEffect, useRef } from 'react';
import type { UserProfile, ReviewRequest, ChatMessage } from '@/lib/types-enhanced';
import {
  sendMessage,
  getSessionMessages,
  subscribeToSessionMessages,
  endSession
} from '@/lib/supabase-core';

interface ReviewerSessionViewProps {
  reviewer: UserProfile;
  user: UserProfile;
  sessionId: string;
  onEndSession: () => void;
}

export default function ReviewerSessionView({
  reviewer,
  user,
  sessionId,
  onEndSession,
}: ReviewerSessionViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sessionActive, setSessionActive] = useState(false);
  const [userRequests, setUserRequests] = useState<ReviewRequest[]>([]);
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0); // in seconds
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadMessages();
    loadUserRequests();

    // Subscribe to new messages
    try {
      const channel = subscribeToSessionMessages(sessionId, (message) => {
        setMessages((prev) => [...prev, message]);
      });

      return () => {
        try {
          channel?.unsubscribe();
        } catch (error) {
          console.warn('Error unsubscribing from messages:', error);
        }
      };
    } catch (error) {
      console.warn('Error subscribing to messages:', error);
    }
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Timer effect - updates every second when session is active
  useEffect(() => {
    if (sessionActive && sessionStartTime) {
      timerIntervalRef.current = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - sessionStartTime.getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [sessionActive, sessionStartTime]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    try {
      const msgs = await getSessionMessages(sessionId);
      setMessages(msgs || []);
    } catch (error) {
      console.warn('Error loading messages:', error);
      setMessages([]);
    }
  };

  const loadUserRequests = async () => {
    try {
      // TODO: Implement fetching user's review requests
      // For now, using mock data
      setUserRequests([
        {
          id: '1',
          user_id: user.id,
          user_name: user.username,
          title: 'React Hook Issue',
          description: 'Need help with useEffect dependency array',
          code_snippet: 'useEffect(() => { fetchData(); }, []);',
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as ReviewRequest,
      ]);
    } catch (error) {
      console.warn('Error loading user requests:', error);
      setUserRequests([]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !sessionActive) return;

    try {
      const message = await sendMessage(
        sessionId,
        reviewer.id,
        reviewer.username,
        reviewer.role,
        newMessage
      );

      if (message) {
        setNewMessage('');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    }
  };

  const handleStartSession = () => {
    const now = new Date();
    setSessionStartTime(now);
    setSessionActive(true);
    setElapsedTime(0);
  };

  const handleEndSession = async () => {
    if (!sessionStartTime) {
      setSessionActive(false);
      setMessages([]);
      onEndSession();
      return;
    }

    // Calculate final duration
    const endTime = new Date();
    const durationInSeconds = Math.floor((endTime.getTime() - sessionStartTime.getTime()) / 1000);
    const durationInMinutes = Math.ceil(durationInSeconds / 60);

    console.log(`Session duration: ${formatTime(durationInSeconds)} (${durationInSeconds} seconds / ${durationInMinutes} minutes)`);

    // Save session duration to database
    try {
      await endSession(sessionId, {
        resolution_status: 'resolved', // Default for now, can be updated later
        resolution_notes: `Session lasted ${formatTime(durationInSeconds)}`,
      });
      console.log('Session ended and saved to database');
    } catch (error) {
      console.error('Error saving session to database:', error);
    }

    // Reset state
    setSessionActive(false);
    setMessages([]);
    setSessionStartTime(null);
    setElapsedTime(0);

    // Clear timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    onEndSession();
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleRequestExpansion = (requestId: string) => {
    setExpandedRequest(expandedRequest === requestId ? null : requestId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-white mb-2">
                Session with {user.full_name || user.username}
              </h1>
              <p className="text-purple-100">@{user.username}</p>
            </div>

            {/* Timer Display */}
            {sessionActive && (
              <div className="flex flex-col items-center mr-6">
                <div className="text-sm text-white/60 mb-1">Session Duration</div>
                <div className="text-3xl font-mono font-bold text-white bg-black/30 px-6 py-3 rounded-xl">
                  {formatTime(elapsedTime)}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              {!sessionActive ? (
                <button
                  onClick={handleStartSession}
                  className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-all hover:scale-105"
                >
                  Start Session
                </button>
              ) : (
                <button
                  onClick={handleEndSession}
                  className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all hover:scale-105"
                >
                  End Session
                </button>
              )}
              <button
                onClick={onEndSession}
                className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl transition-all"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Chat and Status */}
          <div className="lg:col-span-2 space-y-6">
            {/* Live Chat Section */}
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl overflow-hidden">
              <div className="bg-white/20 px-6 py-4 border-b-2 border-white/20">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  💬 Live Chat
                  {sessionActive && (
                    <span className="text-sm bg-green-500 px-3 py-1 rounded-full">Active</span>
                  )}
                </h2>
              </div>

              {/* Messages */}
              <div className="h-96 overflow-y-auto p-6 space-y-4">
                {!sessionActive ? (
                  <div className="flex items-center justify-center h-full text-white/60">
                    <p>Start the session to begin chatting</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-white/60">
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${
                        msg.sender_id === reviewer.id ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[70%] rounded-xl px-4 py-3 ${
                          msg.sender_id === reviewer.id
                            ? 'bg-purple-500 text-white'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <div className="text-xs opacity-70 mb-1">{msg.sender_name}</div>
                        <div>{msg.content}</div>
                        <div className="text-xs opacity-70 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-4 border-t-2 border-white/20">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={sessionActive ? 'Type your message...' : 'Start session to chat'}
                    disabled={!sessionActive}
                    className="flex-1 px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!sessionActive || !newMessage.trim()}
                    className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </div>
              </form>
            </div>

            {/* Get Live Now Section (Bottom) */}
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                🎥 Live Share
              </h2>
              <p className="text-white/80 mb-4">
                Request the user to share their Live Share link for real-time collaboration
              </p>
              <button className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-bold text-lg rounded-xl transition-all hover:scale-105">
                Get Live Now
              </button>
              <p className="text-white/60 text-sm mt-3 text-center">
                User will be prompted to share their VS Code Live Share link
              </p>
            </div>
          </div>

          {/* Right Column: User Status and Review Requests */}
          <div className="space-y-6">
            {/* User Status Section */}
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-white mb-4">User Status</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full ${
                    user.status === 'online' ? 'bg-green-500' :
                    user.status === 'in_session' ? 'bg-blue-500' :
                    user.status === 'away' ? 'bg-yellow-500' : 'bg-gray-500'
                  }`} />
                  <span className="text-white font-semibold">
                    {user.status.charAt(0).toUpperCase() + user.status.slice(1).replace('_', ' ')}
                  </span>
                </div>
                <div className="border-t border-white/20 pt-3 space-y-2 text-white/80">
                  <p><span className="font-semibold">Email:</span> {user.email}</p>
                  <p><span className="font-semibold">Role:</span> {user.role}</p>
                  <p><span className="font-semibold">Total Sessions:</span> {user.total_sessions || 0}</p>
                  <p><span className="font-semibold">Issues Resolved:</span> {user.resolved_count || 0}</p>
                </div>
              </div>
            </div>

            {/* Review Requests Section */}
            <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-white mb-4">Review Requests</h2>
              <div className="space-y-3">
                {userRequests.length === 0 ? (
                  <p className="text-white/60 text-center py-4">No review requests</p>
                ) : (
                  userRequests.map((request) => (
                    <div
                      key={request.id}
                      className="bg-white/10 border-2 border-white/20 rounded-xl overflow-hidden transition-all"
                    >
                      <button
                        onClick={() => toggleRequestExpansion(request.id)}
                        className="w-full px-4 py-3 text-left hover:bg-white/10 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-white font-bold">{request.title}</h3>
                          <span className="text-white text-xl">
                            {expandedRequest === request.id ? '▼' : '▶'}
                          </span>
                        </div>
                        <p className="text-white/60 text-sm mt-1">
                          {request.programming_language || 'General'} • {new Date(request.created_at).toLocaleDateString()}
                        </p>
                      </button>

                      {expandedRequest === request.id && (
                        <div className="px-4 pb-4 border-t-2 border-white/20 mt-2 pt-4 space-y-3">
                          <div>
                            <h4 className="text-white/80 font-semibold mb-1">Description:</h4>
                            <p className="text-white">{request.description}</p>
                          </div>
                          {request.code_snippet && (
                            <div>
                              <h4 className="text-white/80 font-semibold mb-1">Code Snippet:</h4>
                              <pre className="bg-black/30 p-3 rounded-lg text-white text-sm overflow-x-auto">
                                <code>{request.code_snippet}</code>
                              </pre>
                            </div>
                          )}
                          {request.programming_language && (
                            <div>
                              <h4 className="text-white/80 font-semibold mb-1">Language:</h4>
                              <span className="inline-block bg-purple-500 px-3 py-1 rounded-full text-white text-sm">
                                {request.programming_language}
                              </span>
                            </div>
                          )}
                          {request.difficulty_level && (
                            <div>
                              <h4 className="text-white/80 font-semibold mb-1">Difficulty:</h4>
                              <span className={`inline-block px-3 py-1 rounded-full text-white text-sm ${
                                request.difficulty_level === 'beginner' ? 'bg-green-500' :
                                request.difficulty_level === 'intermediate' ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}>
                                {request.difficulty_level}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
