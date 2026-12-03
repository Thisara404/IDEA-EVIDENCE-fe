'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, ExperienceMode } from '../lib/api';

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

interface AuthContextValue {
  user: AuthUser | null;
  profile: FounderProfileData | null;
  loading: boolean;
  loginWithToken: (token: string, user: AuthUser, profile: FounderProfileData) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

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
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      const res = await api.auth.me();
      setUser(res.user);
      setProfile(res.profile);
    } catch {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('idea_evidence_token');
      }
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const loginWithToken = (
    token: string,
    userData: AuthUser,
    profileData: FounderProfileData,
  ) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('idea_evidence_token', token);
    }
    setUser(userData);
    setProfile(profileData);
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('idea_evidence_token');
    }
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
