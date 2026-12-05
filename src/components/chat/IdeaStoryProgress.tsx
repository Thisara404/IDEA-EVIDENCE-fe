'use client';

import { Check, Circle } from 'lucide-react';
import React from 'react';

interface ChecklistItem {
  key: string;
  label: string;
  required: boolean;
  filled: boolean;
}

/**
 * Shows how complete the founder's idea story is while the coach interviews them in a chat
 * with no workspace attached. The checklist is computed by the server (thread.ideaDraft).
 */
export function IdeaStoryProgress({
  ideaDraft,
  compact = false,
}: {
  ideaDraft: any;
  compact?: boolean;
}) {
  const checklist: ChecklistItem[] = Array.isArray(ideaDraft?.checklist) ? ideaDraft.checklist : [];
  if (checklist.length === 0 || ideaDraft?.projectId) return null;

  const required = checklist.filter((c) => c.required);
  const filledRequired = required.filter((c) => c.filled).length;
  const optionalFilled = checklist.filter((c) => !c.required && c.filled).length;
  const pct = required.length ? Math.round((filledRequired / required.length) * 100) : 0;
  const lastScore = ideaDraft?.lastScore;

  return (
    <div className="subtle-bg space-y-2 rounded-2xl border border-def px-3 py-2.5">
      <div className="flex items-center justify-between gap-2 text-[12.5px]">
        <span className="font-semibold text-pri">
          Idea story · {filledRequired}/{required.length}
          {optionalFilled > 0 && (
            <span className="font-normal text-mut"> · +{optionalFilled} extra</span>
          )}
        </span>
        <span className="text-mut">
          {lastScore
            ? `Scored ${lastScore.totalPercent}% · ${lastScore.verdict}`
            : ideaDraft?.complete
              ? 'Ready to score'
              : 'Keep chatting to complete it'}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--border-default)]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: 'var(--brand-solid)' }}
        />
      </div>
      {!compact && (
        <div className="flex flex-wrap gap-1.5">
          {required.map((c) => (
            <span
              key={c.key}
              className={`${
                c.filled ? 'pill-verified' : 'pill-neutral'
              } inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px]`}
            >
              {c.filled ? <Check className="h-2.5 w-2.5" /> : <Circle className="h-2.5 w-2.5" />}
              {c.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
