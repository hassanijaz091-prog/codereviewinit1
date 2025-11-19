'use client';

import { useState, useEffect, useRef } from 'react';
import type { User, Session, ChatMessage } from '@/lib/types';
import {
  getSessionMessages,
  sendChatMessage,
  subscribeToSessionMessages,
  endReviewSession,
  updateSessionLiveShareUrl,
  isSupabaseConfigured,
} from '@/lib/supabase';

interface LiveCommunicationProps {
  currentUser: User;
  otherUser: User;
  session: Session;
  onEndSession: () => void;
}

export default function LiveCommunication({
  currentUser,
  otherUser,
  session,
  onEndSession,
}: LiveCommunicationProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [liveShareUrl, setLiveShareUrl] = useState(session.live_share_url || '');
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load messages on mount
  useEffect(() => {
    loadMessages();
  }, [session.id]);

  // Subscribe to real-time messages
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const channel = subscribeToSessionMessages(session.id, (message) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      channel.unsubscribe();
    };
  }, [session.id]);

  // Auto-scroll to latest message
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Listen for Live Share URL from extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const { type, liveShareUrl: url } = event.data;

      if (type === 'liveShareUrlCreated' && url) {
        setLiveShareUrl(url);
        // Save to session
        if (isSupabaseConfigured()) {
          updateSessionLiveShareUrl(session.id, url);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [session.id]);

  async function loadMessages() {
    if (!isSupabaseConfigured()) {
      return;
    }

    try {
      const msgs = await getSessionMessages(session.id);
      setMessages(msgs);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();

    if (!newMessage.trim() || sending) {
      return;
    }

    setSending(true);

    try {
      if (isSupabaseConfigured()) {
        await sendChatMessage(
          session.id,
          currentUser.id,
          currentUser.name,
          currentUser.role,
          newMessage.trim()
        );
      } else {
        // Mock message for development
        const mockMessage: ChatMessage = {
          id: Date.now().toString(),
          session_id: session.id,
          sender_id: currentUser.id,
          sender_name: currentUser.name,
          sender_role: currentUser.role,
          content: newMessage.trim(),
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, mockMessage]);
      }

      setNewMessage('');
      inputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  }

  async function handleEndSession() {
    if (!confirm('Are you sure you want to end this session?')) {
      return;
    }

    try {
      if (isSupabaseConfigured()) {
        await endReviewSession(session.id);
      }

      // Notify extension to end Live Share
      window.parent.postMessage({ type: 'endSession', sessionId: session.id }, '*');

      onEndSession();
    } catch (error) {
      console.error('Error ending session:', error);
      alert('Failed to end session');
    }
  }

  function handleStartLiveShare() {
    // Notify extension to start Live Share
    window.parent.postMessage({ type: 'startLiveShare' }, '*');
  }

  function handleCopyLiveShareUrl() {
    if (!liveShareUrl) return;

    navigator.clipboard.writeText(liveShareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function formatTime(timestamp: string): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md border-b-2 border-white/20 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                Session with {otherUser.name}
                <span className="text-lg">
                  {currentUser.role === 'reviewer' ? '👨‍💻' : '👨‍💼'}
                </span>
              </h1>
              <p className="text-purple-100 text-sm">
                {currentUser.role === 'reviewer' ? 'Helping with code review' : 'Getting help'}
              </p>
            </div>

            <button
              onClick={handleEndSession}
              className="bg-red-500/80 hover:bg-red-500 text-white px-6 py-2 rounded-xl font-semibold transition-all hover:scale-105"
            >
              End Session
            </button>
          </div>

          {/* Live Share Section */}
          <div className="bg-white/10 border-2 border-white/20 rounded-xl p-4">
            {liveShareUrl ? (
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-black/20 rounded-lg px-4 py-2 text-white font-mono text-sm overflow-hidden overflow-ellipsis">
                  {liveShareUrl}
                </div>
                <button
                  onClick={handleCopyLiveShareUrl}
                  className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all"
                >
                  {copied ? '✓ Copied!' : 'Copy URL'}
                </button>
              </div>
            ) : (
              <button
                onClick={handleStartLiveShare}
                className="w-full bg-green-500/80 hover:bg-green-500 text-white px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105 flex items-center justify-center gap-2"
              >
                <span>🔗</span>
                Start Live Share Session
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-4xl mx-auto space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-white/60 py-12">
              <p className="text-lg mb-2">No messages yet</p>
              <p className="text-sm">Send a message to start the conversation!</p>
            </div>
          ) : (
            messages.map((message) => {
              const isCurrentUser = message.sender_id === currentUser.id;

              return (
                <div
                  key={message.id}
                  className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`
                      max-w-[70%] rounded-2xl px-4 py-3
                      ${isCurrentUser
                        ? 'bg-blue-500 text-white'
                        : 'bg-white/20 text-white backdrop-blur-md'
                      }
                    `}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">
                        {message.sender_name}
                      </span>
                      <span className={`text-xs ${isCurrentUser ? 'text-blue-100' : 'text-white/60'}`}>
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                    <p className="break-words">{message.content}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message Input */}
      <div className="bg-white/10 backdrop-blur-md border-t-2 border-white/20 p-4">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 px-6 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
