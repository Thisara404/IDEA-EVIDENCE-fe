'use client';

import {
  Archive,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { WorkspaceShowcase } from '../../components/landing/WorkspaceShowcase';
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

  const shelfRef = useRef<HTMLDivElement | null>(null);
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

  return (
    <div
      className={`mx-auto space-y-9 px-4 py-6 sm:px-6 sm:py-8 ${
        user ? 'max-w-5xl' : 'max-w-6xl'
      }`}
    >
      {/* Centered Lovable-Style Prompt Bar -> Launches Dedicated Full-Screen Chat */}
      <section className="animate-in mx-auto max-w-2xl text-center">
        <span className="pill-brand mb-3.5 inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold">
          100% Precision Startup Validation
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-pri sm:text-4xl">
          Score &amp; prove your startup idea.
        </h1>
        <p className="mt-2 text-xs text-sec sm:text-sm">
          Start a full-screen conversation about your idea, then move smoothly to
          your assessment and workspace.
        </p>

        <form
          onSubmit={handleSubmitPrompt}
          className="prism-card mt-6 rounded-3xl p-3.5 text-left"
        >
          <textarea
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
            placeholder="e.g. A WhatsApp voice-note assistant that turns job-site voice memos into client quotes for solo contractors..."
            className="w-full resize-none bg-transparent p-2 text-sm text-pri placeholder:text-mut focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-def pt-3">
            <span className="text-[11px] text-mut">
              Opens dedicated full-screen chat · 100% Free
            </span>
            <button
              type="submit"
              disabled={startingChat || !ideaInput.trim()}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <span>{startingChat ? 'Opening Chat...' : 'Start Chat'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          {[
            {
              label: 'Voice CRM for solo contractors',
              seed: 'Voice CRM for solo electricians who lose quotes on WhatsApp',
            },
            {
              label: 'Local cold-brew refills',
              seed: 'Weekly zero-waste cold brew bottle refill for apartment buildings',
            },
            {
              label: 'Dental clinic inventory tracker',
              seed: 'Automated inventory tracker for small dental clinics',
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => setIdeaInput(chip.seed)}
              className="btn-ghost rounded-full px-3.5 py-1.5 text-xs font-medium text-sec"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {user ? (
        <section className="space-y-3.5 pt-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-pri">
                Your Workspaces{' '}
                <span className="mono text-xs font-normal text-mut">
                  ({activeProjects.length})
                </span>
              </h2>
              <p className="text-xs text-mut">
                Scroll horizontally to jump back into any active project
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  shelfRef.current?.scrollBy({ left: -330, behavior: 'smooth' })
                }
                aria-label="Scroll left"
                className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  shelfRef.current?.scrollBy({ left: 330, behavior: 'smooth' })
                }
                aria-label="Scroll right"
                className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {activeProjects.length === 0 ? (
            <div className="prism-card rounded-3xl border-dashed p-10 text-center">
              <p className="text-sm font-semibold text-pri">
                No active workspaces yet
              </p>
              <p className="mt-1 text-xs text-sec">
                Describe your startup idea above or jump straight into the{' '}
                <Link
                  href="/assessment?new=1"
                  className="font-semibold underline"
                >
                  Idea Assessment
                </Link>{' '}
                to create your first validation workspace.
              </p>
            </div>
          ) : (
            <div
              ref={shelfRef}
              className="ws-scroll-shelf flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-3"
            >
              {activeProjects.map((p) => {
                const m = p.metrics || {};
                const scorePercent = m.scorePercent ?? 45;
                const verdict = getVerdict(scorePercent);
                return (
                  <div
                    key={p._id}
                    className="prism-card prism-card-interactive flex w-[276px] shrink-0 snap-start flex-col justify-between gap-4 rounded-3xl p-5 sm:w-[320px]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex items-center justify-center">
                            <ScoreRingSvg scorePercent={scorePercent} size={50} />
                            <span className="mono tabular-nums absolute text-[11px] font-bold text-pri">
                              {scorePercent}%
                            </span>
                          </div>
                          <div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${verdict.pill}`}
                            >
                              {verdict.label}
                            </span>
                            <div className="mt-1 text-[11px] text-mut">
                              Stage: {p.stage.replace(/_/g, ' ')}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleArchiveProject(p)}
                          className="rounded-lg p-1.5 text-mut transition hover:text-pri"
                          title="Archive workspace"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div>
                        <Link
                          href={`/projects/${p._id}`}
                          onClick={() => setActiveProjectId(p._id)}
                          className="block text-sm font-bold leading-snug text-pri hover:underline"
                        >
                          {p.title}
                        </Link>
                        <p className="mt-1.5 line-clamp-2 text-xs text-sec">
                          {p.shortSummary}
                        </p>
                      </div>
                    </div>

                    <div className="tabular-nums flex items-center justify-between border-t border-def pt-3.5 text-xs">
                      <span className="text-mut">
                        {m.totalHypotheses || 0} risks ·{' '}
                        {m.verifiedEvidence || 0} verified
                      </span>
                      <Link
                        href={`/projects/${p._id}`}
                        onClick={() => setActiveProjectId(p._id)}
                        className="inline-flex items-center gap-1 font-semibold hover:underline"
                        style={{ color: 'var(--brand-soft-fg)' }}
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
      ) : (
        <WorkspaceShowcase />
      )}
    </div>
  );
}
