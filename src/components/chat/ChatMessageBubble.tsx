'use client';

import { ArrowRight, Check, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';

interface ChatMessageBubbleProps {
  message: any;
  thread: any;
  onThreadUpdated: (updatedThread: any) => void;
  onBeforeNavigate?: () => void;
}

export function ChatMessageBubble({
  message,
  thread,
  onThreadUpdated,
  onBeforeNavigate,
}: ChatMessageBubbleProps) {
  const { activeProjectId, refreshProjects, refreshThreads } = useAppShell();
  const { showToast } = useToast();
  const router = useRouter();
  const [applying, setApplying] = useState(false);
  const [deletingMsg, setDeletingMsg] = useState(false);

  const handleDeleteMessage = async () => {
    if (!thread?._id || !message?.id || deletingMsg) return;
    setDeletingMsg(true);
    try {
      const updated = await api.chat.deleteMessage(thread._id, message.id);
      onThreadUpdated(updated);
      void refreshThreads();
      showToast('Message deleted', 'brand');
    } catch (err: any) {
      showToast(err.message || 'Could not delete message', 'risk');
    } finally {
      setDeletingMsg(false);
    }
  };

  if (message.role === 'user') {
    return (
      <div className="group animate-in flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDeleteMessage}
          disabled={deletingMsg}
          title="Delete message"
          aria-label="Delete message"
          className="rounded-lg p-1.5 text-mut opacity-0 transition hover:bg-rose-500/10 hover:text-rose-400 focus:opacity-100 group-hover:opacity-100 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
        <div className="btn-brand max-w-[82%] rounded-2xl rounded-br-sm px-4 py-2.5 text-[13.5px] leading-relaxed">
          {message.text}
        </div>
      </div>
    );
  }

  const card = message.card;
  const targetProjId = thread?.mentionProjectId || activeProjectId;

  const handleCardAction = async () => {
    if (!card || applying) return;

    if (card.type === 'survey') {
      if (onBeforeNavigate) onBeforeNavigate();
      const seed = encodeURIComponent(thread?.ideaSeed || thread?.title || '');
      router.push(`/assessment?new=1${seed ? `&seed=${seed}` : ''}`);
      return;
    }

    if (card.type === 'script') {
      try {
        await navigator.clipboard.writeText(card.body || '');
        showToast('Outreach script copied to clipboard', 'verified');
      } catch {
        showToast('Ready to copy outreach script', 'brand');
      }
      return;
    }

    if (!targetProjId) {
      showToast('Create or open a workspace first', 'unverified');
      return;
    }

    setApplying(true);
    try {
      if (card.type === 'risk') {
        await api.hypotheses.create(targetProjId, {
          statement: card.body,
          dimension: card.payload?.dimension || 'desirability',
          impact: card.payload?.impact || 'high',
          uncertainty: card.payload?.uncertainty || 'high',
          origin: 'ai_suggested',
        });
        showToast('Added assumption to Risk Board', 'verified');
      } else if (card.type === 'experiment') {
        let hypId = card.payload?.hypothesisId;
        if (!hypId) {
          const hyps = await api.hypotheses.list(targetProjId);
          hypId = hyps?.[0]?._id;
        }
        if (!hypId) {
          showToast('Add a hypothesis in your workspace first', 'unverified');
          setApplying(false);
          return;
        }
        await api.experiments.create(targetProjId, {
          hypothesisIds: [hypId],
          templateSlug: card.payload?.templateSlug || 'customer_interview',
          title: card.payload?.title || card.title,
          objective: card.body,
        });
        showToast('Experiment added to Workspace', 'verified');
      }

      const updated = await api.chat.markCardApplied(thread._id, message.id);
      onThreadUpdated(updated);
      await refreshProjects();
    } catch (err: any) {
      showToast(err.message || 'Could not apply action', 'risk');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="group animate-in space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill-brand rounded-md px-2 py-0.5 font-bold">
            {message.mode || 'Coach'}
          </span>
          {message.contextUsed && (
            <span className="text-mut">Using {message.contextUsed}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleDeleteMessage}
          disabled={deletingMsg}
          title="Delete message"
          aria-label="Delete message"
          className="rounded-lg p-1.5 text-mut opacity-0 transition hover:bg-rose-500/10 hover:text-rose-400 focus:opacity-100 group-hover:opacity-100 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="subtle-bg rounded-2xl rounded-tl-sm border border-def p-4 text-[13.5px] leading-relaxed text-pri sm:p-5 sm:text-sm">
        {message.text}
      </div>

      {card && (
        <div
          className={`rounded-2xl p-4 transition ${
            card.applied ? 'pill-verified' : 'prism-card'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-pri">{card.title}</span>
            {card.meta && (
              <span className="mono text-[10px] text-mut">{card.meta}</span>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-sec">{card.body}</p>
          <div className="mt-3">
            {card.type === 'survey' ? (
              <button
                type="button"
                onClick={handleCardAction}
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <span>Continue to Assessment Page</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : card.type === 'script' ? (
              <button
                type="button"
                onClick={handleCardAction}
                className="btn-brand rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Copy Outreach Script
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(card.applied) || applying}
                onClick={handleCardAction}
                className={`${
                  card.applied
                    ? 'pill-verified cursor-default'
                    : 'btn-brand'
                } inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold`}
              >
                {card.applied && <Check className="h-3.5 w-3.5" />}
                <span>
                  {card.applied
                    ? 'Applied'
                    : applying
                      ? 'Applying...'
                      : card.type === 'risk'
                        ? 'Add to Risk Board'
                        : 'Create Experiment'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
