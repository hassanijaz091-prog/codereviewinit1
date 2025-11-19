'use client';

import { useState } from 'react';
import { signup } from '@/lib/auth';
import { isValidEmail, isValidPassword, isValidUsername } from '@/lib/auth';
import type { UserRole } from '@/lib/types-enhanced';

interface SignupFormProps {
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export default function SignupForm({ onSuccess, onSwitchToLogin }: SignupFormProps) {
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    role: 'user' as UserRole,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Username validation
    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else {
      const usernameCheck = isValidUsername(formData.username);
      if (!usernameCheck.valid) {
        newErrors.username = usernameCheck.error || 'Invalid username';
      }
    }

    // Full name validation
    if (!formData.full_name || formData.full_name.trim().length < 2) {
      newErrors.full_name = 'Full name is required (at least 2 characters)';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      const passwordCheck = isValidPassword(formData.password);
      if (!passwordCheck.valid) {
        newErrors.password = passwordCheck.errors[0];
      }
    }

    // Confirm password
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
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
    setErrors({});

    try {
      const result = await signup({
        email: formData.email,
        username: formData.username,
        password: formData.password,
        full_name: formData.full_name,
        role: formData.role,
      });

      if (result.error) {
        setErrors({ general: result.error });
      } else {
        onSuccess();
      }
    } catch (error) {
      console.error('Signup error:', error);
      setErrors({ general: 'An unexpected error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    // Clear error for this field
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Create Account</h1>
        <p className="text-purple-100">Join the Vibe Coder community</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* General Error */}
        {errors.general && (
          <div className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 text-white text-sm">
            {errors.general}
          </div>
        )}

        {/* Full Name */}
        <div>
          <label className="block text-white font-semibold mb-2">Full Name</label>
          <input
            type="text"
            value={formData.full_name}
            onChange={(e) => handleChange('full_name', e.target.value)}
            placeholder="John Doe"
            className={`w-full px-4 py-3 bg-white/10 border-2 ${
              errors.full_name ? 'border-red-500' : 'border-white/20'
            } rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all`}
          />
          {errors.full_name && <p className="text-red-300 text-sm mt-1">{errors.full_name}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="block text-white font-semibold mb-2">Email</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="you@example.com"
            className={`w-full px-4 py-3 bg-white/10 border-2 ${
              errors.email ? 'border-red-500' : 'border-white/20'
            } rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all`}
          />
          {errors.email && <p className="text-red-300 text-sm mt-1">{errors.email}</p>}
        </div>

        {/* Username */}
        <div>
          <label className="block text-white font-semibold mb-2">Username</label>
          <input
            type="text"
            value={formData.username}
            onChange={(e) => handleChange('username', e.target.value)}
            placeholder="johndoe"
            className={`w-full px-4 py-3 bg-white/10 border-2 ${
              errors.username ? 'border-red-500' : 'border-white/20'
            } rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all`}
          />
          {errors.username && <p className="text-red-300 text-sm mt-1">{errors.username}</p>}
        </div>

        {/* Role Selection */}
        <div>
          <label className="block text-white font-semibold mb-2">I am a...</label>
          <select
            value={formData.role}
            onChange={(e) => handleChange('role', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-xl text-white focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all appearance-none cursor-pointer"
          >
            <option value="user" className="bg-purple-900">User (Get help with code)</option>
            <option value="reviewer" className="bg-purple-900">Reviewer (Help others)</option>
            <option value="both" className="bg-purple-900">Both</option>
          </select>
          <p className="text-white/70 text-sm mt-2">
            {formData.role === 'user' && '👨‍💻 You can request code reviews from experts'}
            {formData.role === 'reviewer' && '👨‍💼 You can review code and help others'}
            {formData.role === 'both' && '🌟 You can both give and receive help'}
          </p>
        </div>

        {/* Password */}
        <div>
          <label className="block text-white font-semibold mb-2">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="••••••••"
              className={`w-full px-4 py-3 bg-white/10 border-2 ${
                errors.password ? 'border-red-500' : 'border-white/20'
              } rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
          {errors.password && <p className="text-red-300 text-sm mt-1">{errors.password}</p>}
          <p className="text-white/60 text-xs mt-1">
            At least 8 characters, 1 uppercase, 1 lowercase, 1 number
          </p>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-white font-semibold mb-2">Confirm Password</label>
          <input
            type={showPassword ? 'text' : 'password'}
            value={formData.confirmPassword}
            onChange={(e) => handleChange('confirmPassword', e.target.value)}
            placeholder="••••••••"
            className={`w-full px-4 py-3 bg-white/10 border-2 ${
              errors.confirmPassword ? 'border-red-500' : 'border-white/20'
            } rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 focus:bg-white/20 transition-all`}
          />
          {errors.confirmPassword && <p className="text-red-300 text-sm mt-1">{errors.confirmPassword}</p>}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-white text-purple-600 py-4 rounded-xl font-bold text-lg hover:bg-purple-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 active:scale-95"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>

        {/* Switch to Login */}
        <div className="text-center">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-white/80 hover:text-white font-semibold"
          >
            Already have an account? <span className="underline">Log in</span>
          </button>
        </div>
      </form>
    </div>
  );
}
