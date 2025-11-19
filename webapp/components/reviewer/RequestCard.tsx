'use client';

import { useState } from 'react';
import type { ReviewRequest } from '@/lib/types-enhanced';

interface RequestCardProps {
  request: ReviewRequest;
  onPeek: (request: ReviewRequest) => void;
}

export default function RequestCard({ request, onPeek }: RequestCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const getLanguageIcon = (lang?: string) => {
    if (!lang) return '💻';
    const lower = lang.toLowerCase();
    if (lower.includes('javascript') || lower.includes('js')) return '🟨';
    if (lower.includes('typescript') || lower.includes('ts')) return '🔷';
    if (lower.includes('python')) return '🐍';
    if (lower.includes('java')) return '☕';
    if (lower.includes('rust')) return '🦀';
    if (lower.includes('go')) return '🔵';
    if (lower.includes('c++') || lower.includes('cpp')) return '⚙️';
    if (lower.includes('ruby')) return '💎';
    if (lower.includes('php')) return '🐘';
    return '💻';
  };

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

  const getTimeInQueue = (createdAt: string): string => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMinutes = Math.floor((now.getTime() - created.getTime()) / 1000 / 60);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes === 1) return '1 min ago';
    if (diffMinutes < 60) return `${diffMinutes} mins ago`;

    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    if (hours === 1) return `1h ${mins}m ago`;
    return `${hours}h ${mins}m ago`;
  };

  const truncate = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div
      className="relative bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-xl p-4 transition-all hover:bg-white/15 hover:scale-102 hover:shadow-xl cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onPeek(request)}
    >
      {/* Top Line: Language Icon + Urgency */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{getLanguageIcon(request.programming_language)}</span>
          <span className="text-white font-semibold">
            {request.programming_language || 'General'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg">{getUrgencyIcon(request.urgency)}</span>
          <span className={`px-2 py-1 rounded-full text-white text-xs font-semibold ${getUrgencyColor(request.urgency)}`}>
            {request.urgency.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Middle: Error Location (Truncated) */}
      <div className="mb-3">
        <p className="text-white/80 text-sm font-semibold mb-1">Error Location:</p>
        <p className="text-white text-base">
          {truncate(request.error_location || request.title || 'No location specified', 60)}
        </p>
      </div>

      {/* Bottom: Time in Queue */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-white/60 text-sm">
          <span>⏱️</span>
          <span>{getTimeInQueue(request.created_at)}</span>
        </div>
        <div className="text-white/60 text-sm">
          by @{request.user_name}
        </div>
      </div>

      {/* Hover: Peek Button */}
      {isHovered && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-xl flex items-center justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPeek(request);
            }}
            className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white font-bold rounded-xl transition-all hover:scale-105"
          >
            👀 Peek
          </button>
        </div>
      )}

      {/* Tech Stack Pills (if available) */}
      {request.tech_stack && request.tech_stack.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {request.tech_stack.slice(0, 3).map((tech, idx) => (
            <span
              key={idx}
              className="px-2 py-1 bg-blue-500/30 border border-blue-400/50 rounded-full text-white text-xs"
            >
              {tech}
            </span>
          ))}
          {request.tech_stack.length > 3 && (
            <span className="px-2 py-1 bg-white/10 rounded-full text-white/60 text-xs">
              +{request.tech_stack.length - 3} more
            </span>
          )}
        </div>
      )}
    </div>
  );
}
