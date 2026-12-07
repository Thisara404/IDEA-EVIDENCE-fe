'use client';

import { ArrowUp, Maximize2, Plus, Quote, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api } from '../../lib/api';
import { getProjectShortName } from '../../lib/score-utils';
import { PrismSelect } from '../ui/PrismSelect';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';
import { ChatMessageBubble, QuotedChatRef } from './ChatMessageBubble';
import {
  autoResizeTextarea,
  CHAT_QUICK_COMMANDS,
  ChatQuickCommand,
  CoachMode,
  ComposerTriggerState,
  detectComposerTrigger,
  getChatValidationError,
  isSendableMessage,
} from './chatCommands';
import { CoachModeDropdown, ComposerFeaturesMenu } from './ComposerMenus';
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
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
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
    autoResizeTextarea(textareaRef.current, 48, 150);
  }, [inputText, quotedItem, coachDrawerOpen]);

  useEffect(() => {
    if (!activeMenu && !toolsMenuOpen && !modeMenuOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (
        composerBoxRef.current &&
        !composerBoxRef.current.contains(e.target as Node)
      ) {
        setActiveMenu(null);
        setToolsMenuOpen(false);
        setModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [activeMenu, toolsMenuOpen, modeMenuOpen]);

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

  const allWorkspaceOptions = useMemo(
    () => [
      { id: null as string | null, label: 'No workspace', meta: 'new idea' },
      ...activeProjects.map((p) => ({
        id: p._id as string,
        label: getProjectShortName(p.title),
        meta: `${p.metrics?.scorePercent ?? 45}%`,
      })),
    ],
    [activeProjects],
  );

  const workspaceMenuOptions = useMemo(() => {
    return allWorkspaceOptions.filter(
      (item) =>
        !workspaceFilter ||
        item.label.toLowerCase().includes(workspaceFilter) ||
        item.meta.toLowerCase().includes(workspaceFilter),
    );
  }, [allWorkspaceOptions, workspaceFilter]);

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

        {/* Message Stream + Docked Composer */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            ref={streamRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain pb-4 pr-1"
          >
            {(currentThread?.messages || []).length === 0 ? (
              <div className="subtle-bg rounded-2xl border border-def p-5 text-center text-xs text-sec">
                Tell me about your idea, or click <strong>+</strong> below to attach
                a workspace or pick a quick prompt.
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

          {/* Docked Composer */}
          <div className="shrink-0 pt-2">
            <div ref={composerBoxRef} className="relative space-y-2">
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
                className="chat-composer-glass rounded-2xl p-2.5"
              >
                {quotedItem && (
                  <div className="subtle-bg mb-2 flex items-start justify-between gap-2 rounded-xl border-l-2 border-[var(--brand-solid)] px-2.5 py-1.5 text-[11.5px]">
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

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleInputKeyDown}
                  placeholder={
                    mentionedShort
                      ? `Ask about ${mentionedShort}...`
                      : 'Describe your idea...'
                  }
                  className="min-h-[48px] max-h-[150px] w-full resize-none bg-transparent px-2 pb-1 pt-1.5 text-sm leading-snug text-pri placeholder:text-mut focus:outline-none"
                />

                {inputText.trim().length >= 3 &&
                  !/^[@/]/.test(inputText.trim()) &&
                  getChatValidationError(inputText) && (
                    <p
                      role="alert"
                      className="px-2 pb-1 text-[11.5px] font-medium"
                      style={{ color: 'var(--risk-fg)' }}
                    >
                      {getChatValidationError(inputText)}
                    </p>
                  )}

                <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setModeMenuOpen(false);
                        setActiveMenu(null);
                        setToolsMenuOpen((prev) => !prev);
                      }}
                      title="Workspaces, prompts & tools"
                      aria-label="Open coach tools"
                      aria-expanded={toolsMenuOpen}
                      className={`btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        toolsMenuOpen ? 'ring-1 ring-[var(--brand-solid)]' : ''
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    <CoachModeDropdown
                      value={mode}
                      onChange={(val) => setMode(val)}
                      open={modeMenuOpen}
                      onToggle={() => {
                        setToolsMenuOpen(false);
                        setActiveMenu(null);
                        setModeMenuOpen((prev) => !prev);
                      }}
                      onClose={() => setModeMenuOpen(false)}
                      direction="up"
                    />

                    {mentionId && (
                      <div className="pill-brand inline-flex h-9 max-w-[140px] items-center gap-1 rounded-full pl-3 pr-1.5 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => {
                            setModeMenuOpen(false);
                            setActiveMenu(null);
                            setToolsMenuOpen(true);
                          }}
                          className="truncate hover:underline"
                          title="Switch workspace"
                        >
                          {mentionedShort || 'Archived'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void handleSelectWorkspace(null);
                          }}
                          aria-label="Detach workspace"
                          title="Detach workspace"
                          className="rounded-full p-0.5 opacity-75 transition hover:bg-black/10 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={sending || !isSendableMessage(inputText)}
                    aria-label="Send message"
                    className="btn-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                </div>
              </form>

              <ComposerFeaturesMenu
                open={toolsMenuOpen}
                onClose={() => setToolsMenuOpen(false)}
                direction="up"
                workspaces={allWorkspaceOptions}
                selectedWorkspaceId={mentionId}
                onSelectWorkspace={(id) => {
                  void handleSelectWorkspace(id);
                }}
                commands={CHAT_QUICK_COMMANDS}
                onSelectCommand={handleSelectQuickCommand}
              />
            </div>
          </div>
        </div>
      </div>
    </SlideOverDrawer>
  );
}
