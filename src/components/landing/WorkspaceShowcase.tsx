'use client';

import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  FlaskConical,
  Gauge,
  MessageSquare,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { getVerdict, ScoreRingSvg } from '../../lib/score-utils';
import { SegmentedControl } from '../ui/SegmentedControl';

type ShowcaseView = 'scorecard' | 'matrix' | 'coach';
type BenchKey = 'none' | 'airbnb' | 'uber' | 'canva';

interface InteractiveParam {
  id: string;
  dimKey: 'problem' | 'market' | 'readiness' | 'monetization' | 'founder';
  label: string;
  max: number;
  score: number;
  verified: boolean;
}

const INITIAL_PARAMS: InteractiveParam[] = [
  {
    id: 'pain',
    dimKey: 'problem',
    label: 'Pain Intensity',
    max: 6,
    score: 5,
    verified: true,
  },
  {
    id: 'freq',
    dimKey: 'problem',
    label: 'Problem Frequency',
    max: 5,
    score: 4,
    verified: true,
  },
  {
    id: 'waitlist',
    dimKey: 'readiness',
    label: 'Waitlist / Signup Response',
    max: 5,
    score: 2,
    verified: false,
  },
  {
    id: 'v2p',
    dimKey: 'monetization',
    label: 'Value-to-Pay Match',
    max: 5,
    score: 3,
    verified: false,
  },
];

// Remaining static baseline points across other parameters so all 5 pillars sum cleanly out of 100
const BASELINE_REST = {
  problem: { score: 10, verified: 3, max: 25 },
  market: { score: 16, verified: 7, max: 25 },
  readiness: { score: 4, verified: 3, max: 15 },
  monetization: { score: 10, verified: 4, max: 20 },
  founder: { score: 13, verified: 0, max: 15 },
};

const BENCHMARKS: Record<
  'airbnb' | 'uber' | 'canva',
  { name: string; totalPercent: number; percents: number[] }
> = {
  airbnb: {
    name: 'Airbnb (2008)',
    totalPercent: 94,
    percents: [96, 96, 93, 90, 93],
  },
  uber: {
    name: 'Uber (2009)',
    totalPercent: 99,
    percents: [96, 100, 100, 100, 100],
  },
  canva: {
    name: 'Canva (2012)',
    totalPercent: 100,
    percents: [100, 100, 100, 100, 100],
  },
};

const PREVIEW_ASSUMPTIONS = [
  {
    id: 'r1',
    u: 3,
    im: 3,
    dim: 'DESIRABILITY',
    title: 'Solo plumbers forward WhatsApp memos instead of typing quotes.',
    test: 'Shadow 5 contractors during evening quoting workflow',
    verified: 2,
  },
  {
    id: 'r2',
    u: 3,
    im: 3,
    dim: 'VIABILITY',
    title: 'At least 4 of 10 interviewed pros commit to $29/mo deposit link.',
    test: 'Pricing smoke test with Stripe deposit checkout',
    verified: 0,
  },
  {
    id: 'r3',
    u: 3,
    im: 2,
    dim: 'FEASIBILITY',
    title: 'Voice-to-quote extraction hits 90%+ accuracy with background noise.',
    test: 'Run 25 real job-site audio clips through Whisper pipeline',
    verified: 1,
  },
  {
    id: 'r4',
    u: 2,
    im: 2,
    dim: 'DESIRABILITY',
    title: 'Forwarding a voice note takes under 5 seconds inside WhatsApp.',
    test: 'Concierge 3-day live WhatsApp bot trial',
    verified: 2,
  },
];

function buildSvgPolyline(values: number[]): string {
  const xs = [36, 128, 220, 312, 404];
  const top = 16;
  const height = 108;
  return values
    .map((pct, i) => {
      const y = top + ((100 - Math.max(0, Math.min(100, pct))) / 100) * height;
      return `${xs[i]},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildSvgArea(values: number[]): string {
  const xs = [36, 128, 220, 312, 404];
  const bottom = 124;
  return `M ${xs[0]},${bottom} L ${buildSvgPolyline(values)} L ${xs[4]},${bottom} Z`;
}

export function WorkspaceShowcase() {
  const { openAuthModal } = useAppShell();
  const [view, setView] = useState<ShowcaseView>('scorecard');
  const [params, setParams] = useState<InteractiveParam[]>(INITIAL_PARAMS);
  const [benchmark, setBenchmark] = useState<BenchKey>('airbnb');
  const [selectedRiskId, setSelectedRiskId] = useState<string>('r2');
  const [coachRiskAdded, setCoachRiskAdded] = useState(false);

  const computed = useMemo(() => {
    const dimKeys: Array<
      'problem' | 'market' | 'readiness' | 'monetization' | 'founder'
    > = ['problem', 'market', 'readiness', 'monetization', 'founder'];

    const labels: Record<string, string> = {
      problem: 'Problem',
      market: 'Market',
      readiness: 'Readiness',
      monetization: 'Monetization',
      founder: 'Founder Fit',
    };

    const dims = dimKeys.map((key) => {
      const base = BASELINE_REST[key];
      const matching = params.filter((p) => p.dimKey === key);
      const addedScore = matching.reduce((s, p) => s + p.score, 0);
      const addedVerified = matching
        .filter((p) => p.verified)
        .reduce((s, p) => s + p.score, 0);

      const score = base.score + addedScore;
      const verified = base.verified + addedVerified;
      return {
        key,
        short: labels[key],
        max: base.max,
        score,
        verified,
        percent: Math.round((score / base.max) * 100),
        verifiedPercent: Math.round((verified / base.max) * 100),
      };
    });

    const totalPercent = Math.min(
      100,
      dims.reduce((s, d) => s + d.score, 0),
    );
    const verifiedPercent = Math.min(
      totalPercent,
      dims.reduce((s, d) => s + d.verified, 0),
    );
    const selfAssessedPercent = Math.max(0, totalPercent - verifiedPercent);

    return {
      dims,
      totalPercent,
      verifiedPercent,
      selfAssessedPercent,
    };
  }, [params]);

  const verdict = getVerdict(computed.totalPercent);
  const ideaPercents = computed.dims.map((d) => d.percent);
  const verifiedPercents = computed.dims.map((d) => d.verifiedPercent);
  const benchPercents =
    benchmark !== 'none' ? BENCHMARKS[benchmark].percents : null;

  const selectedRisk =
    PREVIEW_ASSUMPTIONS.find((r) => r.id === selectedRiskId) ||
    PREVIEW_ASSUMPTIONS[0];

  const handleParamScore = (id: string, nextScore: number) => {
    setParams((prev) =>
      prev.map((p) => (p.id === id ? { ...p, score: nextScore } : p)),
    );
  };

  return (
    <section className="mx-auto w-full max-w-6xl space-y-3">
      {/* ResumeX-style Browser Window Frame */}
      <div className="prism-card overflow-hidden rounded-[22px] shadow-2xl">
        {/* Top Browser Chrome Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-def px-4 py-2.5"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="hidden items-center gap-1 text-mut sm:flex">
              <ChevronLeft className="h-3.5 w-3.5" />
              <ChevronRight className="h-3.5 w-3.5 opacity-45" />
            </div>
            <div
              className="flex items-center gap-2 rounded-lg border border-def px-3 py-1 text-[11px] font-semibold text-pri"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <Gauge
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--brand-soft-fg)' }}
              />
              <span className="truncate">
                QuotePulse — Validation Workspace · IdeaEvidence
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="pill-verified hidden items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:inline-flex">
              <span
                className="live-dot h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--verified-solid)' }}
              />
              Live Interactive Preview
            </span>
            <button
              type="button"
              onClick={() =>
                openAuthModal(
                  'signup',
                  'Create a free workspace to save and validate your own startup idea.',
                )
              }
              className="btn-brand inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-semibold"
            >
              <span>Create Free Workspace</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Sub-Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-def px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-pri sm:text-sm">
              QuotePulse — Voice CRM for Solo Contractors
            </span>
            <span className="pill-brand tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold">
              {computed.totalPercent}% Readiness
            </span>
          </div>

          <div className="lg:hidden">
            <SegmentedControl
              value={view}
              onChange={(v) => setView(v as ShowcaseView)}
              options={[
                { value: 'scorecard', label: 'Score' },
                { value: 'matrix', label: '3×3 Risks' },
                { value: 'coach', label: 'AI Coach' },
              ]}
            />
          </div>
        </div>

        {/* Main Simulated App Body */}
        <div className="flex flex-col lg:min-h-[500px] lg:flex-row">
          {/* Left Workspace Rail */}
          <aside
            className="hidden w-52 shrink-0 flex-col justify-between border-r border-def p-3 lg:flex"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
                  1. Clarify
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setView('scorecard')}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                      view === 'scorecard'
                        ? 'nav-active-pill font-bold'
                        : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Gauge className="h-3.5 w-3.5" />
                      <span>Validation Score</span>
                    </span>
                    <span className="mono tabular-nums text-[11px]">
                      {computed.totalPercent}%
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('matrix')}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                      view === 'matrix'
                        ? 'nav-active-pill font-bold'
                        : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>3×3 Risk Matrix</span>
                    </span>
                    <span className="mono tabular-nums text-[11px] text-mut">
                      4
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('coach')}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                      view === 'coach'
                        ? 'nav-active-pill font-bold'
                        : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>AI Discovery</span>
                    </span>
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--verified-solid)' }}
                    />
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
                  2. Test (Sign Up)
                </p>
                <div className="space-y-1">
                  {[
                    { icon: Compass, label: 'Validation Plan' },
                    { icon: FlaskConical, label: 'Experiments' },
                    { icon: Database, label: 'Evidence Vault' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() =>
                          openAuthModal(
                            'signup',
                            `Sign up free to access ${item.label} for your own startup idea.`,
                          )
                        }
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-sec transition hover:bg-white/5 hover:text-pri"
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-mut" />
                          <span>{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="subtle-bg rounded-xl border border-def p-2.5 text-[11px] leading-relaxed text-mut">
              Try clicking the point pills or tabs to preview how IdeaEvidence scores ideas live.
            </div>
          </aside>

          {/* Center Interactive Workspace Stage */}
          <div className="min-w-0 flex-1 p-4 sm:p-5">
            {view === 'scorecard' && (
              <div className="space-y-4">
                {/* Interactive Comparison Curve Card */}
                <div className="subtle-bg rounded-2xl border border-def p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-pri">
                      100% Validation Curve Comparison
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold">
                      <span className="inline-flex items-center gap-1 text-pri">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--brand-solid)' }}
                        />
                        Your Idea ({computed.totalPercent}%)
                      </span>
                      <span className="inline-flex items-center gap-1 text-pri">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--verified-solid)' }}
                        />
                        Verified ({computed.verifiedPercent}%)
                      </span>
                      {benchmark !== 'none' && (
                        <span className="inline-flex items-center gap-1 text-pri">
                          <span className="h-2 w-2 rounded-full bg-sky-400" />
                          {BENCHMARKS[benchmark].name} (
                          {BENCHMARKS[benchmark].totalPercent}%)
                        </span>
                      )}
                    </div>
                  </div>

                  <svg
                    viewBox="0 0 440 144"
                    className="h-36 w-full overflow-visible"
                    aria-label="Validation curve comparison preview"
                  >
                    <defs>
                      <linearGradient id="showcaseArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366F1" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {[0, 25, 50, 75, 100].map((pct) => {
                      const y = 16 + ((100 - pct) / 100) * 108;
                      return (
                        <g key={pct}>
                          <line
                            x1="30"
                            y1={y}
                            x2="416"
                            y2={y}
                            stroke="var(--border-default)"
                            strokeWidth="1"
                          />
                          <text
                            x="24"
                            y={y + 3}
                            textAnchor="end"
                            fill="var(--text-muted)"
                            fontSize="8.5"
                          >
                            {pct}%
                          </text>
                        </g>
                      );
                    })}

                    <path d={buildSvgArea(ideaPercents)} fill="url(#showcaseArea)" />

                    {benchPercents && (
                      <polyline
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        points={buildSvgPolyline(benchPercents)}
                      />
                    )}

                    <polyline
                      fill="none"
                      stroke="var(--verified-solid)"
                      strokeWidth="2"
                      points={buildSvgPolyline(verifiedPercents)}
                    />
                    <polyline
                      fill="none"
                      stroke="var(--brand-solid)"
                      strokeWidth="2.5"
                      points={buildSvgPolyline(ideaPercents)}
                    />

                    {[36, 128, 220, 312, 404].map((x, idx) => {
                      const ideaY = 16 + ((100 - ideaPercents[idx]) / 100) * 108;
                      return (
                        <g key={computed.dims[idx].key}>
                          <circle
                            cx={x}
                            cy={ideaY}
                            r="3.8"
                            fill="var(--brand-solid)"
                            stroke="var(--bg-surface)"
                            strokeWidth="1.5"
                          />
                          <text
                            x={x}
                            y="139"
                            textAnchor="middle"
                            fill="var(--text-secondary)"
                            fontSize="9"
                            fontWeight="600"
                          >
                            {computed.dims[idx].short}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-def pt-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-mut">
                      Compare Curve Against
                    </span>
                    <SegmentedControl
                      value={benchmark}
                      onChange={(v) => setBenchmark(v as BenchKey)}
                      options={[
                        { value: 'none', label: 'Only Idea' },
                        { value: 'airbnb', label: 'Airbnb (94%)' },
                        { value: 'uber', label: 'Uber (99%)' },
                        { value: 'canva', label: 'Canva (100%)' },
                      ]}
                    />
                  </div>
                </div>

                {/* Live Interactive Parameter Pills */}
                <div className="subtle-bg divide-y divide-[var(--border)] rounded-2xl border border-def px-4 py-1">
                  {params.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-pri">
                          {p.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            p.verified ? 'pill-verified' : 'pill-unverified'
                          }`}
                        >
                          {p.verified ? 'Verified' : 'Self-Assessed'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: p.max + 1 }, (_, num) => num).map(
                          (num) => {
                            const selected = p.score === num;
                            return (
                              <button
                                key={num}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => handleParamScore(p.id, num)}
                                className={`score-pill tabular-nums ${
                                  selected
                                    ? p.verified
                                      ? 'active-verified'
                                      : 'active-claimed'
                                    : ''
                                }`}
                              >
                                {num}
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {view === 'matrix' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-pri sm:text-sm">
                      3×3 Impact × Uncertainty Risk Matrix
                    </h3>
                    <p className="text-[11px] text-sec">
                      Click any assumption card to inspect its planned validation test.
                    </p>
                  </div>
                  <span className="pill-risk rounded-full px-2.5 py-0.5 text-[10px] font-semibold">
                    Critical Risk Cells Highlighted
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { u: 3, im: 1, title: 'Low Imp · High Unc' },
                    { u: 3, im: 2, title: 'Med Imp · High Unc' },
                    { u: 3, im: 3, title: 'Fatal · Unproven' },
                    { u: 2, im: 1, title: 'Low Imp · Med Unc' },
                    { u: 2, im: 2, title: 'Med Imp · Med Unc' },
                    { u: 2, im: 3, title: 'High Imp · Med Unc' },
                  ].map((cell) => {
                    const isHot = cell.u * cell.im >= 6;
                    const items = PREVIEW_ASSUMPTIONS.filter(
                      (r) => r.u === cell.u && r.im === cell.im,
                    );
                    return (
                      <div
                        key={`${cell.u}-${cell.im}`}
                        className="subtle-bg flex min-h-[104px] flex-col gap-1.5 rounded-xl border p-2"
                        style={
                          isHot
                            ? {
                                borderColor: 'var(--risk-bd)',
                                backgroundColor: 'var(--risk-bg)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between text-[9px] font-bold text-mut">
                          <span>Score {cell.u * cell.im}/9</span>
                          {isHot && (
                            <span style={{ color: 'var(--risk-fg)' }}>
                              Test First
                            </span>
                          )}
                        </div>
                        {items.length === 0 ? (
                          <span className="my-auto text-center text-[10px] text-mut">
                            {cell.title}
                          </span>
                        ) : (
                          items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedRiskId(item.id)}
                              className={`prism-card rounded-lg p-2 text-left transition ${
                                selectedRiskId === item.id
                                  ? 'border-[var(--brand-solid)]'
                                  : ''
                              }`}
                            >
                              <p className="text-[9px] font-bold uppercase text-mut">
                                {item.dim}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[10.5px] font-semibold leading-snug text-pri">
                                {item.title}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="subtle-bg flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-def p-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-pri">
                      {selectedRisk.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-sec">
                      Recommended Test: {selectedRisk.test} · Verified Proof:{' '}
                      {selectedRisk.verified}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openAuthModal(
                        'signup',
                        'Sign up free to track your own assumptions and log verified proof.',
                      )
                    }
                    className="btn-brand shrink-0 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold"
                  >
                    Log Proof →
                  </button>
                </div>
              </div>
            )}

            {view === 'coach' && (
              <div className="space-y-3.5">
                <div className="flex justify-end">
                  <div className="btn-brand max-w-[85%] rounded-2xl rounded-br-sm px-4 py-2.5 text-xs leading-relaxed">
                    Challenge my 68% score on @QuotePulse before I write any code.
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="pill-brand rounded-md px-2 py-0.5 font-bold">
                      Challenge
                    </span>
                    <span className="text-mut">Using @QuotePulse context</span>
                  </div>
                  <div className="subtle-bg rounded-2xl rounded-tl-sm border border-def p-4 text-xs leading-relaxed text-pri">
                    Pain intensity is strong (5/6 pts), but{' '}
                    <strong>Waitlist Response (2/5 pts)</strong> and{' '}
                    <strong>Value-to-Pay Match (3/5 pts)</strong> remain unverified.
                    Before automating quotes, run a 48-hour manual concierge test and
                    ask contractors for a $29/mo pre-order link.
                  </div>
                  <div
                    className={`rounded-2xl p-4 transition ${
                      coachRiskAdded ? 'pill-verified' : 'prism-card'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-pri">
                        Recommended Critical Assumption
                      </span>
                      <span className="mono text-[10px] text-mut">
                        Viability · Risk 9/9
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-sec">
                      4 of 10 solo contractors pay or leave a deposit after trying 3
                      concierge WhatsApp quotes.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {coachRiskAdded ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold">
                          <Check className="h-3.5 w-3.5" />
                          Added to Preview Matrix
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCoachRiskAdded(true)}
                          className="btn-brand inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Assumption to Risk Matrix</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal(
                            'signup',
                            'Create a free account to chat with the AI Discovery Coach about your idea.',
                          )
                        }
                        className="btn-ghost rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Try with Your Idea →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Score Readout Column */}
          <div
            className="flex flex-col justify-between gap-4 border-t border-def p-4 sm:p-5 lg:w-72 lg:shrink-0 lg:border-l lg:border-t-0"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="relative flex shrink-0 items-center justify-center">
                  <ScoreRingSvg scorePercent={computed.totalPercent} size={80} />
                  <div className="absolute flex flex-col items-center">
                    <span className="mono tabular-nums text-xl font-extrabold leading-none text-pri">
                      {computed.totalPercent}%
                    </span>
                    <span className="mt-0.5 text-[9px] font-semibold text-mut">
                      of 100%
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${verdict.pill}`}
                  >
                    {verdict.label}
                  </span>
                  <p className="tabular-nums mt-1.5 text-[11px] font-semibold text-pri">
                    {computed.verifiedPercent}% verified ·{' '}
                    {computed.selfAssessedPercent}% self-assessed
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-def pt-3.5">
                {computed.dims.map((dim) => (
                  <div key={dim.key}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-pri">
                        {dim.short}
                      </span>
                      <span className="tabular-nums font-bold text-sec">
                        {dim.score} / {dim.max} pts
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${dim.percent}%`,
                          backgroundColor: 'var(--brand-solid)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                openAuthModal(
                  'signup',
                  'Sign up free to score your own startup idea and save real-world evidence.',
                )
              }
              className="btn-brand flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold"
            >
              <span>Save &amp; Validate Your Idea</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-mut">
        Interactive product preview — adjust score pills, switch comparison curves,
        or test the 3×3 matrix above. Sign up free to validate your own startup idea.
      </p>
    </section>
  );
}
