'use client';

import {
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Plus,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api, HypothesisDimension } from '../../lib/api';
import { getVerdict, ScoreRingSvg } from '../../lib/score-utils';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useToast } from '../ui/ToastProvider';
import {
  SCORE_BENCHMARKS,
  ScoreComparisonChart,
} from './ScoreComparisonChart';

interface ScorecardTabProps {
  project: any;
  scorecard: any;
  hypotheses: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

const BENCHMARK_OPTIONS = [
  { value: 'none', label: 'Your Idea Only' },
  { value: 'airbnb', label: 'vs Airbnb (94%)' },
  { value: 'uber', label: 'vs Uber (99%)' },
  { value: 'canva', label: 'vs Canva (100%)' },
];

function mapScorecardDimToHypDim(dimKey: string): HypothesisDimension {
  if (dimKey === 'monetization') return 'viability';
  if (dimKey === 'founder') return 'feasibility';
  return 'desirability';
}

export function ScorecardTab({
  project,
  scorecard,
  onRefresh,
  onSelectTab,
}: ScorecardTabProps) {
  const { showToast } = useToast();
  const router = useRouter();
  const { openCoachDrawer, openQuickLog, refreshProjects, refreshThreads } =
    useAppShell();

  const [localScorecard, setLocalScorecard] = useState<any>(scorecard);
  const [benchmarkId, setBenchmarkId] = useState<
    'none' | 'airbnb' | 'uber' | 'canva'
  >('airbnb');
  const [expandedDims, setExpandedDims] = useState<Record<string, boolean>>({
    problem: true,
    readiness: true,
  });
  const [savingParam, setSavingParam] = useState<string | null>(null);
  const [creatingRisk, setCreatingRisk] = useState<string | null>(null);
  const [auditing, setAuditing] = useState(false);

  useEffect(() => {
    setLocalScorecard(scorecard);
  }, [scorecard]);

  const activeScorecard = localScorecard || scorecard;
  const dimensions: any[] = useMemo(
    () => activeScorecard?.dimensions || [],
    [activeScorecard],
  );
  const totalPercent: number = activeScorecard?.totalPercent ?? 0;
  const verifiedPercent: number = activeScorecard?.verifiedPercent ?? 0;
  const selfAssessedPercent: number =
    activeScorecard?.selfAssessedPercent ?? 0;
  const weakestDim = activeScorecard?.weakestDim || dimensions[0];
  const bestBooster = activeScorecard?.bestBooster;

  const verdict = getVerdict(totalPercent);

  const toggleDim = (dimKey: string) => {
    setExpandedDims((prev) => ({ ...prev, [dimKey]: !prev[dimKey] }));
  };

  const handleSelectDimensionFromChart = (dimKey: string) => {
    setExpandedDims((prev) => ({ ...prev, [dimKey]: true }));
    const el = document.getElementById(`score-dim-${dimKey}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const recomputeOptimisticScorecard = (
    prev: any,
    dimKey: string,
    paramId: string,
    nextScore: number,
    nextVerified?: boolean,
  ) => {
    if (!prev?.dimensions) return prev;
    let total = 0;
    let verifiedSum = 0;

    const nextDims = prev.dimensions.map((d: any) => {
      if (d.key !== dimKey) {
        total += d.score;
        verifiedSum += d.verified;
        return d;
      }
      let dimScore = 0;
      let dimVerified = 0;
      const nextParams = d.params.map((p: any) => {
        if (p.id !== paramId) {
          dimScore += p.score;
          if (p.verified) dimVerified += p.score;
          return p;
        }
        const v = typeof nextVerified === 'boolean' ? nextVerified : p.verified;
        dimScore += nextScore;
        if (v) dimVerified += nextScore;
        return { ...p, score: nextScore, verified: v };
      });
      total += dimScore;
      verifiedSum += dimVerified;
      return {
        ...d,
        params: nextParams,
        score: dimScore,
        verified: dimVerified,
        percent: Math.round((dimScore / d.max) * 100),
        verifiedPercent: Math.round((dimVerified / d.max) * 100),
      };
    });

    return {
      ...prev,
      totalPercent: Math.min(100, Math.max(0, total)),
      verifiedPercent: Math.min(100, Math.max(0, verifiedSum)),
      selfAssessedPercent: Math.max(0, total - verifiedSum),
      dimensions: nextDims,
    };
  };

  const handleUpdateScore = async (
    dimKey: string,
    paramId: string,
    paramLabel: string,
    paramMax: number,
    score: number,
    verified?: boolean,
  ) => {
    const key = `${dimKey}:${paramId}`;
    const prevSnapshot = activeScorecard;
    setSavingParam(key);
    setLocalScorecard((prev: any) =>
      recomputeOptimisticScorecard(prev, dimKey, paramId, score, verified),
    );
    try {
      const res = await api.projects.updateScorecardParam(project._id, {
        dimensionKey: dimKey,
        paramId,
        score,
        verified,
      });
      if (res?.scorecard) {
        setLocalScorecard(res.scorecard);
      }
      void onRefresh();
      void refreshProjects();
      showToast(`Updated ${paramLabel} → ${score}/${paramMax} pts`, 'brand');
    } catch (err: any) {
      setLocalScorecard(prevSnapshot);
      showToast(err.message || 'Could not update score parameter', 'risk');
    } finally {
      setSavingParam(null);
    }
  };

  const handleTurnIntoRisk = async (
    dimKey: string,
    paramLabel: string,
    currentScore: number,
    maxScore: number,
  ) => {
    setCreatingRisk(paramLabel);
    try {
      await api.hypotheses.create(project._id, {
        statement: `Customers confirm ${paramLabel.toLowerCase()} with real commitment (currently ${currentScore}/${maxScore} pts).`,
        dimension: mapScorecardDimToHypDim(dimKey),
        impact: 'high',
        uncertainty: 'high',
        recommendedTestMethod: '5 targeted customer interviews or commitment test',
        successCriterion: `Raise ${paramLabel} confidence to ${maxScore} pts with verified proof`,
      });
      await Promise.all([onRefresh(), refreshProjects()]);
      showToast(`Created critical risk hypothesis for "${paramLabel}"`, 'verified');
    } catch (err: any) {
      showToast(err.message || 'Failed to create hypothesis', 'risk');
    } finally {
      setCreatingRisk(null);
    }
  };

  const handleAskCoachAudit = async () => {
    const weakestText = weakestDim
      ? `${weakestDim.short} (${weakestDim.percent}%)`
      : 'Readiness';
    const prompt = `Audit my ${totalPercent}% validation score (${verifiedPercent}% verified, ${selfAssessedPercent}% self-assessed). My weakest pillar is ${weakestText}${bestBooster ? ` and "${bestBooster.paramLabel}" has +${bestBooster.upsidePercent}% upside` : ''}. Challenge what could be overly optimistic and suggest 1 real-world test.`;

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      sessionStorage.setItem(
        'instant_chat_send',
        JSON.stringify({
          text: prompt,
          mode: 'Challenge',
          mentionProjectId: project._id,
        }),
      );
      router.push('/chat');
      return;
    }

    setAuditing(true);
    try {
      const thread = await api.chat.createThread({
        mentionProjectId: project._id,
        mode: 'Challenge',
        initialPrompt: prompt,
      });
      void refreshThreads();
      openCoachDrawer(thread._id);
    } catch {
      openCoachDrawer();
    } finally {
      setAuditing(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left 8 columns: Comparison Line Graph + 5-Dimension 20-Parameter Accordion */}
      <div className="min-w-0 space-y-5 lg:col-span-8">
        <div className="prism-card overflow-hidden rounded-3xl p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-pri">
                Score by dimension
              </h2>
              <p className="mt-0.5 text-xs text-sec">
                Click any pillar point on the curve to jump straight to its
                underlying parameters below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[12.5px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-pri">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--brand-solid)' }}
                />
                Your Idea ({totalPercent}%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-pri">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--verified-solid)' }}
                />
                Verified Only ({verifiedPercent}%)
              </span>
              {benchmarkId !== 'none' && (
                <span className="inline-flex items-center gap-1.5 text-pri">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--text-muted)]" />
                  {SCORE_BENCHMARKS[benchmarkId].name} (
                  {SCORE_BENCHMARKS[benchmarkId].totalPercent}%)
                </span>
              )}
            </div>
          </div>

          <ScoreComparisonChart
            dimensions={dimensions}
            totalPercent={totalPercent}
            verifiedPercent={verifiedPercent}
            benchmarkId={benchmarkId}
            onSelectDimension={handleSelectDimensionFromChart}
          />

          <div className="mt-4 flex flex-col gap-2.5 border-t border-def pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] font-medium text-sec">
              Compare with a well-known startup
            </span>
            <SegmentedControl
              value={benchmarkId}
              onChange={(v) =>
                setBenchmarkId(v as 'none' | 'airbnb' | 'uber' | 'canva')
              }
              className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto"
              options={BENCHMARK_OPTIONS}
            />
          </div>
        </div>

        {/* 5 Dimensions × 20 Parameters Accordion */}
        <div className="space-y-3">
          {dimensions.map((dim) => {
            const isOpen = !!expandedDims[dim.key];
            const unverifiedCount = dim.params.filter(
              (p: any) => !p.verified && p.score > 0,
            ).length;

            return (
              <div
                key={dim.key}
                id={`score-dim-${dim.key}`}
                className="prism-card overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => toggleDim(dim.key)}
                  className="flex w-full items-start justify-between gap-2.5 px-3.5 py-3.5 text-left transition hover:bg-white/[0.02] sm:items-center sm:gap-3 sm:px-5 sm:py-4"
                >
                  <div className="flex min-w-0 items-start gap-2.5 sm:items-center sm:gap-3">
                    {isOpen ? (
                      <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-mut sm:mt-0" />
                    ) : (
                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-mut sm:mt-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h3 className="text-[13.5px] font-semibold leading-snug text-pri sm:text-sm">
                          {dim.name}
                        </h3>
                        {unverifiedCount > 0 && (
                          <span className="pill-unverified rounded-full px-2 py-0.5 text-[11.5px] font-semibold sm:text-[12px]">
                            {unverifiedCount} unverified
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-sec">
                        {dim.objective}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pt-0.5 text-right sm:pt-0">
                    <span className="tabular-nums whitespace-nowrap text-xs font-bold text-pri sm:text-sm">
                      {dim.score} / {dim.max} pts
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="divide-y divide-[var(--border)] border-t border-def px-5 py-2">
                    {dim.params.map((p: any) => {
                      const isLow = p.score <= 2;
                      const isSaving = savingParam === `${dim.key}:${p.id}`;
                      return (
                        <div
                          key={p.id}
                          className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-pri">
                                {p.label}
                              </span>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() =>
                                  handleUpdateScore(
                                    dim.key,
                                    p.id,
                                    p.label,
                                    p.max,
                                    p.score,
                                    !p.verified,
                                  )
                                }
                                title="Toggle Verified vs Self-Assessed provenance"
                                className={`rounded-full px-2 py-0.5 text-[12px] font-medium transition ${
                                  p.verified
                                    ? 'pill-verified'
                                    : 'border border-dashed border-[var(--border-specular)] text-mut hover:text-sec'
                                }`}
                              >
                                {p.verified ? 'Verified' : 'Self-assessed'}
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex flex-wrap items-center gap-1">
                              {Array.from(
                                { length: p.max + 1 },
                                (_, num) => num,
                              ).map((num) => {
                                const isSelected = p.score === num;
                                const activeClass = isSelected
                                  ? p.verified
                                    ? 'active-verified'
                                    : 'active-claimed'
                                  : '';
                                return (
                                  <button
                                    key={num}
                                    type="button"
                                    aria-pressed={isSelected}
                                    disabled={isSaving}
                                    onClick={() =>
                                      handleUpdateScore(
                                        dim.key,
                                        p.id,
                                        p.label,
                                        p.max,
                                        num,
                                      )
                                    }
                                    className={`score-pill tabular-nums ${activeClass}`}
                                  >
                                    {num}
                                  </button>
                                );
                              })}
                            </div>

                            {isLow && (
                              <button
                                type="button"
                                disabled={creatingRisk === p.label}
                                onClick={() =>
                                  handleTurnIntoRisk(
                                    dim.key,
                                    p.label,
                                    p.score,
                                    p.max,
                                  )
                                }
                                className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold"
                              >
                                <Plus className="h-3 w-3" />
                                <span>Risk</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 4 columns: Sticky Verdict Ring + 5-Pillar Bars + Highest-Leverage Booster */}
      <div className="min-w-0 space-y-5 lg:col-span-4">
        <div className="lg:sticky lg:top-20 space-y-5">
          {/* Score Ring Card */}
          <div className="prism-card rounded-3xl p-6">
            <div className="flex items-center gap-4">
              <div className="relative flex shrink-0 items-center justify-center">
                <ScoreRingSvg scorePercent={totalPercent} size={92} />
                <div className="absolute flex flex-col items-center">
                  <span className="tabular-nums text-2xl font-bold leading-none text-pri">
                    {totalPercent}%
                  </span>
                  <span className="mt-0.5 text-[12px] font-semibold text-mut">
                    of 100%
                  </span>
                </div>
              </div>
              <div className="min-w-0">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${verdict.pill}`}
                >
                  {verdict.label}
                </span>
                <p className="tabular-nums mt-2 text-xs font-semibold text-pri">
                  {verifiedPercent}% verified · {selfAssessedPercent}% self-assessed
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-sec">
                  {verdict.advice}
                </p>
              </div>
            </div>

            {/* Verified vs Self-Assessed stacked bar (tallies to 100%) */}
            <div className="mt-5">
              <div className="subtle-bg flex h-2 w-full overflow-hidden rounded-full">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${verifiedPercent}%`,
                    backgroundColor: 'var(--verified-solid)',
                  }}
                />
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${selfAssessedPercent}%`,
                    backgroundColor: 'var(--unverified-solid)',
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] font-semibold text-mut">
                <span>{verifiedPercent}% Real-World Proof</span>
                <span>{100 - totalPercent}% Remaining Headroom</span>
              </div>
            </div>

            {/* 5 Clickable Pillar Bars */}
            <div className="mt-5 space-y-3 border-t border-def pt-4">
              {dimensions.map((dim) => (
                <button
                  key={dim.key}
                  type="button"
                  onClick={() => handleSelectDimensionFromChart(dim.key)}
                  className="block w-full text-left transition hover:opacity-85"
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-pri">{dim.short}</span>
                    <span className="tabular-nums text-[12.5px] font-semibold text-sec">
                      {dim.score} / {dim.max} pts
                    </span>
                  </div>
                  <div className="subtle-bg relative h-1.5 w-full overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${dim.percent}%`,
                        backgroundColor: 'var(--brand-solid)',
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Highest-Leverage Booster */}
          {bestBooster && (
            <div className="prism-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-sec">
                  <TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--verified-solid)' }} />
                  Biggest quick win
                </span>
                <span className="pill-verified tabular-nums rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold">
                  +{bestBooster.upsidePercent} pts
                </span>
              </div>

              <p className="mt-2.5 text-sm font-semibold text-pri">
                {bestBooster.paramLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-sec">
                Currently {bestBooster.currentScore} / {bestBooster.maxScore} pts in{' '}
                <strong className="text-pri">{bestBooster.dimShort}</strong>.
                Real-world proof here increases your overall validation score immediately.
              </p>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={creatingRisk === bestBooster.paramLabel}
                  onClick={() =>
                    handleTurnIntoRisk(
                      bestBooster.dimKey,
                      bestBooster.paramLabel,
                      bestBooster.currentScore,
                      bestBooster.maxScore,
                    )
                  }
                  className="btn-brand flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {creatingRisk === bestBooster.paramLabel
                      ? 'Creating Hypothesis...'
                      : 'Turn into Risk Hypothesis'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={auditing}
                  onClick={handleAskCoachAudit}
                  className="btn-ghost flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>
                    {auditing ? 'Opening AI Coach...' : 'Ask Coach to Audit Score'}
                  </span>
                </button>

                <div className="mt-1 flex items-center justify-between gap-2 border-t border-def pt-3">
                  <button
                    type="button"
                    onClick={() => openQuickLog()}
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold transition hover:opacity-80"
                    style={{ color: 'var(--verified-fg)' }}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Log Real Proof Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab('hypotheses')}
                    className="text-[12.5px] font-semibold text-sec transition hover:text-pri"
                  >
                    Open Risk Matrix →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
