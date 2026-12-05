'use client';

import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowUp,
  AtSign,
  ChevronDown,
  MessageSquare,
  Minimize2,
  PanelLeft,
  Pin,
  PinOff,
  Plus,
  Quote,
  SquarePen,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getProjectShortName } from '../../lib/score-utils';
import { SegmentedControl } from '../ui/SegmentedControl';
import { WorkspaceSkeleton } from '../ui/Skeleton';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';
import { ChatMessageBubble, QuotedChatRef } from './ChatMessageBubble';
import { ChatSidebarRail } from './ChatSidebarRail';
import {
  autoResizeTextarea,
  CHAT_QUICK_COMMANDS,
  ChatQuickCommand,
  COACH_MODE_OPTIONS,
  CoachMode,
  ComposerTriggerState,
  detectComposerTrigger,
  getChatValidationError,
  isSendableMessage,
} from './chatCommands';
import { IdeaStoryProgress } from './IdeaStoryProgress';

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
  const router = useRouter();

  const [sidebarPinned, setSidebarPinned] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [mobileFilter, setMobileFilter] = useState<'active' | 'archived'>('active');
  const [currentThread, setCurrentThread] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [quotedItem, setQuotedItem] = useState<QuotedChatRef | null>(null);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<CoachMode>('Challenge');
  const [activeMenu, setActiveMenu] = useState<null | '@' | '/'>(null);
  const [inlineTrigger, setInlineTrigger] = useState<ComposerTriggerState>({
    type: null,
    query: '',
    start: 0,
    end: 0,
  });
  const [menuHighlight, setMenuHighlight] = useState(0);

  const streamRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    autoResizeTextarea(textareaRef.current, 44, 200);
  }, [inputText, quotedItem, loading]);

  useEffect(() => {
    if (!activeMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (
        composerBoxRef.current &&
        !composerBoxRef.current.contains(e.target as Node)
      ) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [activeMenu]);

  // The coach only sees the workspace actually attached to this thread (no silent fallback).
  const mentionId: string | null = currentThread?.mentionProjectId || null;
  const mentionedProject = mentionId
    ? activeProjects.find((p) => p._id === mentionId)
    : undefined;
  const mentionedShort = mentionedProject
    ? getProjectShortName(mentionedProject.title)
    : null;
  const workspaceLabel = mentionedShort
    ? `/ ${mentionedShort}`
    : mentionId
      ? '/ Archived workspace'
      : '/ No workspace';

  const commandFilter =
    activeMenu === '@' && inlineTrigger.type === '@'
      ? inlineTrigger.query.toLowerCase()
      : '';
  const workspaceFilter =
    activeMenu === '/' && inlineTrigger.type === '/'
      ? inlineTrigger.query.toLowerCase()
      : '';

  const filteredCommands = useMemo(
    () =>
      CHAT_QUICK_COMMANDS.filter(
        (cmd) =>
          !commandFilter ||
          cmd.command.includes(commandFilter) ||
          cmd.label.toLowerCase().includes(commandFilter) ||
          cmd.description.toLowerCase().includes(commandFilter),
      ),
    [commandFilter],
  );

  const workspaceMenuOptions = useMemo(() => {
    const items: Array<{ id: string | null; label: string; meta: string }> = [
      { id: null, label: 'No workspace', meta: 'new idea' },
      ...activeProjects.map((p) => ({
        id: p._id as string,
        label: getProjectShortName(p.title),
        meta: `${p.metrics?.scorePercent ?? 45}%`,
      })),
    ];
    return items.filter(
      (item) =>
        !workspaceFilter ||
        item.label.toLowerCase().includes(workspaceFilter) ||
        item.meta.toLowerCase().includes(workspaceFilter),
    );
  }, [activeProjects, workspaceFilter]);

  const handleNewChat = async () => {
    setMobileHistoryOpen(false);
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
    setMobileHistoryOpen(false);
    setActiveThreadId(threadId);
    const t = await api.chat.getThread(threadId);
    setCurrentThread(t);
    router.push(`/chat/${threadId}`);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = inputText.trim();
    const err = getChatValidationError(clean);
    if (err) {
      showToast(err, 'risk');
      return;
    }
    if (!currentThread || sending) return;

    const payloadText = quotedItem
      ? `> ${quotedItem.text.replace(/\s+/g, ' ').slice(0, 260)}\n\n${clean}`
      : clean;

    setInputText('');
    setQuotedItem(null);
    setActiveMenu(null);
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    setSending(true);
    try {
      const updated = await api.chat.sendMessage(currentThread._id, {
        text: payloadText,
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
  const handleSelectWorkspace = async (projId: string | null) => {
    setActiveMenu(null);
    if (inlineTrigger.type === '/') {
      const cleaned = (
        inputText.slice(0, inlineTrigger.start) + inputText.slice(inlineTrigger.end)
      )
        .replace(/\s{2,}/g, ' ')
        .trimStart();
      setInputText(cleaned);
    }
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    textareaRef.current?.focus();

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

  const handleSelectQuickCommand = (cmd: ChatQuickCommand) => {
    const prompt = cmd.buildPrompt(mentionedShort);
    let nextText = prompt;
    if (inlineTrigger.type === '@') {
      nextText = (
        inputText.slice(0, inlineTrigger.start) +
        prompt +
        inputText.slice(inlineTrigger.end)
      ).trimStart();
    } else if (inputText.trim()) {
      nextText = `${inputText.trim()}\n${prompt}`;
    }

    setMode(cmd.mode);
    setInputText(nextText);
    setActiveMenu(null);
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextText.length, nextText.length);
      }
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const caret = e.target.selectionStart ?? val.length;
    setInputText(val);
    const trig = detectComposerTrigger(val, caret);
    setInlineTrigger(trig);
    if (trig.type) {
      setActiveMenu(trig.type);
      setMenuHighlight(0);
    } else if (inlineTrigger.type) {
      setActiveMenu(null);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (activeMenu) {
      const count =
        activeMenu === '@' ? filteredCommands.length : workspaceMenuOptions.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (count > 0) setMenuHighlight((i) => (i + 1) % count);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (count > 0) setMenuHighlight((i) => (i - 1 + count) % count);
        return;
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && count > 0) {
        e.preventDefault();
        const idx = Math.min(menuHighlight, count - 1);
        if (activeMenu === '@') {
          handleSelectQuickCommand(filteredCommands[idx]);
        } else {
          handleSelectWorkspace(workspaceMenuOptions[idx].id);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveMenu(null);
        return;
      }
    }

    if (e.key === 'Enter') {
      // Shift+Enter inserts newline natively and expands; Ctrl/Cmd (+Shift)+Enter inserts newline manually like Gemini.
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart ?? inputText.length;
        const end = el.selectionEnd ?? inputText.length;
        const nextVal = `${inputText.slice(0, start)}\n${inputText.slice(end)}`;
        setInputText(nextVal);
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(start + 1, start + 1);
        });
        return;
      }
      if (!e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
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

  if (authLoading || loading) {
    return <WorkspaceSkeleton />;
  }

  const activeThreadList = chatThreads.filter((t) => !t.isArchived);
  const archivedThreadList = chatThreads.filter((t) => Boolean(t.isArchived));
  const displayedMobileThreads =
    mobileFilter === 'active' ? activeThreadList : archivedThreadList;

  return (
    <div className="w-full px-0 pt-0 lg:px-4 lg:pt-3 lg:pb-4">
      {/* Floating Apple Glassmorphism Chat History Sidebar (Desktop) */}
      <ChatSidebarRail
        threads={chatThreads}
        currentThreadId={currentThread?._id}
        pinned={sidebarPinned}
        onTogglePinRail={() => setSidebarPinned((p) => !p)}
        onNewChat={handleNewChat}
        onSelectThread={handleSelectThread}
        onTogglePinThread={handleTogglePinThread}
        onToggleArchiveThread={handleToggleArchiveThread}
        onMinimizeToCorner={handleMinimizeToCorner}
      />

      <div
        className={`flex h-[calc(100dvh-64px)] w-full flex-col transition-all duration-200 lg:h-[calc(100vh-92px)] ${
          sidebarPinned ? 'lg:pl-[248px]' : 'lg:pl-[70px]'
        }`}
      >
        {/* Full-Width Expanded Chat Stream */}
        <section className="prism-card animate-in flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-x-0 border-b-0 lg:rounded-3xl lg:border">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-def px-3 py-3 sm:px-5 lg:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                aria-label="Open conversations"
                className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-lg lg:hidden"
              >
                <PanelLeft className="h-4 w-4" />
              </button>

              <h1 className="truncate text-sm font-semibold text-pri sm:text-base">
                {currentThread?.title || 'Validation Coach'}
              </h1>
              {currentThread?.isPinned && (
                <span className="pill-brand hidden rounded-full px-2 py-0.5 text-[11.5px] font-semibold sm:inline-flex">
                  Pinned
                </span>
              )}
              {currentThread?.isArchived && (
                <span className="pill-neutral hidden rounded-full px-2 py-0.5 text-[11.5px] font-semibold sm:inline-flex">
                  Archived
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                title="New chat"
                aria-label="New chat"
                className="btn-ghost flex h-8 w-8 items-center justify-center rounded-full lg:hidden"
              >
                <SquarePen className="h-3.5 w-3.5" />
              </button>

              {currentThread && (
                <div className="hidden items-center gap-1 sm:flex">
                  {!currentThread.isArchived && (
                    <button
                      type="button"
                      onClick={() => handleTogglePinThread(currentThread)}
                      title={currentThread.isPinned ? 'Unpin chat' : 'Pin chat'}
                      aria-label={
                        currentThread.isPinned ? 'Unpin chat' : 'Pin chat'
                      }
                      className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg"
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
                    className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg"
                  >
                    {currentThread.isArchived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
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
                className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold sm:px-3"
              >
                <span className="hidden sm:inline">Continue to Assessment</span>
                <span className="sm:hidden">Assess</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleMinimizeToCorner}
                title="Minimize to bottom-right drawer"
                className="btn-ghost hidden h-8 w-8 items-center justify-center rounded-lg lg:flex"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Message Stream + Floating Blurred Composer */}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              ref={streamRef}
              className="h-full overflow-y-auto px-3 pt-5 pb-48 sm:px-6 lg:px-10"
            >
              <div className="mx-auto max-w-4xl space-y-7">
              {!currentThread?.messages || currentThread.messages.length === 0 ? (
                <div className="space-y-4 py-16 text-center sm:py-20">
                  <h2 className="font-display text-3xl font-medium text-pri sm:text-4xl">
                    What are we validating today?
                  </h2>
                  <p className="mx-auto max-w-lg text-[15px] leading-relaxed text-sec">
                    Tell me about your idea: the whole story or just a spark. Type{' '}
                    <strong>/</strong> to attach an existing workspace, or{' '}
                    <strong>@</strong> for quick validation commands like score audits
                    and outreach scripts.
                  </p>
                </div>
              ) : (
                currentThread.messages.map((m: any) => (
                  <ChatMessageBubble
                    key={m.id}
                    message={m}
                    thread={currentThread}
                    onThreadUpdated={(upd) => setCurrentThread(upd)}
                    onQuote={(q) => {
                      setQuotedItem(q);
                      textareaRef.current?.focus();
                    }}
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
                      {mentionedShort
                        ? ` with ${mentionedShort} context...`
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

            {/* Seamless Translucent Blurred Floating Composer */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-3 pt-12 sm:px-6 lg:px-10 lg:pb-4"
              style={{
                background:
                  'linear-gradient(to top, var(--chat-fade-solid) 62%, transparent 100%)',
              }}
            >
              <div
                ref={composerBoxRef}
                className="pointer-events-auto relative mx-auto max-w-4xl space-y-2"
              >
                {activeMenu === '/' && (
                  <div className="prism-select-menu animate-in absolute bottom-full left-0 z-50 mb-2 w-72 max-w-[calc(100vw-2rem)] space-y-1 rounded-2xl p-2">
                    <div className="px-2.5 py-1 text-[12px] font-semibold uppercase tracking-wider text-mut">
                      Attach Workspace (/)
                    </div>
                    {workspaceMenuOptions.length === 0 ? (
                      <div className="px-2.5 py-2 text-xs text-mut">
                        No matching workspaces
                      </div>
                    ) : (
                      workspaceMenuOptions.map((item, idx) => {
                        const isSel = item.id === mentionId;
                        const isActiveRow = idx === menuHighlight;
                        return (
                          <button
                            key={item.id ?? '__none__'}
                            type="button"
                            onMouseEnter={() => setMenuHighlight(idx)}
                            onClick={() => handleSelectWorkspace(item.id)}
                            className={`prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs ${
                              isSel ? 'is-selected' : ''
                            } ${isActiveRow ? 'is-active' : ''}`}
                          >
                            <span className="truncate font-semibold">
                              {item.id ? `/ ${item.label}` : item.label}
                            </span>
                            <span className="tabular-nums text-[12px] text-mut">
                              {item.meta}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}

                {activeMenu === '@' && (
                  <div className="prism-select-menu animate-in absolute bottom-full left-0 z-50 mb-2 w-80 max-w-[calc(100vw-2rem)] space-y-1 rounded-2xl p-2">
                    <div className="px-2.5 py-1 text-[12px] font-semibold uppercase tracking-wider text-mut">
                      Quick Commands (@)
                    </div>
                    {filteredCommands.length === 0 ? (
                      <div className="px-2.5 py-2 text-xs text-mut">
                        No matching commands
                      </div>
                    ) : (
                      filteredCommands.map((cmd, idx) => {
                        const isActiveRow = idx === menuHighlight;
                        return (
                          <button
                            key={cmd.id}
                            type="button"
                            onMouseEnter={() => setMenuHighlight(idx)}
                            onClick={() => handleSelectQuickCommand(cmd)}
                            className={`prism-select-option flex w-full flex-col items-start gap-0.5 rounded-xl px-2.5 py-2 text-left text-xs ${
                              isActiveRow ? 'is-active' : ''
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="font-semibold text-pri">
                                @{cmd.command} · {cmd.label}
                              </span>
                              <span className="pill-neutral rounded px-1.5 py-0.5 text-[10.5px]">
                                {cmd.mode}
                              </span>
                            </div>
                            <span className="text-[11.5px] text-mut">
                              {cmd.description}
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
                  className="chat-composer-glass space-y-2 rounded-2xl p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
                          setMenuHighlight(0);
                          setActiveMenu((prev) => (prev === '/' ? null : '/'));
                        }}
                        title="Type / or click to attach a workspace"
                        className={`${
                          mentionId ? 'pill-brand' : 'pill-neutral'
                        } inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold transition hover:opacity-90`}
                      >
                        <span className="max-w-[140px] truncate">{workspaceLabel}</span>
                        <ChevronDown className="h-3 w-3 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
                          setMenuHighlight(0);
                          setActiveMenu((prev) => (prev === '@' ? null : '@'));
                        }}
                        title="Type @ or click for quick validation commands"
                        className={`pill-neutral inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold transition hover:opacity-90 ${
                          activeMenu === '@' ? 'ring-1 ring-[var(--brand-solid)]' : ''
                        }`}
                      >
                        <AtSign className="h-3.5 w-3.5 shrink-0" />
                        <span>Commands</span>
                      </button>

                      <SegmentedControl
                        value={mode}
                        onChange={(val) => setMode(val as CoachMode)}
                        options={COACH_MODE_OPTIONS}
                      />
                    </div>

                    <span className="hidden text-[11.5px] text-mut md:inline">
                      / workspace · @ commands · Shift+Enter new line
                    </span>
                  </div>

                  {quotedItem && (
                    <div className="subtle-bg flex items-start justify-between gap-2 rounded-xl border-l-2 border-[var(--brand-solid)] px-3 py-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 font-semibold text-pri">
                          <Quote className="h-3 w-3 shrink-0" />
                          <span>
                            {quotedItem.role === 'ai' ? 'Quoting Coach' : 'Quoting your message'}
                          </span>
                        </span>
                        <p className="mt-0.5 line-clamp-2 text-sec">
                          {quotedItem.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuotedItem(null)}
                        aria-label="Clear quote"
                        className="rounded p-1 text-mut hover:text-pri"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {inputText.trim().length >= 3 &&
                    !/^[@/]/.test(inputText.trim()) &&
                    getChatValidationError(inputText) && (
                      <p
                        role="alert"
                        className="px-2 text-xs font-medium"
                        style={{ color: 'var(--risk-fg)' }}
                      >
                        {getChatValidationError(inputText)}
                      </p>
                    )}

                  <div className="flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={inputText}
                      onChange={handleInputChange}
                      onKeyDown={handleInputKeyDown}
                      placeholder={
                        mentionedShort
                          ? `Ask about ${mentionedShort}... (type @ for commands, / to switch workspace)`
                          : 'Message your validation coach... (type @ for commands, / to attach workspace)'
                      }
                      className="min-h-[44px] max-h-[200px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-pri placeholder:text-mut focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending || !isSendableMessage(inputText)}
                      aria-label="Send message"
                      className="btn-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
      </section>
      </div>

      {/* Mobile Chat History Slide-Over Drawer */}
      <SlideOverDrawer
        open={mobileHistoryOpen}
        onClose={() => setMobileHistoryOpen(false)}
        title="Conversations"
        subtitle="Switch thread, pin favorites, or archive completed chats"
      >
        <div className="flex h-full flex-col gap-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="btn-brand flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>New chat</span>
          </button>

          <SegmentedControl
            value={mobileFilter}
            onChange={(v) => setMobileFilter(v as 'active' | 'archived')}
            className="grid w-full grid-cols-2"
            options={[
              { value: 'active', label: `Active (${activeThreadList.length})` },
              { value: 'archived', label: `Archived (${archivedThreadList.length})` },
            ]}
          />

          <div className="flex-1 space-y-1.5 overflow-y-auto">
            {displayedMobileThreads.length === 0 ? (
              <p className="py-8 text-center text-xs text-mut">
                No {mobileFilter} conversations.
              </p>
            ) : (
              displayedMobileThreads.map((t) => {
                const isActive = t._id === currentThread?._id;
                return (
                  <div
                    key={t._id}
                    className={`flex items-center justify-between gap-2 rounded-xl border border-def p-2.5 ${
                      isActive ? 'nav-active-pill' : 'subtle-bg'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectThread(t._id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 text-mut" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-pri">
                          {t.isPinned ? '★ ' : ''}
                          {t.title}
                        </p>
                        <p className="text-[11px] text-mut">
                          {t.messages?.length || 0} msgs
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {!t.isArchived && (
                        <button
                          type="button"
                          onClick={() => handleTogglePinThread(t)}
                          title={t.isPinned ? 'Unpin' : 'Pin'}
                          className="rounded-lg p-1.5 text-mut hover:bg-[var(--bg-hover)] hover:text-pri"
                        >
                          {t.isPinned ? (
                            <PinOff className="h-3.5 w-3.5" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleArchiveThread(t)}
                        title={t.isArchived ? 'Restore' : 'Archive'}
                        className="rounded-lg p-1.5 text-mut hover:bg-[var(--bg-hover)] hover:text-pri"
                      >
                        {t.isArchived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </SlideOverDrawer>
    </div>
  );
}
