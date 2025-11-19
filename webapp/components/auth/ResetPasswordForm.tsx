'use client';

import { useState } from 'react';
import { resetPassword, isValidEmail, isValidPassword } from '@/lib/auth';

interface ResetPasswordFormProps {
  onSuccess: () => void;
  onBack: () => void;
}

export default function ResetPasswordForm({ onSuccess, onBack }: ResetPasswordFormProps) {
  const [formData, setFormData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Password validation
    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else {
      const passwordCheck = isValidPassword(formData.newPassword);
      if (!passwordCheck.valid) {
        newErrors.newPassword = passwordCheck.errors[0];
      }
    }

    // Confirm password
    if (formData.newPassword !== formData.confirmPassword) {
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
    setSuccessMessage('');

    try {
      const result = await resetPassword(formData.email, formData.newPassword);

      if (result.error) {
        setErrors({ general: result.error });
      } else {
        setSuccessMessage('Password reset successfully! You can now log in with your new password.');
        // Clear form
        setFormData({ email: '', newPassword: '', confirmPassword: '' });
        // Redirect to login after 2 seconds
        setTimeout(() => {
          onSuccess();
        }, 2000);
      }
    } catch (error) {
      console.error('Reset password error:', error);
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
        <h1 className="text-4xl font-bold text-white mb-2">Reset Password</h1>
        <p className="text-purple-100">Enter your email and new password</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Success Message */}
        {successMessage && (
          <div className="bg-green-500/20 border-2 border-green-500 rounded-xl p-4 text-white text-sm">
            {successMessage}
          </div>
        )}

        {/* General Error */}
        {errors.general && (
          <div className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 text-white text-sm">
            {errors.general}
          </div>
        )}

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

        {/* New Password */}
        <div>
          <label className="block text-white font-semibold mb-2">New Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={formData.newPassword}
              onChange={(e) => handleChange('newPassword', e.target.value)}
              placeholder="••••••••"
              className={`w-full px-4 py-3 bg-white/10 border-2 ${
                errors.newPassword ? 'border-red-500' : 'border-white/20'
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
          {errors.newPassword && <p className="text-red-300 text-sm mt-1">{errors.newPassword}</p>}
          <p className="text-white/60 text-xs mt-1">
            At least 8 characters, 1 uppercase, 1 lowercase, 1 number
          </p>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-white font-semibold mb-2">Confirm New Password</label>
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
          disabled={loading || !!successMessage}
          className="w-full bg-white text-purple-600 py-4 rounded-xl font-bold text-lg hover:bg-purple-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 active:scale-95"
        >
          {loading ? 'Resetting Password...' : 'Reset Password'}
        </button>

        {/* Back to Login */}
        <div className="text-center">
          <button
            type="button"
            onClick={onBack}
            className="text-white/80 hover:text-white font-semibold"
          >
            <span className="underline">Back to Login</span>
          </button>
        </div>
      </form>
    </div>
  );
}
