'use client';

import { ArrowUp, AtSign, ChevronDown, Maximize2, Quote, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api } from '../../lib/api';
import { getProjectShortName } from '../../lib/score-utils';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';
import { ChatMessageBubble, QuotedChatRef } from './ChatMessageBubble';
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

export function AiCoachDrawer() {
  const {
    activeProjects,
    activeProjectId,
    chatThreads,
    activeThreadId,
    setActiveThreadId,
    refreshThreads,
    coachDrawerOpen,
    closeCoachDrawer,
  } = useAppShell();
  const { showToast } = useToast();
  const router = useRouter();

  const [currentThread, setCurrentThread] = useState<any | null>(null);
  const [mode, setMode] = useState<CoachMode>('Challenge');
  const [inputText, setInputText] = useState('');
  const [quotedItem, setQuotedItem] = useState<QuotedChatRef | null>(null);
  const [sending, setSending] = useState(false);
  const [activeMenu, setActiveMenu] = useState<null | '@' | '/'>(null);
  const [inlineTrigger, setInlineTrigger] = useState<ComposerTriggerState>({
    type: null,
    query: '',
    start: 0,
    end: 0,
  });
  const [menuHighlight, setMenuHighlight] = useState(0);
  // Workspace choice for a thread that does not exist yet (undefined = use the active workspace).
  const [draftMentionId, setDraftMentionId] = useState<string | null | undefined>(undefined);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!coachDrawerOpen) return;
    const found =
      chatThreads.find((t) => t._id === activeThreadId) || chatThreads[0];
    if (found) {
      setCurrentThread(found);
      if (found.mode) setMode(found.mode);
    }
  }, [coachDrawerOpen, activeThreadId, chatThreads]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [currentThread?.messages?.length, sending]);

  useEffect(() => {
    autoResizeTextarea(textareaRef.current, 38, 150);
  }, [inputText, quotedItem, coachDrawerOpen]);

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

  // The coach only sees the workspace attached to the thread (no silent fallback).
  const mentionId: string | null = currentThread
    ? currentThread.mentionProjectId || null
    : draftMentionId !== undefined
      ? draftMentionId
      : activeProjectId || null;
  const mentionedProject = mentionId
    ? activeProjects.find((p) => p._id === mentionId)
    : undefined;
  const mentionedShort = mentionedProject
    ? getProjectShortName(mentionedProject.title)
    : null;
  const workspaceLabel = mentionedShort
    ? `/ ${mentionedShort}`
    : mentionId
      ? '/ Archived'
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

  const handleThreadSelect = async (val: string) => {
    if (val === '__new_thread__') {
      const created = await api.chat.createThread({
        mentionProjectId: activeProjectId || undefined,
      });
      await refreshThreads();
      setActiveThreadId(created._id);
      closeCoachDrawer();
      router.push(`/chat/${created._id}`);
      return;
    }
    setActiveThreadId(val);
    const t = await api.chat.getThread(val);
    setCurrentThread(t);
  };

  const handleSend = async (textOverride?: string) => {
    const clean = (textOverride ?? inputText).trim();
    const err = getChatValidationError(clean);
    if (err) {
      showToast(err, 'risk');
      return;
    }
    if (sending) return;

    const payloadText =
      !textOverride && quotedItem
        ? `> ${quotedItem.text.replace(/\s+/g, ' ').slice(0, 260)}\n\n${clean}`
        : clean;

    const prevThread = currentThread;
    const optimisticMsg = {
      id: `opt-${Date.now()}`,
      role: 'user',
      text: payloadText,
    };

    if (!textOverride) {
      setInputText('');
      setQuotedItem(null);
    }
    setActiveMenu(null);
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    setSending(true);
    setCurrentThread((prev: any) =>
      prev
        ? { ...prev, messages: [...(prev.messages || []), optimisticMsg] }
        : {
            _id: 'optimistic-drawer',
            title: clean.slice(0, 48),
            mode,
            mentionProjectId: mentionId || null,
            messages: [optimisticMsg],
          },
    );

    try {
      let updated: any;
      if (
        !prevThread?._id ||
        String(prevThread._id).startsWith('optimistic-')
      ) {
        updated = await api.chat.createThread({
          initialPrompt: payloadText,
          mentionProjectId: mentionId || undefined,
          mode,
        });
      } else {
        updated = await api.chat.sendMessage(prevThread._id, {
          text: payloadText,
          mode,
        });
      }
      setCurrentThread(updated);
      setActiveThreadId(updated._id);
      void refreshThreads();
    } catch (err: any) {
      setCurrentThread(prevThread);
      if (!textOverride) setInputText(clean);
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

    if (!currentThread) {
      setDraftMentionId(projId);
      return;
    }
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

  const threadOptions = [
    ...chatThreads.map((t) => ({
      value: t._id,
      label: t.title,
      meta: `${t.messages?.length || 0}`,
    })),
    { value: '__new_thread__', label: '+ Start New Chat', meta: 'New' },
  ];

  return (
    <SlideOverDrawer
      open={coachDrawerOpen}
      onClose={closeCoachDrawer}
      title="AI Validation Coach"
      subtitle="Synced with your full-screen chats · Switch thread or expand anytime"
    >
      <div className="flex h-full min-h-0 flex-col gap-3">
        {/* Thread Switcher + Expand Full Screen */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <PrismSelect
              value={currentThread?._id || ''}
              onChange={handleThreadSelect}
              placeholder="Select conversation"
              options={threadOptions}
              ariaLabel="Switch chat thread"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              closeCoachDrawer();
              router.push(
                currentThread?._id ? `/chat/${currentThread._id}` : '/chat',
              );
            }}
            className="btn-ghost hidden shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold lg:inline-flex"
            title="Open in Full Screen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Full Screen</span>
          </button>
        </div>

        {/* Message Stream + Seamless Blurred Bottom Composer */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div
            ref={streamRef}
            className="h-full space-y-4 overflow-y-auto pr-1 pb-44"
          >
            {(currentThread?.messages || []).length === 0 ? (
              <div className="subtle-bg rounded-2xl border border-def p-5 text-center text-xs text-sec">
                {mentionId
                  ? 'Type @ for quick validation commands (score audit, outreach DM, experiment) or / to switch workspace.'
                  : 'Tell me about your new idea. Type / to attach a workspace or @ for quick validation commands.'}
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
                  onBeforeNavigate={closeCoachDrawer}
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
                    {mentionedShort
                      ? `Reading ${mentionedShort} context...`
                      : 'Thinking...'}
                  </span>
                </div>
                <div className="subtle-bg space-y-2 rounded-2xl border border-def p-4">
                  <div className="skeleton h-3 w-2/3 rounded" />
                  <div className="skeleton h-3 w-full rounded" />
                </div>
              </div>
            )}
          </div>

          {/* Seamless Floating Frosted Composer */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pt-10"
            style={{
              background:
                'linear-gradient(to top, var(--chat-fade-solid) 64%, transparent 100%)',
            }}
          >
            <div ref={composerBoxRef} className="pointer-events-auto relative space-y-2">
              {activeMenu === '/' && (
                <div className="prism-select-menu animate-in absolute bottom-full left-0 right-0 z-50 mb-2 space-y-1 rounded-2xl p-2">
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
                <div className="prism-select-menu animate-in absolute bottom-full left-0 right-0 z-50 mb-2 space-y-1 rounded-2xl p-2">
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

              {!mentionId && (
                <IdeaStoryProgress ideaDraft={currentThread?.ideaDraft} compact />
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="chat-composer-glass space-y-2 rounded-2xl p-2"
              >
                {/* Bottom Toolbar: / Workspace + @ Commands + Mode Bar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 px-1">
                  <div className="flex min-w-0 items-center gap-1.5">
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
                      } inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[12px] font-semibold transition hover:opacity-90`}
                    >
                      <span className="max-w-[115px] truncate">{workspaceLabel}</span>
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
                      className={`pill-neutral inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[12px] font-semibold transition hover:opacity-90 ${
                        activeMenu === '@' ? 'ring-1 ring-[var(--brand-solid)]' : ''
                      }`}
                    >
                      <AtSign className="h-3 w-3 shrink-0" />
                      <span>Commands</span>
                    </button>
                  </div>

                  <SegmentedControl
                    value={mode}
                    onChange={(val) => setMode(val as CoachMode)}
                    className="grid w-full grid-cols-3"
                    options={COACH_MODE_OPTIONS}
                  />
                </div>

                {quotedItem && (
                  <div className="subtle-bg flex items-start justify-between gap-2 rounded-xl border-l-2 border-[var(--brand-solid)] px-2.5 py-1.5 text-[11.5px]">
                    <div className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 font-semibold text-pri">
                        <Quote className="h-3 w-3 shrink-0" />
                        <span>
                          {quotedItem.role === 'ai' ? 'Quoting Coach' : 'Quoting you'}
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
                      className="rounded p-0.5 text-mut hover:text-pri"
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
                      className="px-2 text-[11.5px] font-medium"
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
                        ? `Ask about ${mentionedShort}... (@ commands, / workspace)`
                        : 'Describe an idea... (@ commands, / workspace)'
                    }
                    className="min-h-[38px] max-h-[150px] flex-1 resize-none bg-transparent px-2 py-1.5 text-xs text-pri placeholder:text-mut focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !isSendableMessage(inputText)}
                    aria-label="Send message"
                    className="btn-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </SlideOverDrawer>
  );
}
