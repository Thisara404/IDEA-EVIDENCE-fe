'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { api, ExperienceMode } from '../lib/api';

const SESSION_CACHE_KEY = 'idea_evidence_session_cache';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'founder' | 'admin';
  authProvider?: 'google' | 'local';
  avatarUrl?: string;
}

export interface FounderProfileData {
  experienceMode: ExperienceMode;
  founderGoals: string[];
  industryBackground: string;
  careerRole?: string;
  company?: string;
  phoneNumber?: string;
  address?: string;
  domain?: string;
  educationBackground?: string;
  pastProjects?: string;
  yearsExperience?: string;
  linkedinOrWebsite?: string;
  profileCompleted?: boolean;
  profilePromptDismissed?: boolean;
  profileCompletionPercent?: number;
  onboardingCompleted: boolean;
}

export interface AuthEventHint {
  action: 'login' | 'sign_up';
  method: 'google' | 'email';
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: FounderProfileData | null;
  loading: boolean;
  loginWithToken: (
    token: string,
    user: AuthUser,
    profile: FounderProfileData,
    authEvent?: AuthEventHint,
  ) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function writeSessionCache(userData: AuthUser, profileData: FounderProfileData) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({ user: userData, profile: profileData }),
    );
  } catch {
    // ignore storage quota errors
  }
}

function clearSessionCache() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_CACHE_KEY);
    localStorage.removeItem('idea_evidence_projects_cache');
    localStorage.removeItem('idea_evidence_threads_cache');
    sessionStorage.removeItem(SESSION_CACHE_KEY);
    sessionStorage.removeItem('idea_evidence_projects_cache');
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<FounderProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    try {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('idea_evidence_token')
          : null;
      if (!token) {
        clearSessionCache();
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      const res = await api.auth.me();
      setUser(res.user);
      setProfile(res.profile);
      writeSessionCache(res.user, res.profile);
    } catch {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('idea_evidence_token');
      }
      clearSessionCache();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('idea_evidence_token');
      if (!token) {
        clearSessionCache();
        setLoading(false);
        return;
      }
      try {
        const raw =
          localStorage.getItem(SESSION_CACHE_KEY) ||
          sessionStorage.getItem(SESSION_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.user?.id && parsed?.profile) {
            setUser(parsed.user);
            setProfile(parsed.profile);
            setLoading(false);
          }
        }
      } catch {
        // ignore corrupted cache
      }
    }
    refreshProfile();
  }, []);

  const loginWithToken = (
    token: string,
    userData: AuthUser,
    profileData: FounderProfileData,
    authEvent?: AuthEventHint,
  ) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('idea_evidence_token', token);
    }
    writeSessionCache(userData, profileData);
    setUser(userData);
    setProfile(profileData);
    setLoading(false);

    const action = authEvent?.action || 'login';
    const method =
      authEvent?.method ||
      (userData.authProvider === 'google' ? 'google' : 'email');
    trackEvent(action, { method });
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('idea_evidence_token');
    }
    clearSessionCache();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        loginWithToken,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
