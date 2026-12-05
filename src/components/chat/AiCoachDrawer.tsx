'use client';

import { ArrowUp, ChevronDown, Maximize2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api } from '../../lib/api';
import { getProjectShortName } from '../../lib/score-utils';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';
import { ChatMessageBubble } from './ChatMessageBubble';
import { IdeaStoryProgress } from './IdeaStoryProgress';

type CoachMode = 'Challenge' | 'Script' | 'Synthesize';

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
  const [sending, setSending] = useState(false);
  const [mentionPickerOpen, setMentionPickerOpen] = useState(false);
  // Workspace choice for a thread that does not exist yet (undefined = use the active workspace).
  const [draftMentionId, setDraftMentionId] = useState<string | null | undefined>(undefined);
  const streamRef = useRef<HTMLDivElement | null>(null);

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

  // The coach only sees the workspace attached to the thread (no silent fallback).
  const mentionId: string | null = currentThread
    ? currentThread.mentionProjectId || null
    : draftMentionId !== undefined
      ? draftMentionId
      : activeProjectId || null;
  const mentionedProject = mentionId
    ? activeProjects.find((p) => p._id === mentionId)
    : undefined;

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
    if (!clean || sending) return;

    if (!textOverride) setInputText('');
    setMentionPickerOpen(false);
    setSending(true);
    try {
      let threadId = currentThread?._id;
      if (!threadId) {
        const created = await api.chat.createThread({
          mentionProjectId: mentionId || undefined,
          mode,
        });
        threadId = created._id;
      }
      const updated = await api.chat.sendMessage(threadId, {
        text: clean,
        mode,
      });
      setCurrentThread(updated);
      setActiveThreadId(updated._id);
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

  const threadOptions = [
    ...chatThreads.map((t) => ({
      value: t._id,
      label: t.title,
      meta: `${t.messages?.length || 0}`,
    })),
    { value: '__new_thread__', label: '+ Start New Chat', meta: 'New' },
  ];

  const mentionedShort = mentionedProject
    ? getProjectShortName(mentionedProject.title)
    : null;
  const mentionLabel = mentionedShort
    ? `@${mentionedShort}`
    : mentionId
      ? '@Archived workspace'
      : '@ No workspace';

  return (
    <SlideOverDrawer
      open={coachDrawerOpen}
      onClose={closeCoachDrawer}
      title="AI Validation Coach"
      subtitle="Synced with your full-screen chats · Switch thread or expand anytime"
    >
      <div className="flex h-full flex-col gap-3.5">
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
            className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            title="Open in Full Screen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Full Screen</span>
          </button>
        </div>

        {/* Mode Bar */}
        <SegmentedControl
          value={mode}
          onChange={(val) => setMode(val as CoachMode)}
          className="grid w-full shrink-0 grid-cols-3"
          options={[
            { value: 'Challenge', label: 'Challenge' },
            { value: 'Script', label: 'Script' },
            { value: 'Synthesize', label: 'Synthesize' },
          ]}
        />

        {/* Message Stream */}
        <div
          ref={streamRef}
          className="flex-1 space-y-4 overflow-y-auto pr-1"
        >
          {(currentThread?.messages || []).length === 0 ? (
            <div className="subtle-bg rounded-2xl border border-def p-5 text-center text-xs text-sec">
              {mentionId
                ? 'Ask your validation coach to challenge assumptions, write non-leading outreach scripts, or design your next test.'
                : 'Tell me about your new idea. I will ask about what is missing, score it with CLARITY-X, and set up your workspace.'}
            </div>
          ) : (
            currentThread.messages.map((m: any) => (
              <ChatMessageBubble
                key={m.id}
                message={m}
                thread={currentThread}
                onThreadUpdated={(upd) => setCurrentThread(upd)}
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
                  {mentionedShort ? `Reading @${mentionedShort} context...` : 'Thinking...'}
                </span>
              </div>
              <div className="subtle-bg space-y-2 rounded-2xl border border-def p-4">
                <div className="skeleton h-3 w-2/3 rounded" />
                <div className="skeleton h-3 w-full rounded" />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Composer with @ Mention Workspace Popover */}
        <div className="relative shrink-0 space-y-2.5 border-t border-def pt-3">
          {mentionPickerOpen && (
            <div className="prism-select-menu animate-in absolute bottom-full left-0 right-0 z-50 mb-2 space-y-1 rounded-2xl p-2">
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
              {activeProjects.map((p) => {
                const s = p.metrics?.scorePercent ?? 45;
                const isSel = p._id === mentionId;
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
                      {s}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!mentionId && <IdeaStoryProgress ideaDraft={currentThread?.ideaDraft} compact />}

          {mentionedShort && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                handleSend(`Audit @${mentionedShort} validation score`)
              }
              className="btn-ghost rounded-full px-2.5 py-1 text-[12.5px] font-medium"
            >
              Audit @{mentionedShort}
            </button>
            <button
              type="button"
              onClick={() =>
                handleSend(`Write outreach DM for @${mentionedShort}`)
              }
              className="btn-ghost rounded-full px-2.5 py-1 text-[12.5px] font-medium"
            >
              Outreach DM
            </button>
          </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="input-field space-y-2 rounded-2xl p-2"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => setMentionPickerOpen((prev) => !prev)}
                title="Choose which workspace the coach can read"
                className={`${
                  mentionId ? 'pill-brand' : 'pill-neutral'
                } inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-semibold transition hover:opacity-90`}
              >
                <span>{mentionLabel}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              <span className="text-[12px] text-mut">Tag any workspace</span>
            </div>

            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  mentionedShort
                    ? `Ask about @${mentionedShort}...`
                    : 'Describe a new idea or ask anything...'
                }
                className="flex-1 resize-none bg-transparent px-2 py-1.5 text-xs text-pri placeholder:text-mut focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                aria-label="Send message"
                className="btn-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </SlideOverDrawer>
  );
}
