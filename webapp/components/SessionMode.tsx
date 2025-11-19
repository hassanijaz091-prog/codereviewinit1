'use client';

import { useState, useEffect, useRef } from 'react';

interface CodeUpdate {
  id: string;
  summary: string;
  timestamp: Date;
}

interface Message {
  id: string;
  role: 'user' | 'expert';
  content: string;
  timestamp: Date;
}

interface SessionModeProps {
  sessionId: string;
  liveShareUrl: string;
  onEndSession: () => void;
}

export default function SessionMode({ sessionId, liveShareUrl, onEndSession }: SessionModeProps) {
  const [updates, setUpdates] = useState<CodeUpdate[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Listen for code updates from the extension
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;

      if (message.type === 'codeUpdate') {
        setUpdates(prev => [{
          id: Date.now().toString(),
          summary: message.summary,
          timestamp: new Date(),
        }, ...prev]);
      }

      if (message.type === 'chatMessage') {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: message.role,
          content: message.content,
          timestamp: new Date(),
        }]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!messageInput.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageInput,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, newMessage]);

    // Send to VS Code extension (which will relay via Supabase)
    if (typeof window !== 'undefined' && (window as any).vscode) {
      (window as any).vscode.postMessage({
        type: 'sendChatMessage',
        sessionId,
        message: messageInput,
      });
    }

    setMessageInput('');
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      {/* Header */}
      <div className="bg-green-600 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">🤝 Expert Session</h1>
            <p className="text-sm opacity-90 mt-1">Live collaboration active</p>
          </div>
          <button
            onClick={onEndSession}
            className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-sm transition"
          >
            End Session
          </button>
        </div>
      </div>

      {/* Live Share Link */}
      <div className="p-3 bg-gray-900 border-b border-gray-800">
        <div className="text-xs text-gray-400 mb-1">Share this link:</div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={liveShareUrl}
            readOnly
            className="flex-1 px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs font-mono"
          />
          <button
            onClick={() => navigator.clipboard.writeText(liveShareUrl)}
            className="px-2 py-1 bg-purple-600 hover:bg-purple-700 rounded text-xs"
          >
            Copy
          </button>
        </div>
      </div>

      {/* Top Half - AI Observer (Updates) */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-2 bg-gray-900 border-b border-gray-800">
          <h2 className="text-sm font-semibold">📝 Live Updates</h2>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-2">
          {updates.length === 0 ? (
            <div className="text-center text-gray-500 text-sm py-8">
              No updates yet. Expert changes will appear here.
            </div>
          ) : (
            updates.map(update => (
              <div key={update.id} className="vibe-card border-green-800 bg-green-950/20">
                <div className="flex items-start gap-2">
                  <span className="text-lg">✅</span>
                  <div className="flex-1">
                    <p className="text-sm">{update.summary}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {update.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Half - Chat */}
      <div className="flex-1 flex flex-col min-h-0 border-t-2 border-gray-800">
        <div className="px-4 py-2 bg-gray-900">
          <h2 className="text-sm font-semibold">💬 Chat with Expert</h2>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-2">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 text-sm py-8">
              Start chatting with your expert...
            </div>
          ) : (
            messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                    msg.role === 'user'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-100'
                  }`}
                >
                  <p>{msg.content}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {msg.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 bg-gray-900 border-t border-gray-800">
          <div className="flex gap-2">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm focus:outline-none focus:border-purple-500"
            />
            <button
              onClick={sendMessage}
              disabled={!messageInput.trim()}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
