'use client';

import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Minimize2,
  Pin,
  PinOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getProjectShortName } from '../../lib/score-utils';
import { useConfirm } from '../ui/ConfirmModal';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { WorkspaceSkeleton } from '../ui/Skeleton';
import { useToast } from '../ui/ToastProvider';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatSidebarRail } from './ChatSidebarRail';
import { IdeaStoryProgress } from './IdeaStoryProgress';

type CoachMode = 'Challenge' | 'Script' | 'Synthesize';

export function FullChatView({ initialThreadId }: { initialThreadId?: string }) {
  const { user, loading: authLoading } = useAuth();
  const {
    activeProjects,
    activeProjectId,
    chatThreads,
    activeThreadId,
    setActiveThreadId,
    refreshThreads,
    openCoachDrawer,
  } = useAppShell();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const router = useRouter();

  const [sidebarPinned, setSidebarPinned] = useState(true);
  // On phones the pinned sidebar would cover the conversation, so start collapsed there.
  useEffect(() => {
    if (window.matchMedia('(max-width: 767px)').matches) setSidebarPinned(false);
  }, []);
  const [currentThread, setCurrentThread] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<CoachMode>('Challenge');
  const [mentionPickerOpen, setMentionPickerOpen] = useState(false);

  const streamRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    const init = async () => {
      setLoading(true);
      try {
        const targetId = initialThreadId || activeThreadId;
        if (targetId) {
          const t = await api.chat.getThread(targetId);
          setCurrentThread(t);
          setActiveThreadId(t._id);
          if (t.mode) setMode(t.mode);
        } else {
          const list = await refreshThreads();
          const preferred = list.find((t: any) => !t.isArchived) || list[0];
          if (preferred) {
            setCurrentThread(preferred);
            setActiveThreadId(preferred._id);
            if (preferred.mode) setMode(preferred.mode);
          } else {
            const created = await api.chat.createThread({
              mentionProjectId: activeProjectId || undefined,
            });
            await refreshThreads();
            setCurrentThread(created);
            setActiveThreadId(created._id);
          }
        }
      } catch {
        const list = await refreshThreads();
        if (list[0]) {
          setCurrentThread(list[0]);
          setActiveThreadId(list[0]._id);
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user, initialThreadId]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [currentThread?.messages?.length, sending]);

  // The coach only sees the workspace actually attached to this thread (no silent fallback).
  const mentionId: string | null = currentThread?.mentionProjectId || null;
  const mentionedProject = mentionId
    ? activeProjects.find((p) => p._id === mentionId)
    : undefined;
  const mentionLabel = mentionedProject
    ? `@${getProjectShortName(mentionedProject.title)}`
    : mentionId
      ? '@Archived workspace'
      : '@ No workspace';

  const handleNewChat = async () => {
    const created = await api.chat.createThread({
      mentionProjectId: activeProjectId || undefined,
      mode,
    });
    await refreshThreads();
    setCurrentThread(created);
    setActiveThreadId(created._id);
    router.push(`/chat/${created._id}`);
  };

  const handleSelectThread = async (threadId: string) => {
    setActiveThreadId(threadId);
    const t = await api.chat.getThread(threadId);
    setCurrentThread(t);
    router.push(`/chat/${threadId}`);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = inputText.trim();
    if (!clean || !currentThread || sending) return;

    setInputText('');
    setMentionPickerOpen(false);
    setSending(true);
    try {
      const updated = await api.chat.sendMessage(currentThread._id, {
        text: clean,
        mode,
      });
      setCurrentThread(updated);
      await refreshThreads();
    } catch (err: any) {
      showToast(err.message || 'Could not send message', 'risk');
    } finally {
      setSending(false);
    }
  };

  /** `null` detaches the workspace so the coach switches to new-idea discovery. */
  const handleSelectMention = async (projId: string | null) => {
    setMentionPickerOpen(false);
    if (!currentThread) return;
    try {
      const updated = await api.chat.updateThread(currentThread._id, {
        mentionProjectId: projId,
      });
      setCurrentThread(updated);
      await refreshThreads();
    } catch (err: any) {
      showToast(err.message || 'Could not change the attached workspace', 'risk');
    }
  };

  const handleMinimizeToCorner = () => {
    const targetWorkspace = activeProjectId || activeProjects[0]?._id;
    const tId = currentThread?._id;
    router.push(targetWorkspace ? `/projects/${targetWorkspace}` : '/dashboard');
    setTimeout(() => {
      openCoachDrawer(tId);
    }, 120);
  };

  const handleTogglePinThread = async (thread: any) => {
    if (!thread?._id) return;
    try {
      const nextPinned = !thread.isPinned;
      const updated = await api.chat.updateThread(thread._id, {
        isPinned: nextPinned,
      });
      await refreshThreads();
      if (currentThread?._id === thread._id) {
        setCurrentThread(updated);
      }
      showToast(nextPinned ? 'Chat pinned to top' : 'Chat unpinned', 'brand');
    } catch (err: any) {
      showToast(err.message || 'Could not update chat pin status', 'risk');
    }
  };

  const handleToggleArchiveThread = async (thread: any) => {
    if (!thread?._id) return;
    try {
      const nextArchived = !thread.isArchived;
      const updated = await api.chat.updateThread(thread._id, {
        isArchived: nextArchived,
      });
      const list = await refreshThreads();
      if (currentThread?._id === thread._id) {
        if (nextArchived) {
          const fallback = list.find(
            (item: any) => !item.isArchived && item._id !== thread._id,
          );
          if (fallback) {
            setCurrentThread(fallback);
            setActiveThreadId(fallback._id);
            router.push(`/chat/${fallback._id}`);
          } else {
            setCurrentThread(updated);
          }
        } else {
          setCurrentThread(updated);
        }
      }
      showToast(
        nextArchived ? 'Conversation archived' : 'Conversation restored',
        'brand',
      );
    } catch (err: any) {
      showToast(err.message || 'Could not update archive status', 'risk');
    }
  };

  const handleDeleteThread = async (thread: any) => {
    if (!thread?._id) return;
    const ok = await confirm({
      title: 'Delete Conversation?',
      message: `Permanently delete "${thread.title}" and all of its messages? This cannot be undone.`,
      confirmLabel: 'Delete Chat',
      tone: 'risk',
    });
    if (!ok) return;

    try {
      await api.chat.deleteThread(thread._id);
      const list = await refreshThreads();
      showToast('Conversation deleted', 'brand');

      if (currentThread?._id === thread._id) {
        const nextThread =
          list.find((item: any) => !item.isArchived) || list[0];
        if (nextThread) {
          setCurrentThread(nextThread);
          setActiveThreadId(nextThread._id);
          router.push(`/chat/${nextThread._id}`);
        } else {
          const created = await api.chat.createThread({
            mentionProjectId: activeProjectId || undefined,
            mode,
          });
          await refreshThreads();
          setCurrentThread(created);
          setActiveThreadId(created._id);
          router.push(`/chat/${created._id}`);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Could not delete conversation', 'risk');
    }
  };

  if (authLoading || loading) {
    return <WorkspaceSkeleton />;
  }

  return (
    <div className="w-full px-3 py-3 sm:px-5 lg:pr-6">
      {/* Floating Apple Glassmorphism Chat History Sidebar */}
      <ChatSidebarRail
        threads={chatThreads}
        currentThreadId={currentThread?._id}
        pinned={sidebarPinned}
        onTogglePinRail={() => setSidebarPinned((p) => !p)}
        onNewChat={handleNewChat}
        onSelectThread={handleSelectThread}
        onTogglePinThread={handleTogglePinThread}
        onToggleArchiveThread={handleToggleArchiveThread}
        onDeleteThread={handleDeleteThread}
        onMinimizeToCorner={handleMinimizeToCorner}
      />

      <div
        className={`flex h-[calc(100vh-88px)] min-h-[600px] w-full flex-col transition-all duration-200 ${
          sidebarPinned ? 'lg:pl-[268px]' : 'lg:pl-[86px]'
        }`}
      >
        {/* Full-Width Expanded Chat Stream */}
        <section className="prism-card animate-in flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-def px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="live-dot h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: 'var(--verified-solid)' }}
              />
              <h1 className="truncate text-sm font-semibold text-pri sm:text-base">
                {currentThread?.title || 'Validation Coach'}
              </h1>
              {currentThread?.isPinned && (
                <span className="pill-brand hidden rounded-full px-2 py-0.5 text-[12px] font-semibold sm:inline-flex">
                  Pinned
                </span>
              )}
              {currentThread?.isArchived && (
                <span className="pill-neutral hidden rounded-full px-2 py-0.5 text-[12px] font-semibold sm:inline-flex">
                  Archived
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 lg:hidden">
                <div className="w-36 sm:w-44">
                  <PrismSelect
                    value={currentThread?._id || ''}
                    onChange={handleSelectThread}
                    options={chatThreads.map((t) => ({
                      value: t._id,
                      label: `${t.isPinned ? '★ ' : ''}${t.title}`,
                    }))}
                    ariaLabel="Switch chat thread"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New chat"
                  className="btn-brand flex h-8 w-8 items-center justify-center rounded-xl"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {currentThread && (
                <div className="flex items-center gap-1">
                  {!currentThread.isArchived && (
                    <button
                      type="button"
                      onClick={() => handleTogglePinThread(currentThread)}
                      title={currentThread.isPinned ? 'Unpin chat' : 'Pin chat'}
                      aria-label={
                        currentThread.isPinned ? 'Unpin chat' : 'Pin chat'
                      }
                      className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
                    >
                      {currentThread.isPinned ? (
                        <PinOff className="h-3.5 w-3.5" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleArchiveThread(currentThread)}
                    title={
                      currentThread.isArchived
                        ? 'Restore from archive'
                        : 'Archive conversation'
                    }
                    aria-label={
                      currentThread.isArchived
                        ? 'Restore conversation'
                        : 'Archive conversation'
                    }
                    className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
                  >
                    {currentThread.isArchived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteThread(currentThread)}
                    title="Delete conversation"
                    aria-label="Delete conversation"
                    className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const seed = encodeURIComponent(
                    currentThread?.ideaSeed || currentThread?.title || '',
                  );
                  router.push(`/assessment?new=1${seed ? `&seed=${seed}` : ''}`);
                }}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <span className="hidden sm:inline">Continue to Assessment</span>
                <span className="sm:hidden">Assessment</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleMinimizeToCorner}
                title="Minimize to bottom-right drawer"
                className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={streamRef}
            className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10"
          >
            <div className="mx-auto max-w-3xl space-y-7">
            {!currentThread?.messages || currentThread.messages.length === 0 ? (
              <div className="space-y-4 py-20 text-center">
                <h2 className="font-display text-4xl font-medium text-pri">
                  What are we validating today?
                </h2>
                <p className="mx-auto max-w-lg text-[15px] leading-relaxed text-sec">
                  Tell me about your idea: the whole story or just a spark. I
                  will ask about what is missing, score it with CLARITY-X, and
                  set up your workspace. Or pick an existing workspace with{' '}
                  <strong>@</strong> to audit risks and draft outreach.
                </p>
              </div>
            ) : (
              currentThread.messages.map((m: any) => (
                <ChatMessageBubble
                  key={m.id}
                  message={m}
                  thread={currentThread}
                  onThreadUpdated={(upd) => setCurrentThread(upd)}
                />
              ))
            )}

            {sending && (
              <div className="animate-in space-y-2">
                <div
                  className="flex items-center gap-2 text-xs font-semibold"
                  style={{ color: 'var(--brand-soft-fg)' }}
                >
                  <span
                    className="live-dot h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--brand-solid)' }}
                  />
                  <span>
                    Thinking
                    {mentionedProject
                      ? ` with @${getProjectShortName(mentionedProject.title)} context...`
                      : '...'}
                  </span>
                </div>
                <div className="subtle-bg space-y-2 rounded-2xl border border-def p-4">
                  <div className="skeleton h-3 w-2/3 rounded" />
                  <div className="skeleton h-3 w-full rounded" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pinned Bottom Composer with @ Workspace Mention Picker */}
        <div
          className="shrink-0 border-t border-def px-4 py-4 sm:px-8 lg:px-10"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="relative mx-auto max-w-3xl space-y-2.5">
            {mentionPickerOpen && (
              <div className="prism-select-menu animate-in absolute bottom-full left-0 z-50 mb-2 w-72 space-y-1 rounded-2xl p-2">
                <div className="px-2.5 py-1 text-[12px] font-semibold uppercase tracking-wider text-mut">
                  Coach Context
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectMention(null)}
                  className={`prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs ${
                    !mentionId ? 'is-selected' : ''
                  }`}
                >
                  <span className="font-semibold">No workspace</span>
                  <span className="text-[12px] text-mut">new idea</span>
                </button>
                {activeProjects.length === 0 ? (
                  <div className="px-2.5 py-2 text-xs text-mut">
                    No active workspaces yet
                  </div>
                ) : (
                  activeProjects.map((p) => {
                    const score = p.metrics?.scorePercent ?? 45;
                    const isSel = p._id === mentionedProject?._id;
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => handleSelectMention(p._id)}
                        className={`prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs ${
                          isSel ? 'is-selected' : ''
                        }`}
                      >
                        <span className="font-semibold">
                          @{getProjectShortName(p.title)}
                        </span>
                        <span className="tabular-nums text-[12px] text-mut">
                          {score}%
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {!mentionId && <IdeaStoryProgress ideaDraft={currentThread?.ideaDraft} />}

            <form
              onSubmit={handleSend}
              className="input-field space-y-2 rounded-2xl p-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMentionPickerOpen((prev) => !prev)}
                    title="Choose which workspace the coach can read"
                    className={`${
                      mentionId ? 'pill-brand' : 'pill-neutral'
                    } inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold transition hover:opacity-90`}
                  >
                    <span>{mentionLabel}</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  <SegmentedControl
                    value={mode}
                    onChange={(val) => setMode(val as CoachMode)}
                    options={[
                      { value: 'Challenge', label: 'Challenge' },
                      { value: 'Script', label: 'Script' },
                      { value: 'Synthesize', label: 'Synthesize' },
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  rows={3}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={
                    mentionedProject
                      ? `Message your validation coach about @${getProjectShortName(mentionedProject.title)} or a new idea...`
                      : 'Message your validation coach...'
                  }
                  className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-pri placeholder:text-mut focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  aria-label="Send message"
                  className="btn-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
