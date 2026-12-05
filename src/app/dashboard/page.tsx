'use client';

import { Archive, ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { MarketingLanding } from '../../components/landing/MarketingLanding';
import { useConfirm } from '../../components/ui/ConfirmModal';
import { WorkspaceSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getVerdict, ScoreRingSvg } from '../../lib/score-utils';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const {
    activeProjects,
    setActiveProjectId,
    refreshProjects,
    refreshThreads,
    setActiveThreadId,
    openAuthModal,
  } = useAppShell();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const router = useRouter();

  const [ideaInput, setIdeaInput] = useState('');
  const [startingChat, setStartingChat] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        setLoading(false);
      } else {
        setLoading(true);
        Promise.all([refreshProjects(), refreshThreads()]).finally(() =>
          setLoading(false),
        );
      }
    }
  }, [authLoading, user, refreshProjects, refreshThreads]);

  // If user came from landing page with a pending prompt, launch full-screen chat right away
  useEffect(() => {
    if (loading || !user || typeof window === 'undefined') return;
    const pending = sessionStorage.getItem('pending_idea_prompt');
    if (pending) {
      sessionStorage.removeItem('pending_idea_prompt');
      launchChatFromPrompt(pending);
    }
  }, [loading, user]);

  const launchChatFromPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || startingChat) return;
    if (!user) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('pending_idea_prompt', clean);
      }
      openAuthModal(
        'signup',
        'Sign in or create a free account to launch your AI Discovery Chat.',
      );
      return;
    }
    setStartingChat(true);
    try {
      // A dashboard prompt is a new idea: start in discovery mode with no workspace attached.
      const thread = await api.chat.createThread({ initialPrompt: clean });
      await refreshThreads();
      setActiveThreadId(thread._id);
      router.push(`/chat/${thread._id}`);
    } catch (err: any) {
      showToast(err.message || 'Could not start chat', 'risk');
      setStartingChat(false);
    }
  };

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    launchChatFromPrompt(ideaInput);
  };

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

  if (authLoading || loading) {
    return <WorkspaceSkeleton />;
  }

  const examples = [
    {
      label: 'Voice CRM for solo contractors',
      seed: 'Voice CRM for solo electricians who lose quotes on WhatsApp',
    },
    {
      label: 'Cold-brew refills',
      seed: 'Weekly zero-waste cold brew bottle refill for apartment buildings',
    },
    {
      label: 'Dental clinic inventory',
      seed: 'Automated inventory tracker for small dental clinics',
    },
  ];

  const promptBox = (
    <div>
      <form
        onSubmit={handleSubmitPrompt}
        className="prism-card rounded-2xl p-2 transition focus-within:border-[var(--border-specular)] focus-within:shadow-[var(--card-hover-shadow)]"
      >
        <textarea
          id="idea-prompt"
          rows={3}
          required
          value={ideaInput}
          onChange={(e) => setIdeaInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && ideaInput.trim()) {
              e.preventDefault();
              launchChatFromPrompt(ideaInput);
            }
          }}
          placeholder="Describe your idea in a sentence or two: who it's for and what it does…"
          className="w-full resize-none bg-transparent px-3.5 pt-3 text-[15.5px] leading-relaxed text-pri placeholder:text-mut focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1">
          <span className="hidden text-[12.5px] text-mut sm:inline">
            Press Enter to start · Shift + Enter for a new line
          </span>
          <button
            type="submit"
            disabled={startingChat || !ideaInput.trim()}
            className="btn-brand ml-auto inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[14px]"
          >
            <span>
              {startingChat ? 'Opening…' : user ? 'Start new idea' : 'Score my idea'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-mut">Try an example:</span>
        {examples.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => setIdeaInput(chip.seed)}
            className="btn-ghost rounded-full px-3 py-1 text-[13px] text-sec"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!user) {
    return (
      <MarketingLanding
        promptBox={promptBox}
        onGetStarted={() => openAuthModal('signup')}
      />
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = (user.name || '').trim().split(/\s+/)[0];

  return (
    <div className="animate-in mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl font-medium text-pri sm:text-[44px] sm:leading-[1.1]">
          {greeting}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="mt-3 text-base text-sec">
          Pick up where you left off, or tell the coach about a new idea. It will ask a few
          questions, score it, and set up a workspace for you.
        </p>
      </header>

      <section className="mt-8 max-w-3xl">{promptBox}</section>

      <section className="mt-14">
        <div className="flex items-baseline justify-between gap-3 border-b border-def pb-3">
          <h2 className="text-lg font-semibold text-pri">
            Your workspaces{' '}
            <span className="tabular-nums font-normal text-mut">{activeProjects.length}</span>
          </h2>
          <Link
            href="/settings?section=archived"
            className="text-[13.5px] font-medium text-sec transition hover:text-pri"
          >
            Archived
          </Link>
        </div>

        {activeProjects.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-def px-6 py-14 text-center">
            <span className="subtle-bg mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-def">
              <Plus className="h-5 w-5 text-sec" />
            </span>
            <p className="mt-4 text-[15px] font-semibold text-pri">No workspaces yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-[14px] text-sec">
              Describe your idea above and the coach will build your first workspace. Prefer a
              form? Use the{' '}
              <Link href="/assessment?new=1" className="font-semibold text-pri underline">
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
                      className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-subtle)] hover:text-pri"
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
                      className="inline-flex items-center gap-1 font-semibold text-pri hover:underline"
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
