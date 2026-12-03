'use client';

import { MessageSquare } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import React from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { AiCoachDrawer } from '../chat/AiCoachDrawer';
import { QuickEvidenceModal } from '../evidence/QuickEvidenceModal';
import { ProfileCompletionModal } from '../profile/ProfileCompletionModal';
import { CommandPalette } from './CommandPalette';

export function BottomRightFloatingStack() {
  const { user } = useAuth();
  const { surveyState, setSurveyState, openCoachDrawer } = useAppShell();
  const pathname = usePathname();
  const router = useRouter();

  if (!user) return null;
  if (
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return null;
  }

  const showCornerDock =
    surveyState?.status === 'in_progress' &&
    Boolean(surveyState?.isMinimizedToCorner) &&
    pathname !== '/assessment';

  const hideCoachFab =
    pathname?.startsWith('/chat') || pathname === '/assessment';
  const bottomOffsetClass = pathname?.startsWith('/projects/')
    ? 'bottom-20 lg:bottom-5'
    : 'bottom-5';

  const handleResumeAssessment = async () => {
    try {
      const updated = await api.onboarding.toggleMinimize(false);
      setSurveyState(updated);
    } catch {
      // still navigate
    }
    router.push('/assessment');
  };

  return (
    <>
      <div
        className={`pointer-events-none fixed right-4 z-40 flex flex-col items-end gap-2.5 sm:right-5 ${bottomOffsetClass}`}
      >
        {showCornerDock && (
          <div className="prism-card animate-in pointer-events-auto w-72 overflow-hidden rounded-2xl sm:w-80">
            <div className="subtle-bg h-1 w-full">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${surveyState.completionPercentage || 10}%`,
                  background:
                    'linear-gradient(90deg, var(--brand-start), var(--verified-solid))',
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="live-dot h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--verified-solid)' }}
                  />
                  <p className="tabular-nums text-xs font-semibold text-pri">
                    Assessment {surveyState.completionPercentage || 10}%
                  </p>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-mut">
                  Next:{' '}
                  {surveyState.currentNode?.prompt || 'Continue idea setup'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResumeAssessment}
                className="btn-brand shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Resume
              </button>
            </div>
          </div>
        )}

        {!hideCoachFab && (
          <button
            type="button"
            onClick={() => openCoachDrawer()}
            className="btn-brand pointer-events-auto flex items-center gap-2 rounded-full px-4 py-3 text-xs font-bold shadow-2xl"
          >
            <MessageSquare className="h-4 w-4" />
            <span>AI Coach</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold">
              @
            </span>
          </button>
        )}
      </div>

      <AiCoachDrawer />
      <QuickEvidenceModal />
      <CommandPalette />
      <ProfileCompletionModal />
    </>
  );
}
