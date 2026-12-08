'use client';

import { Archive, ArrowRight, Plus } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { CoachMode } from '../../components/chat/chatCommands';
import { HomeCoachComposer } from '../../components/chat/HomeCoachComposer';
import { useConfirm } from '../../components/ui/ConfirmModal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getVerdict, ScoreRingSvg } from '../../lib/score-utils';

const MarketingLanding = dynamic(
  () =>
    import('../../components/landing/MarketingLanding').then(
      (m) => m.MarketingLanding,
    ),
);

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const {
    activeProjects,
    setActiveProjectId,
    projectsLoaded,
    refreshProjects,
    openAuthModal,
  } = useAppShell();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const router = useRouter();

  const [startingChat, setStartingChat] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const launchChatFromPrompt = ({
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

  // If user came from landing page with a pending prompt, launch chat right away
  useEffect(() => {
    if (authLoading || !user || typeof window === 'undefined') return;
    const rawPending = sessionStorage.getItem('pending_idea_prompt');
    if (rawPending) {
      sessionStorage.removeItem('pending_idea_prompt');
      try {
        const parsed = JSON.parse(rawPending);
        if (parsed && typeof parsed.text === 'string') {
          launchChatFromPrompt({
            text: parsed.text,
            mode: parsed.mode || 'Challenge',
            mentionProjectId: parsed.mentionProjectId || null,
          });
          return;
        }
      } catch {
        // backward compatible raw text prompt
      }
      launchChatFromPrompt({
        text: rawPending,
        mode: 'Challenge',
        mentionProjectId: null,
      });
    }
  }, [authLoading, user]);

  const handleArchiveProject = async (project: any) => {
    if (!user) {
      openAuthModal('login', 'Sign in to manage or archive workspaces.');
      return;
    }
    const ok = await confirm({
      title: 'Archive this workspace?',
      message: `Archive "${project.title}"? You can view and restore it anytime under Settings → Archived Workspaces.`,
      confirmLabel: 'Archive',
      tone: 'risk',
    });
    if (!ok) return;

    await api.projects.update(project._id, { status: 'archived' });
    await refreshProjects();
    showToast(`Archived "${project.title}"`, 'unverified');
  };

  const promptBox = (
    <HomeCoachComposer
      isAuthenticated={Boolean(user)}
      activeProjects={activeProjects}
      starting={startingChat}
      onStartChat={launchChatFromPrompt}
      onRequestAuth={(reason) => openAuthModal('login', reason)}
    />
  );

  if (!authLoading && !user) {
    return (
      <MarketingLanding
        promptBox={promptBox}
        onGetStarted={() => openAuthModal('signup')}
      />
    );
  }

  let eyebrowText = 'Founder Home';
  if (mounted && user) {
    const hour = new Date().getHours();
    const greeting =
      hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const firstName = (user.name || '').trim().split(/\s+/)[0];
    eyebrowText = `${greeting}${firstName ? `, ${firstName}` : ''}`;
  }

  const showWorkspaceSkeletons =
    (authLoading || !projectsLoaded) && activeProjects.length === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-8 sm:pt-12 md:pb-20">
      <header className="max-w-2xl">
        <p className="h-5 truncate text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
          {eyebrowText}
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium leading-[1.12] text-pri sm:text-[42px]">
          What idea are we validating today?
        </h1>
        <p className="mt-3 text-base text-sec">
          Pick up where you left off, or tell the coach about a new idea. It will ask a few
          questions, score it, and set up a workspace for you.
        </p>
      </header>

      <section className="mt-7 max-w-3xl">{promptBox}</section>

      <section className="mt-12 min-h-[224px] sm:mt-14">
        <div className="flex items-baseline justify-between gap-3 border-b border-def pb-3">
          <h2 className="text-lg font-semibold text-pri">
            Your workspaces{' '}
            <span className="tabular-nums font-normal text-mut">
              {activeProjects.length}
            </span>
          </h2>
          <div className="flex items-center gap-3">
            <Link
              href="/assessment?new=1"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold text-pri transition hover:bg-[var(--bg-subtle)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </Link>
            <Link
              href="/settings?section=archived"
              className="text-[13.5px] font-medium text-sec transition hover:text-pri"
            >
              Archived
            </Link>
          </div>
        </div>

        {showWorkspaceSkeletons ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="skeleton h-[212px] rounded-2xl border border-def"
              />
            ))}
          </div>
        ) : activeProjects.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-def px-6 py-14 text-center">
            <Link
              href="/assessment?new=1"
              aria-label="Create new workspace"
              title="Create new workspace"
              className="subtle-bg mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-def text-sec transition hover:border-[var(--brand-solid)] hover:bg-[var(--brand-soft-bg)] hover:text-pri"
            >
              <Plus className="h-5 w-5" />
            </Link>
            <p className="mt-4 text-[15px] font-semibold text-pri">No workspaces yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-[14px] text-sec">
              Describe your idea above and the coach will build your first workspace. Prefer a
              form? Use the{' '}
              <Link
                href="/assessment?new=1"
                className="font-semibold text-pri underline"
              >
                step-by-step assessment
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeProjects.map((p) => {
              const m = p.metrics || {};
              const scorePercent = m.scorePercent ?? 45;
              const verdict = getVerdict(scorePercent);
              return (
                <div
                  key={p._id}
                  className="prism-card prism-card-interactive flex flex-col rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="relative flex items-center justify-center">
                        <ScoreRingSvg scorePercent={scorePercent} size={52} />
                        <span className="tabular-nums absolute text-[13px] font-semibold text-pri">
                          {scorePercent}%
                        </span>
                      </div>
                      <div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${verdict.pill}`}
                        >
                          {verdict.label}
                        </span>
                        <div className="mt-1.5 text-[13px] capitalize text-mut">
                          {p.stage.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleArchiveProject(p)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-mut transition hover:bg-[var(--bg-subtle)] hover:text-pri"
                      title="Archive workspace"
                      aria-label={`Archive ${p.title}`}
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-5 flex-1">
                    <Link
                      href={`/projects/${p._id}`}
                      onClick={() => setActiveProjectId(p._id)}
                      className="block text-[16px] font-semibold leading-snug text-pri hover:underline"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-sec">
                      {p.shortSummary}
                    </p>
                  </div>

                  <div className="tabular-nums mt-5 flex items-center justify-between border-t border-def pt-4 text-[13px]">
                    <span className="text-mut">
                      {m.totalHypotheses || 0} risks · {m.verifiedEvidence || 0} verified
                    </span>
                    <Link
                      href={`/projects/${p._id}`}
                      onClick={() => setActiveProjectId(p._id)}
                      aria-label={`Open ${p.title}`}
                      className="inline-flex items-center gap-1 py-1 font-semibold text-pri hover:underline"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
