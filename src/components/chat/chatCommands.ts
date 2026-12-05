import { validateMeaningfulText } from '../../lib/validation';
import { SegmentedOption } from '../ui/SegmentedControl';

export type CoachMode = 'Challenge' | 'Script' | 'Synthesize';

export const COACH_MODE_OPTIONS: SegmentedOption<CoachMode>[] = [
  {
    value: 'Challenge',
    label: 'Challenge',
    tooltip:
      'Challenge mode: Stress-tests your idea, exposes risky guesses, and spots weak spots before you spend time or money.',
  },
  {
    value: 'Script',
    label: 'Script',
    tooltip:
      'Script mode: Writes friendly, non-leading messages & customer interview questions so people give honest answers instead of polite "yeses".',
  },
  {
    value: 'Synthesize',
    label: 'Synthesize',
    tooltip:
      'Synthesize mode: Organizes what customers actually told you, separates real proof from opinions, and suggests your next step.',
  },
];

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
    description: 'Spot optimistic claims and weakest area',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `Audit @${ws} validation score — challenge what looks overly optimistic and tell me what real-world proof is missing.`
        : 'Audit my business idea readiness and point out what could be overly optimistic.',
  },
  {
    id: 'outreach',
    command: 'outreach',
    label: 'Write outreach message',
    description: 'Draft a friendly, non-leading message to talk to customers',
    mode: 'Script',
    buildPrompt: (ws) =>
      ws
        ? `Write a short, friendly message for @${ws} to ask 5 real potential customers for honest feedback.`
        : 'Write a short, friendly message I can send to potential customers to ask 5 honest questions about what they buy or use today.',
  },
  {
    id: 'risk',
    command: 'risk',
    label: 'Challenge riskiest assumption',
    description: 'Pressure-test the #1 make-or-break belief',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `What is the single riskiest assumption in @${ws}, and why might real customers ignore or pass on it?`
        : 'Identify the single riskiest assumption in my business idea and explain why customers might not buy.',
  },
  {
    id: 'experiment',
    command: 'experiment',
    label: 'Design 48h test',
    description: 'Fast low-cost real-world check with clear pass/fail numbers',
    mode: 'Challenge',
    buildPrompt: (ws) =>
      ws
        ? `Design a fast 48-hour real-world test for @${ws} with concrete pass/fail numbers before I spend money building or stocking up.`
        : 'Design a fast, low-cost 48-hour real-world test with clear pass/fail numbers before I spend serious money.',
  },
  {
    id: 'interview',
    command: 'interview',
    label: 'Customer interview guide',
    description: '6 honest questions about habits & spending (no pitching)',
    mode: 'Script',
    buildPrompt: (ws) =>
      ws
        ? `Write 6 non-leading customer interview questions for @${ws} focused on past habits, frustrations, and what they already spend.`
        : 'Write 6 non-leading customer questions focused on past habits, current alternatives, and real spending.',
  },
  {
    id: 'synthesize',
    command: 'synthesize',
    label: 'Summarize evidence & next step',
    description: 'Separate real proof from guesses and pick 1 next move',
    mode: 'Synthesize',
    buildPrompt: (ws) =>
      ws
        ? `Summarize what is proven vs still unverified for @${ws} right now, and give me the single best next step.`
        : 'Summarize what we know for sure vs what is still a guess, and recommend the single best next step.',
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

/** Returns any validation error message for a chat/idea prompt, or undefined when valid. */
export function getChatValidationError(text: string): string | undefined {
  const res = validateMeaningfulText(text, { minChars: 2, label: 'Message' });
  return res.valid ? undefined : res.error;
}

/** Returns false for empty inputs, lone triggers (`/` / `@`), or symbol-only gibberish. */
export function isSendableMessage(text: string): boolean {
  return validateMeaningfulText(text, { minChars: 2, label: 'Message' }).valid;
}

/** Smoothly resizes a textarea up to `maxPx`, avoiding forced layout reflow when empty. */
export function autoResizeTextarea(
  el: HTMLTextAreaElement | null,
  minPx: number,
  maxPx: number,
) {
  if (!el) return;
  if (!el.value) {
    const minStr = `${minPx}px`;
    if (el.style.height !== minStr) el.style.height = minStr;
    if (el.style.overflowY !== 'hidden') el.style.overflowY = 'hidden';
    return;
  }
  el.style.height = 'auto';
  const scrollH = el.scrollHeight;
  const next = Math.max(minPx, Math.min(scrollH, maxPx));
  el.style.height = `${next}px`;
  el.style.overflowY = scrollH > maxPx ? 'auto' : 'hidden';
}
