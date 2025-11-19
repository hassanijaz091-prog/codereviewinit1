'use client';

import { useState } from 'react';
import type { UserRole } from '@/lib/types';

interface RoleSelectionProps {
  onRoleSelected: (role: UserRole, userName: string) => void;
}

export default function RoleSelection({ onRoleSelected }: RoleSelectionProps) {
  const [userName, setUserName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [showNameInput, setShowNameInput] = useState(false);

  const handleRoleClick = (role: UserRole) => {
    setSelectedRole(role);
    setShowNameInput(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim() && selectedRole) {
      onRoleSelected(selectedRole, userName.trim());
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 p-4">
      <div className="w-full max-w-2xl">
        {!showNameInput ? (
          // Role Selection Screen
          <div className="text-center">
            <h1 className="text-5xl font-bold text-white mb-4">
              Vibe Coder
            </h1>
            <p className="text-xl text-purple-100 mb-12">
              Real-time code review platform
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-stretch">
              {/* Reviewer Button */}
              <button
                onClick={() => handleRoleClick('reviewer')}
                className="group relative flex-1 bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-2xl p-8 hover:bg-white/20 hover:border-white/40 transition-all duration-300 hover:scale-105 hover:shadow-2xl"
              >
                <div className="text-6xl mb-4">👨‍💼</div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  Reviewer
                </h2>
                <p className="text-purple-100">
                  Help users with code reviews
                </p>
                <div className="absolute inset-0 bg-gradient-to-br from-green-400/20 to-blue-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </button>

              {/* User Button */}
              <button
                onClick={() => handleRoleClick('user')}
                className="group relative flex-1 bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-2xl p-8 hover:bg-white/20 hover:border-white/40 transition-all duration-300 hover:scale-105 hover:shadow-2xl"
              >
                <div className="text-6xl mb-4">👨‍💻</div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  User
                </h2>
                <p className="text-purple-100">
                  Get help with your code
                </p>
                <div className="absolute inset-0 bg-gradient-to-br from-purple-400/20 to-pink-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </button>
            </div>
          </div>
        ) : (
          // Name Input Screen
          <div className="bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-2xl p-8">
            <button
              onClick={() => {
                setShowNameInput(false);
                setSelectedRole(null);
              }}
              className="text-white/60 hover:text-white mb-6 flex items-center gap-2"
            >
              ← Back
            </button>

            <div className="text-center mb-8">
              <div className="text-6xl mb-4">
                {selectedRole === 'reviewer' ? '👨‍💼' : '👨‍💻'}
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                Welcome, {selectedRole === 'reviewer' ? 'Reviewer' : 'User'}!
              </h2>
              <p className="text-purple-100">
                What should we call you?
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-6 py-4 bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all text-lg"
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={!userName.trim()}
                className="w-full bg-white text-purple-600 py-4 rounded-xl font-bold text-lg hover:bg-purple-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 active:scale-95"
              >
                Continue
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
