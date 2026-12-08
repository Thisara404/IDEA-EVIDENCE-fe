'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { CoachMode } from '../components/chat/chatCommands';
import { HomeCoachComposer } from '../components/chat/HomeCoachComposer';
import { MarketingLanding } from '../components/landing/MarketingLanding';
import { useAppShell } from '../context/AppShellContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user, loading: authLoading } = useAuth();
  const { activeProjects, openAuthModal } = useAppShell();
  const router = useRouter();
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/dashboard');
    }
  }, [authLoading, user, router]);

  const handleStartChat = ({
    text,
    mode = 'Challenge',
    mentionProjectId = null,
  }: {
    text: string;
    mode?: CoachMode;
    mentionProjectId?: string | null;
  }) => {
    const clean = text.trim();
    if (!clean || startingChat) return;

    if (!user) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          'pending_idea_prompt',
          JSON.stringify({ text: clean, mode, mentionProjectId }),
        );
      }
      openAuthModal(
        'signup',
        'Sign in or create a free account to launch your AI Discovery Chat.',
      );
      return;
    }

    setStartingChat(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(
        'instant_chat_send',
        JSON.stringify({ text: clean, mode, mentionProjectId }),
      );
    }
    router.push('/chat');
  };

  return (
    <MarketingLanding
      promptBox={
        <HomeCoachComposer
          isAuthenticated={Boolean(user)}
          activeProjects={activeProjects}
          starting={startingChat}
          onStartChat={handleStartChat}
          onRequestAuth={(reason) => openAuthModal('login', reason)}
        />
      }
      onGetStarted={() => openAuthModal('signup')}
    />
  );
}
