'use client';

import React from 'react';

export interface VerdictInfo {
  label: string;
  pill: string;
  color: string;
  colorEnd: string;
  advice: string;
}

export function getVerdict(scorePercent: number): VerdictInfo {
  const s = Math.max(0, Math.min(100, Math.round(scorePercent || 0)));
  if (s < 50) {
    return {
      label: 'Rework Required',
      pill: 'pill-risk',
      color: '#F43F5E',
      colorEnd: '#FB7185',
      advice:
        'High risk of solving a weak or unverified problem. Talk to real customers before building.',
    };
  }
  if (s < 70) {
    return {
      label: 'Refine & Explore',
      pill: 'pill-unverified',
      color: '#F59E0B',
      colorEnd: '#FBBF24',
      advice:
        'Promising foundation, but critical market and monetization assumptions still need verified proof.',
    };
  }
  if (s < 85) {
    return {
      label: 'High Potential',
      pill: 'pill-brand',
      color: '#6366F1',
      colorEnd: '#8B5CF6',
      advice:
        'Strong customer signal—run a focused commitment or paid pilot experiment next.',
    };
  }
  return {
    label: 'Green Light',
    pill: 'pill-verified',
    color: '#10B981',
    colorEnd: '#34D399',
    advice:
      'Strong evidence-backed readiness across problem, market, and monetization.',
  };
}

export function getProjectShortName(title: string): string {
  if (!title) return 'Workspace';
  const beforeDash = title.split('—')[0].trim();
  return beforeDash.length > 20 ? beforeDash.slice(0, 18) + '...' : beforeDash;
}

export function ScoreRingSvg({
  scorePercent,
  size = 66,
}: {
  scorePercent: number;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(scorePercent || 0)));
  const verdict = getVerdict(clamped);
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  const gradId = `scRing_${size}_${clamped}`;

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--bg-hover)"
        strokeWidth="5.5"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16,1,0.3,1)' }}
      />
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={verdict.color} />
          <stop offset="100%" stopColor={verdict.colorEnd} />
        </linearGradient>
      </defs>
    </svg>
  );
}
