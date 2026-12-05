export type CoachMode = 'Challenge' | 'Script' | 'Synthesize';

export interface ChatQuickCommand {
  id: string;
  command: string;
  label: string;
  description: string;
  mode: CoachMode;
  buildPrompt: (workspaceName: string | null) => string;
}

export const CHAT_QUICK_COMMANDS: ChatQuickCommand[] = [
  {
    id: 'audit',
    command: 'audit',
    label: 'Audit validation score',
    description: 'Spot optimistic claims and weakest pillar',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `Audit @${ws} validation score — challenge what looks overly optimistic and tell me what real-world proof is missing.`
        : 'Audit my current startup idea validation readiness and point out what could be overly optimistic.',
  },
  {
    id: 'outreach',
    command: 'outreach',
    label: 'Write outreach DM',
    description: 'Draft a non-leading Mom Test message to book calls',
    mode: 'Script',
    buildPrompt: (ws) =>
      ws
        ? `Write a short, non-leading outreach DM for @${ws} to book 5 honest customer discovery chats.`
        : 'Write a short, non-leading outreach DM template I can send to target customers to book 5 discovery chats.',
  },
  {
    id: 'risk',
    command: 'risk',
    label: 'Challenge riskiest assumption',
    description: 'Pressure-test the #1 dealbreaker belief',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `What is the single riskiest assumption in @${ws}, and why might real users ignore or reject it?`
        : 'Identify the single riskiest dealbreaker assumption in this idea and argue why it might fail.',
  },
  {
    id: 'experiment',
    command: 'experiment',
    label: 'Design 48h experiment',
    description: 'Fast low-cost test with clear pass/fail bar',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `Design a fast 48-hour validation experiment for @${ws} with concrete pass/fail criteria before building anything.`
        : 'Design a fast 48-hour real-world experiment with clear pass/fail numbers to test customer demand.',
  },
  {
    id: 'interview',
    command: 'interview',
    label: 'Mom Test interview script',
    description: '6 behavioral discovery questions (no pitching)',
    mode: 'Script',
    buildPrompt: (ws) =>
      ws
        ? `Write a 6-question Mom Test interview script for @${ws} focused purely on past behavior and current workarounds.`
        : 'Write a 6-question Mom Test discovery interview script focused on past behavior and real workarounds.',
  },
  {
    id: 'synthesize',
    command: 'synthesize',
    label: 'Synthesize evidence & next step',
    description: 'Summarize verified proof and recommend next action',
    mode: 'Synthesize',
    buildPrompt: (ws) =>
      ws
        ? `Synthesize what is verified vs unverified for @${ws} right now, and give me the single highest-leverage next step.`
        : 'Synthesize what we know so far vs what is unverified, and recommend the single highest-leverage next step.',
  },
];

export interface ComposerTriggerState {
  type: '@' | '/' | null;
  query: string;
  start: number;
  end: number;
}

/**
 * Detects an active inline `@command` or `/workspace` trigger at the caret
 * whenever `@` or `/` appears at index 0 or immediately after whitespace.
 */
export function detectComposerTrigger(
  text: string,
  caret: number,
): ComposerTriggerState {
  const safeCaret = Math.max(0, Math.min(caret, text.length));
  const before = text.slice(0, safeCaret);

  for (let i = before.length - 1; i >= 0; i -= 1) {
    const ch = before[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      return { type: null, query: '', start: 0, end: 0 };
    }
    if (ch === '@' || ch === '/') {
      const prev = i === 0 ? '' : before[i - 1];
      if (i === 0 || prev === ' ' || prev === '\t' || prev === '\n' || prev === '\r') {
        return {
          type: ch,
          query: before.slice(i + 1),
          start: i,
          end: safeCaret,
        };
      }
      return { type: null, query: '', start: 0, end: 0 };
    }
  }
  return { type: null, query: '', start: 0, end: 0 };
}

/** Returns false for empty inputs or lone trigger symbols like `/` or `@`. */
export function isSendableMessage(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  return !/^[@/\s]+$/.test(clean);
}

/** Smoothly resizes a textarea up to `maxPx`, then enables internal scroll. */
export function autoResizeTextarea(
  el: HTMLTextAreaElement | null,
  minPx: number,
  maxPx: number,
) {
  if (!el) return;
  el.style.height = 'auto';
  const next = Math.max(minPx, Math.min(el.scrollHeight, maxPx));
  el.style.height = `${next}px`;
  el.style.overflowY = el.scrollHeight > maxPx ? 'auto' : 'hidden';
}
