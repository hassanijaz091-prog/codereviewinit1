// ============================================
// AUTHENTICATION HELPER FUNCTIONS
// ============================================

import { supabase } from './supabase';
import type {
  UserProfile,
  LoginCredentials,
  SignupData,
  AuthResponse,
} from './types-enhanced';

// ============================================
// PASSWORD HASHING (using bcrypt via Supabase)
// ============================================

/**
 * Hash a password using bcrypt
 * Note: In production, use Supabase Auth or a secure backend
 */
export async function hashPassword(password: string): Promise<string> {
  // For now, we'll use a simple hash
  // TODO: Implement proper bcrypt hashing via Edge Function
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Verify password against hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

/**
 * Sign up a new user
 */
export async function signup(data: SignupData): Promise<AuthResponse> {
  try {
    // Validate input
    if (!data.email || !data.password || !data.username || !data.full_name) {
      return {
        user: null,
        error: 'All fields are required',
      };
    }

    // Check if email or username already exists
    const { data: existingUsers, error: checkError } = await supabase
      .from('user_profiles')
      .select('email, username')
      .or(`email.eq.${data.email},username.eq.${data.username}`)
      .limit(1);

    if (checkError) {
      console.error('Error checking existing user:', checkError);
      return {
        user: null,
        error: 'Failed to check existing users',
      };
    }

    if (existingUsers && existingUsers.length > 0) {
      const existing = existingUsers[0];
      if (existing.email === data.email) {
        return { user: null, error: 'Email already registered' };
      }
      if (existing.username === data.username) {
        return { user: null, error: 'Username already taken' };
      }
    }

    // Hash password
    const password_hash = await hashPassword(data.password);

    // Create user profile
    const { data: newUser, error: insertError } = await supabase
      .from('user_profiles')
      .insert({
        email: data.email,
        username: data.username,
        password_hash,
        full_name: data.full_name,
        role: data.role,
        skills: data.skills || [],
        expertise_level: data.expertise_level || 'beginner',
        timezone: data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        status: 'online',
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating user:', insertError);
      return {
        user: null,
        error: 'Failed to create account. Please try again.',
      };
    }

    // Store user in localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('vibe-coder-user', JSON.stringify(newUser));
      localStorage.setItem('vibe-coder-auth-token', newUser.id);
    }

    return {
      user: newUser as UserProfile,
    };
  } catch (error) {
    console.error('Signup error:', error);
    return {
      user: null,
      error: 'An unexpected error occurred',
    };
  }
}

/**
 * Log in an existing user
 */
export async function login(credentials: LoginCredentials): Promise<AuthResponse> {
  try {
    const { email, password } = credentials;

    if (!email || !password) {
      return {
        user: null,
        error: 'Email and password are required',
      };
    }

    // Find user by email
    const { data: users, error: fetchError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (fetchError) {
      console.error('Error fetching user:', fetchError);
      return {
        user: null,
        error: 'Login failed. Please try again.',
      };
    }

    if (!users || users.length === 0) {
      return {
        user: null,
        error: 'Invalid email or password',
      };
    }

    const user = users[0] as UserProfile;

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password_hash);

    if (!isValidPassword) {
      return {
        user: null,
        error: 'Invalid email or password',
      };
    }

    // Update user status to online
    const { data: updatedUser, error: updateError } = await supabase
      .from('user_profiles')
      .update({
        status: 'online',
        last_seen: new Date().toISOString(),
        last_active: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select()
      .single();

    if (updateError) {
      console.warn('Failed to update user status:', updateError);
    }

    const finalUser = updatedUser || user;

    // Store user in localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('vibe-coder-user', JSON.stringify(finalUser));
      localStorage.setItem('vibe-coder-auth-token', finalUser.id);

      if (credentials.remember_me) {
        localStorage.setItem('vibe-coder-remember', 'true');
      }
    }

    return {
      user: finalUser as UserProfile,
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      user: null,
      error: 'An unexpected error occurred',
    };
  }
}

/**
 * Log out the current user
 */
export async function logout(userId?: string): Promise<void> {
  try {
    if (userId) {
      // Update user status to offline
      await supabase
        .from('user_profiles')
        .update({
          status: 'offline',
          last_seen: new Date().toISOString(),
        })
        .eq('id', userId);
    }

    // Clear localStorage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('vibe-coder-user');
      localStorage.removeItem('vibe-coder-auth-token');
      localStorage.removeItem('vibe-coder-remember');
    }
  } catch (error) {
    console.error('Logout error:', error);
  }
}

/**
 * Reset password for a user
 */
export async function resetPassword(email: string, newPassword: string): Promise<AuthResponse> {
  try {
    // Validate input
    if (!email || !newPassword) {
      return {
        user: null,
        error: 'Email and new password are required',
      };
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return {
        user: null,
        error: 'Invalid email format',
      };
    }

    // Validate new password
    const passwordCheck = isValidPassword(newPassword);
    if (!passwordCheck.valid) {
      return {
        user: null,
        error: passwordCheck.errors[0],
      };
    }

    // Find user by email
    const { data: users, error: fetchError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim());

    if (fetchError) {
      console.error('Error finding user:', fetchError);
      return {
        user: null,
        error: 'Failed to find user. Please try again.',
      };
    }

    if (!users || users.length === 0) {
      return {
        user: null,
        error: 'No account found with this email address',
      };
    }

    const user = users[0] as UserProfile;

    // Hash the new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update password in database
    const { data: updatedUser, error: updateError } = await supabase
      .from('user_profiles')
      .update({
        password_hash: newPasswordHash,
      })
      .eq('id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating password:', updateError);
      console.error('Update error details:', JSON.stringify(updateError, null, 2));
      return {
        user: null,
        error: `Failed to reset password: ${updateError.message || 'Unknown error'}`,
      };
    }

    if (!updatedUser) {
      console.error('No user returned after update');
      return {
        user: null,
        error: 'Failed to reset password. No data returned.',
      };
    }

    return {
      user: updatedUser as UserProfile,
    };
  } catch (error) {
    console.error('Reset password error:', error);
    return {
      user: null,
      error: 'An unexpected error occurred',
    };
  }
}

/**
 * Get current authenticated user from localStorage
 */
export function getCurrentUser(): UserProfile | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const userJson = localStorage.getItem('vibe-coder-user');
    if (!userJson) {
      return null;
    }

    const user = JSON.parse(userJson) as UserProfile;
    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const token = localStorage.getItem('vibe-coder-auth-token');
  return !!token;
}

/**
 * Refresh user data from database
 */
export async function refreshUser(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error refreshing user:', error);
      return null;
    }

    if (data && typeof window !== 'undefined') {
      localStorage.setItem('vibe-coder-user', JSON.stringify(data));
    }

    return data as UserProfile;
  } catch (error) {
    console.error('Error refreshing user:', error);
    return null;
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 */
export function isValidPassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate username
 */
export function isValidUsername(username: string): {
  valid: boolean;
  error?: string;
} {
  if (username.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters' };
  }
  if (username.length > 20) {
    return { valid: false, error: 'Username must be at most 20 characters' };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
  }
  return { valid: true };
}

// ============================================
// SESSION MANAGEMENT
// ============================================

/**
 * Initialize user session on app load
 */
export async function initializeSession(): Promise<UserProfile | null> {
  const user = getCurrentUser();

  if (!user) {
    return null;
  }

  // Refresh user data from database
  const refreshedUser = await refreshUser(user.id);

  if (!refreshedUser) {
    // User no longer exists, clear session
    await logout();
    return null;
  }

  // Update status to online
  await supabase
    .from('user_profiles')
    .update({
      status: 'online',
      last_active: new Date().toISOString(),
    })
    .eq('id', refreshedUser.id);

  return refreshedUser;
}

/**
 * Set up automatic session cleanup on page unload
 */
export function setupSessionCleanup(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.addEventListener('beforeunload', async () => {
    const user = getCurrentUser();
    if (user) {
      await supabase
        .from('user_profiles')
        .update({
          status: 'offline',
          last_seen: new Date().toISOString(),
        })
        .eq('id', user.id);
    }
  });
}
