'use client';

import { ArrowRight, Check, CloudOff, Copy, Quote, Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';

export interface QuotedChatRef {
  role: 'user' | 'ai';
  text: string;
}

interface ChatMessageBubbleProps {
  message: any;
  thread: any;
  onThreadUpdated: (updatedThread: any) => void;
  onQuote?: (quote: QuotedChatRef) => void;
  onBeforeNavigate?: () => void;
}

/** Card types the backend executes on approval (POST .../cards/:cardId/apply). */
const APPLY_LABELS: Record<string, { idle: string; done: string; toast: string }> = {
  risk: { idle: 'Add to Risk Board', done: 'Added to Risk Board', toast: 'Assumption added to Risk Board' },
  experiment: { idle: 'Create Experiment', done: 'Experiment created', toast: 'Experiment added to workspace' },
  brief: { idle: 'Update Brief', done: 'Brief updated', toast: 'Idea brief updated' },
  evidence: { idle: 'Log Evidence', done: 'Evidence logged', toast: 'Evidence logged to the vault' },
  workspace: { idle: 'Create Workspace', done: 'Workspace created', toast: 'Workspace created' },
};

const TOOL_LABELS: Record<string, string> = {
  list_workspaces: 'Listed workspaces',
  get_workspace_overview: 'Read workspace',
  list_hypotheses: 'Read risk board',
  list_experiments: 'Read experiments',
  list_evidence: 'Read evidence vault',
  get_scorecard: 'Read scorecard',
  evaluate_hypothesis: 'Evaluated evidence',
  propose_hypothesis: 'Drafted assumption',
  propose_experiment: 'Drafted experiment',
  propose_brief_update: 'Drafted brief update',
  propose_evidence: 'Drafted evidence',
  draft_outreach_script: 'Drafted script',
  propose_idea_assessment: 'Suggested assessment',
  record_idea_facts: 'Updated idea story',
  score_idea_and_propose_workspace: 'Scored idea',
};

/** Five IdeaEvidence Framework dimension bars for a scored-idea (workspace) card. */
function DimensionBars({ dimensions }: { dimensions: any[] }) {
  if (!Array.isArray(dimensions) || dimensions.length === 0) return null;
  return (
    <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
      {dimensions.map((d) => {
        const pct = d.max ? Math.round((d.score / d.max) * 100) : 0;
        return (
          <div key={d.key} className="flex items-center gap-2 text-[12px]">
            <span className="w-20 shrink-0 truncate text-sec">{d.short}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border-default)]">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: 'var(--brand-solid)' }}
              />
            </div>
            <span className="mono w-10 shrink-0 text-right tabular-nums text-mut">
              {d.score}/{d.max}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * One chip per tool, in first-use order. A tool counts as failed only if no call to it
 * succeeded (the agent often retries after a validation error, e.g. an ungrounded quote).
 */
function collapseToolTrace(trace: any[]): { name: string; ok: boolean; summary?: string }[] {
  const byName = new Map<string, { name: string; ok: boolean; summary?: string }>();
  for (const t of trace) {
    if (!t?.name) continue;
    const prev = byName.get(t.name);
    if (!prev) {
      byName.set(t.name, { name: t.name, ok: Boolean(t.ok), summary: t.summary });
    } else if (t.ok && !prev.ok) {
      byName.set(t.name, { name: t.name, ok: true, summary: t.summary });
    }
  }
  return Array.from(byName.values());
}

/** Server stores `result` as an object ({ kind, ...ids }); only evidence needs a note. */
function appliedNote(card: any): string | null {
  const r = card?.result;
  if (!r || typeof r !== 'object') return null;
  if (r.kind === 'evidence') {
    return r.verified
      ? 'Counted as verified real-world evidence.'
      : 'Logged as unverified; it will not count toward marking a hypothesis Supported.';
  }
  return null;
}

/** New messages carry `cards[]`; older ones a single `card` addressed by the id "legacy". */
function messageCards(message: any): any[] {
  if (Array.isArray(message?.cards) && message.cards.length > 0) return message.cards;
  if (message?.card) return [{ ...message.card, id: message.card.id || 'legacy' }];
  return [];
}

/** Splits leading `> ...` quote lines from user reply body for clean inline display. */
function parseUserReply(raw: string): { quoted: string | null; body: string } {
  const text = String(raw || '');
  if (!text.startsWith('> ')) {
    return { quoted: null, body: text };
  }
  const idx = text.indexOf('\n\n');
  if (idx > 0) {
    const quoted = text.slice(2, idx).replace(/\n> ?/g, ' ').trim();
    const body = text.slice(idx + 2).trim();
    return { quoted: quoted || null, body: body || text };
  }
  return { quoted: null, body: text };
}

export function ChatMessageBubble({
  message,
  thread,
  onThreadUpdated,
  onQuote,
  onBeforeNavigate,
}: ChatMessageBubbleProps) {
  const { refreshProjects, refreshThreads, notifyWorkspaceChanged, setActiveProjectId } =
    useAppShell();
  const { showToast } = useToast();
  const router = useRouter();
  const [applyingCardId, setApplyingCardId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const textContainerRef = useRef<HTMLDivElement | null>(null);

  const handleCopy = async (textToCopy?: string) => {
    const clean = (textToCopy || message?.text || '').trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      showToast('Copied to clipboard', 'verified');
    } catch {
      showToast('Could not access clipboard', 'unverified');
    }
  };

  const handleMouseUpSelection = () => {
    if (!onQuote || !textContainerRef.current) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      if (selectedSnippet) setSelectedSnippet('');
      return;
    }
    const anchorIn = textContainerRef.current.contains(sel.anchorNode);
    const focusIn = textContainerRef.current.contains(sel.focusNode);
    if (!anchorIn || !focusIn) return;
    const picked = sel.toString().trim();
    if (picked.length >= 3 && picked.length <= 500) {
      setSelectedSnippet(picked);
    } else {
      setSelectedSnippet('');
    }
  };

  if (message.role === 'user') {
    const { quoted, body } = parseUserReply(message.text);
    return (
      <div className="group animate-in flex flex-col items-end gap-1.5">
        <div className="flex max-w-full items-center justify-end gap-1.5 sm:max-w-[85%]">
          <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => handleCopy(message.text)}
              title="Copy message"
              aria-label="Copy message"
              className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" style={{ color: 'var(--verified-solid)' }} />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            {onQuote && (
              <button
                type="button"
                onClick={() => {
                  onQuote({
                    role: 'user',
                    text: selectedSnippet || body || message.text,
                  });
                  setSelectedSnippet('');
                }}
                title="Quote in next message"
                aria-label="Quote in next message"
                className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
              >
                <Quote className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div
            ref={textContainerRef}
            onMouseUp={handleMouseUpSelection}
            className="chat-user-bubble whitespace-pre-wrap rounded-2xl rounded-br-md px-4 py-2.5 text-[14.5px] leading-relaxed sm:text-[15px]"
          >
            {quoted && (
              <div className="chat-user-quote mb-2 rounded-lg px-2.5 py-1.5 text-[12.5px]">
                {quoted}
              </div>
            )}
            {body}
          </div>
        </div>
        {onQuote && selectedSnippet && (
          <button
            type="button"
            onClick={() => {
              onQuote({ role: 'user', text: selectedSnippet });
              setSelectedSnippet('');
              window.getSelection()?.removeAllRanges();
            }}
            className="pill-brand inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold shadow-sm"
          >
            <Quote className="h-3 w-3" />
            <span>Quote selected text</span>
          </button>
        )}
      </div>
    );
  }

  const cards = messageCards(message);
  const toolTrace = collapseToolTrace(Array.isArray(message.toolTrace) ? message.toolTrace : []);
  const isFallback = message.provider === 'deterministic_fallback';

  const handleCardAction = async (card: any) => {
    if (!card || applyingCardId) return;

    if (card.type === 'survey') {
      if (onBeforeNavigate) onBeforeNavigate();
      const seedSource = card.payload?.ideaSummary || thread?.ideaSeed || thread?.title || '';
      const seed = encodeURIComponent(seedSource);
      router.push(`/assessment?new=1${seed ? `&seed=${seed}` : ''}`);
      return;
    }

    if (card.type === 'script') {
      try {
        await navigator.clipboard.writeText(card.body || '');
        showToast('Outreach script copied to clipboard', 'verified');
      } catch {
        showToast('Could not access the clipboard; select the text to copy', 'unverified');
      }
      return;
    }

    if (!APPLY_LABELS[card.type] || card.applied || !thread?._id || !message?.id) return;

    setApplyingCardId(card.id);
    try {
      // The server re-reads the card's stored payload, verifies workspace ownership,
      // executes the write once, and returns the updated thread.
      const res = await api.chat.applyCard(thread._id, message.id, card.id);
      if (res?.thread) onThreadUpdated(res.thread);
      notifyWorkspaceChanged();
      await refreshProjects();
      if (card.type === 'workspace' && res?.result?.projectId) {
        // The scored idea is now a workspace: make it active and land on the dashboard.
        setActiveProjectId(res.result.projectId);
        void refreshThreads();
        showToast(
          `Workspace created · ${res.result.scorePercent}% ${res.result.verdict || ''}`.trim(),
          'verified',
        );
        if (onBeforeNavigate) onBeforeNavigate();
        router.push('/dashboard');
        return;
      }
      showToast(APPLY_LABELS[card.type].toast, 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not apply this suggestion', 'risk');
    } finally {
      setApplyingCardId(null);
    }
  };

  return (
    <div className="group animate-in space-y-3">
      <div className="flex items-center justify-between gap-2 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill-brand rounded-md px-2 py-0.5 font-semibold">
            {message.mode || 'Coach'}
          </span>
          {message.contextUsed && (
            <span className="text-mut">Using {message.contextUsed}</span>
          )}
          {isFallback && (
            <span
              className="pill-unverified inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold"
              title="The AI agent was unavailable, so a basic offline coach answered."
            >
              <CloudOff className="h-3 w-3" />
              Offline coach
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 opacity-75 transition focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => handleCopy(message.text)}
            title="Copy message"
            aria-label="Copy message"
            className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" style={{ color: 'var(--verified-solid)' }} />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          {onQuote && (
            <button
              type="button"
              onClick={() => {
                onQuote({
                  role: 'ai',
                  text: selectedSnippet || message.text,
                });
                setSelectedSnippet('');
              }}
              title="Quote in next message"
              aria-label="Quote in next message"
              className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {toolTrace.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <Wrench className="h-3 w-3 text-mut" aria-hidden />
          {toolTrace.map((t) => (
            <span
              key={t.name}
              title={t.summary || t.name}
              className={`${t.ok ? 'pill-neutral' : 'pill-risk'} rounded-md px-1.5 py-0.5`}
            >
              {TOOL_LABELS[t.name] || t.name}
            </span>
          ))}
        </div>
      )}

      <div
        ref={textContainerRef}
        onMouseUp={handleMouseUpSelection}
        className="whitespace-pre-wrap text-[14.5px] leading-[1.7] text-pri sm:text-[15px]"
      >
        {message.text}
      </div>

      {onQuote && selectedSnippet && (
        <div>
          <button
            type="button"
            onClick={() => {
              onQuote({ role: 'ai', text: selectedSnippet });
              setSelectedSnippet('');
              window.getSelection()?.removeAllRanges();
            }}
            className="pill-brand inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold shadow-sm"
          >
            <Quote className="h-3 w-3" />
            <span>Quote selected text</span>
          </button>
        </div>
      )}

      {cards.map((card) => {
        const applyLabels = APPLY_LABELS[card.type];
        const isApplying = applyingCardId === card.id;
        return (
          <div
            key={card.id || card.title}
            className={`rounded-2xl p-4 transition ${
              card.applied ? 'pill-verified' : 'prism-card'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-pri">{card.title}</span>
              {card.meta && (
                <span className="text-right text-[12.5px] text-mut">{card.meta}</span>
              )}
            </div>
            <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-sec">
              {card.body}
            </p>
            {card.type === 'workspace' && <DimensionBars dimensions={card.payload?.dimensions} />}
            {card.applied && appliedNote(card) && (
              <p className="mt-1.5 text-[12.5px] text-mut">{appliedNote(card)}</p>
            )}
            <div className="mt-3">
              {card.type === 'survey' ? (
                <button
                  type="button"
                  onClick={() => handleCardAction(card)}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <span>Continue to Assessment Page</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : card.type === 'script' ? (
                <button
                  type="button"
                  onClick={() => handleCardAction(card)}
                  className="btn-brand rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  Copy Outreach Script
                </button>
              ) : card.type === 'workspace' && card.applied && card.result?.projectId ? (
                <button
                  type="button"
                  onClick={() => {
                    if (onBeforeNavigate) onBeforeNavigate();
                    router.push(`/projects/${card.result.projectId}`);
                  }}
                  className="pill-verified inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Workspace created · Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : applyLabels ? (
                <button
                  type="button"
                  disabled={Boolean(card.applied) || Boolean(applyingCardId)}
                  onClick={() => handleCardAction(card)}
                  className={`${
                    card.applied ? 'pill-verified cursor-default' : 'btn-brand'
                  } inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-70`}
                >
                  {card.applied && <Check className="h-3.5 w-3.5" />}
                  <span>
                    {card.applied
                      ? applyLabels.done
                      : isApplying
                        ? 'Applying...'
                        : applyLabels.idle}
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
