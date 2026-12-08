'use client';

import { MessageSquare } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useRef } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

const AiCoachDrawer = dynamic(
  () => import('../chat/AiCoachDrawer').then((m) => m.AiCoachDrawer),
  { ssr: false },
);
const QuickEvidenceModal = dynamic(
  () => import('../evidence/QuickEvidenceModal').then((m) => m.QuickEvidenceModal),
  { ssr: false },
);
const CommandPalette = dynamic(
  () => import('./CommandPalette').then((m) => m.CommandPalette),
  { ssr: false },
);
const ProfileCompletionModal = dynamic(
  () =>
    import('../profile/ProfileCompletionModal').then(
      (m) => m.ProfileCompletionModal,
    ),
  { ssr: false },
);

export function BottomRightFloatingStack() {
  const { user, profile } = useAuth();
  const {
    surveyState,
    setSurveyState,
    openCoachDrawer,
    coachDrawerOpen,
    quickLogOpen,
    cmdKOpen,
    profileCompletionOpen,
    openProfileCompletion,
  } = useAppShell();
  const pathname = usePathname();
  const router = useRouter();
  const autoShownForUserRef = useRef<string>('');

  // Auto-open profile completion once per login if incomplete and not skipped
  useEffect(() => {
    if (!user || !profile) return;
    if (
      pathname === '/' ||
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/assessment'
    ) {
      return;
    }
    const key = `${user.id}:${profile.profileCompleted}:${profile.profilePromptDismissed}`;
    if (autoShownForUserRef.current === key) return;
    autoShownForUserRef.current = key;

    const pct = profile.profileCompletionPercent ?? 0;
    if (!profile.profileCompleted && !profile.profilePromptDismissed && pct < 60) {
      openProfileCompletion();
    }
  }, [user, profile, pathname, openProfileCompletion]);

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
    pathname !== '/assessment' &&
    !pathname?.startsWith('/chat') &&
    !coachDrawerOpen;

  const hideCoachFab =
    pathname?.startsWith('/chat') || pathname === '/assessment';
  const bottomOffsetClass = pathname?.startsWith('/projects/')
    ? 'bottom-[76px] lg:bottom-5'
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
                  background: 'var(--brand-solid)',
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
                <p className="mt-0.5 truncate text-[12.5px] text-mut">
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
            className="btn-brand pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-2 text-xs shadow-lg sm:px-4 sm:py-2.5 sm:text-[13.5px]"
          >
            <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>AI Coach</span>
            <span className="hidden rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] font-semibold md:inline md:text-[12px]">
              @
            </span>
          </button>
        )}
      </div>

      {coachDrawerOpen && <AiCoachDrawer />}
      {quickLogOpen && <QuickEvidenceModal />}
      {cmdKOpen && <CommandPalette />}
      {profileCompletionOpen && <ProfileCompletionModal />}
    </>
  );
}
