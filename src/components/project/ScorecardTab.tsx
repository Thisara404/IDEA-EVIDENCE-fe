'use client';

import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  ListFilter,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { api, HypothesisDimension } from '../../lib/api';
import {
  BenchmarkSpec,
  isNonItCategory,
  IT_BENCHMARKS,
  NON_IT_BENCHMARKS,
} from '../../lib/benchmarks';
import { getVerdict, ScoreRingSvg } from '../../lib/score-utils';
import { useToast } from '../ui/ToastProvider';
import { BenchmarkPickerModal } from './BenchmarkPickerModal';
import { CustomBenchmarkModal } from './CustomBenchmarkModal';
import { ScoreComparisonChart } from './ScoreComparisonChart';

interface ScorecardTabProps {
  project: any;
  brief?: any;
  scorecard: any;
  hypotheses: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

function mapScorecardDimToHypDim(dimKey: string): HypothesisDimension {
  if (dimKey === 'monetization') return 'viability';
  if (dimKey === 'founder') return 'feasibility';
  return 'desirability';
}

export function ScorecardTab({
  project,
  brief,
  scorecard,
  onRefresh,
  onSelectTab,
}: ScorecardTabProps) {
  const { showToast } = useToast();
  const router = useRouter();
  const { openCoachDrawer, openQuickLog, refreshProjects, refreshThreads } =
    useAppShell();

  const defaultIsNonIt = isNonItCategory(project?.category);
  const fallbackList = useMemo(
    () =>
      defaultIsNonIt
        ? [...NON_IT_BENCHMARKS, ...IT_BENCHMARKS]
        : [...IT_BENCHMARKS, ...NON_IT_BENCHMARKS],
    [defaultIsNonIt],
  );
  const [localScorecard, setLocalScorecard] = useState<any>(scorecard);
  const [allPlatformBenchmarks, setAllPlatformBenchmarks] =
    useState<BenchmarkSpec[]>(fallbackList);
  const [recommendedBenchmarks, setRecommendedBenchmarks] = useState<
    BenchmarkSpec[]
  >(defaultIsNonIt ? NON_IT_BENCHMARKS : IT_BENCHMARKS);
  const [inferredGroup, setInferredGroup] = useState<'it' | 'non_it'>(
    defaultIsNonIt ? 'non_it' : 'it',
  );
  const [inferredSectors, setInferredSectors] = useState<string[]>([]);
  const [benchmarkId, setBenchmarkId] = useState<string>(
    defaultIsNonIt ? NON_IT_BENCHMARKS[0].id : IT_BENCHMARKS[0].id,
  );
  const userPickedBenchmarkRef = useRef(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customBenchmarks, setCustomBenchmarks] = useState<BenchmarkSpec[]>([]);
  const [customModalOpen, setCustomModalOpen] = useState(false);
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

  useEffect(() => {
    userPickedBenchmarkRef.current = false;
  }, [project?._id]);

  const briefFingerprint = `${brief?.problemStatement || ''}|${brief?.targetAudience || ''}|${brief?.revenueHypothesis || ''}|${brief?.valueProposition || ''}`;

  useEffect(() => {
    let active = true;
    const applyFallbackList = (list: BenchmarkSpec[]) => {
      const nonIt = isNonItCategory(project?.category);
      const grp: 'it' | 'non_it' = nonIt ? 'non_it' : 'it';
      const sameGroup = list.filter((b) => b.group === grp);
      const recs = (sameGroup.length > 0 ? sameGroup : list).slice(0, 4);
      setAllPlatformBenchmarks(list);
      setRecommendedBenchmarks(recs);
      setInferredGroup(grp);
      if (!userPickedBenchmarkRef.current && recs[0]?.id) {
        setBenchmarkId(recs[0].id);
      }
    };

    if (project?._id) {
      api.methodology
        .getMatchedBenchmarks(project._id)
        .then((res) => {
          if (!active) return;
          if (Array.isArray(res?.allRanked) && res.allRanked.length > 0) {
            setAllPlatformBenchmarks(res.allRanked);
            const recs =
              Array.isArray(res.recommended) && res.recommended.length > 0
                ? res.recommended
                : res.allRanked.slice(0, 4);
            setRecommendedBenchmarks(recs);
            if (res.projectGroup === 'it' || res.projectGroup === 'non_it') {
              setInferredGroup(res.projectGroup);
            }
            if (Array.isArray(res.inferredSectors)) {
              setInferredSectors(res.inferredSectors);
            }
            if (!userPickedBenchmarkRef.current && recs[0]?.id) {
              setBenchmarkId(recs[0].id);
            }
          }
        })
        .catch(() => {
          api.methodology
            .listBenchmarks()
            .then((list) => {
              if (!active || !Array.isArray(list) || list.length === 0) return;
              applyFallbackList(list);
            })
            .catch(() => {
              // keep built-in fallback presets
            });
        });
    }

    return () => {
      active = false;
    };
  }, [
    project?._id,
    project?.category,
    project?.stage,
    project?.title,
    briefFingerprint,
  ]);

  useEffect(() => {
    if (!project?._id) return;
    const serverItems: BenchmarkSpec[] = Array.isArray(project?.customBenchmarks)
      ? project.customBenchmarks
      : [];
    let localItems: BenchmarkSpec[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(
          `idea_evidence_custom_benchmarks_${project._id}`,
        );
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localItems = parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    const mergedMap = new Map<string, BenchmarkSpec>();
    for (const item of [...localItems, ...serverItems]) {
      if (item?.id && item?.name) mergedMap.set(item.id, item);
    }
    setCustomBenchmarks(Array.from(mergedMap.values()));
  }, [project?._id, project?.customBenchmarks]);

  const activeBenchmark: BenchmarkSpec | null = useMemo(() => {
    if (benchmarkId === 'none') return null;
    return (
      [...allPlatformBenchmarks, ...customBenchmarks].find(
        (b) => b.id === benchmarkId,
      ) || null
    );
  }, [benchmarkId, allPlatformBenchmarks, customBenchmarks]);

  const extraSelectedPlatformBenchmark = useMemo(() => {
    if (
      !activeBenchmark ||
      activeBenchmark.group === 'custom' ||
      recommendedBenchmarks.some((r) => r.id === activeBenchmark.id)
    ) {
      return null;
    }
    return activeBenchmark;
  }, [activeBenchmark, recommendedBenchmarks]);

  const selectBenchmark = (id: string) => {
    userPickedBenchmarkRef.current = true;
    setBenchmarkId(id);
  };

  const persistCustomBenchmarks = async (nextList: BenchmarkSpec[]) => {
    setCustomBenchmarks(nextList);
    if (typeof window !== 'undefined' && project?._id) {
      try {
        localStorage.setItem(
          `idea_evidence_custom_benchmarks_${project._id}`,
          JSON.stringify(nextList),
        );
      } catch {
        // ignore storage errors
      }
    }
    if (project?._id) {
      try {
        await api.projects.update(project._id, { customBenchmarks: nextList });
      } catch {
        // keep local cache even if offline
      }
    }
  };

  const handleSaveCustomBenchmarks = async (items: BenchmarkSpec[]) => {
    const nextList = [...customBenchmarks, ...items].slice(0, 25);
    await persistCustomBenchmarks(nextList);
    if (items[0]?.id) {
      selectBenchmark(items[0].id);
    }
    showToast(
      items.length > 1
        ? `Added ${items.length} custom comparisons`
        : `Added "${items[0]?.name}" to comparison chart`,
      'verified',
    );
  };

  const handleRemoveCustomBenchmark = async (id: string) => {
    const nextList = customBenchmarks.filter((b) => b.id !== id);
    await persistCustomBenchmarks(nextList);
    if (benchmarkId === id) {
      setBenchmarkId(recommendedBenchmarks[0]?.id || 'none');
    }
    showToast('Removed custom comparison', 'brand');
  };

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
    const benchNote = activeBenchmark
      ? ` I am comparing against ${activeBenchmark.name} (${activeBenchmark.totalPercent}%).`
      : '';
    const prompt = `Audit my ${totalPercent}% validation score (${verifiedPercent}% verified, ${selfAssessedPercent}% self-assessed). My weakest pillar is ${weakestText}${bestBooster ? ` and "${bestBooster.paramLabel}" has +${bestBooster.upsidePercent}% upside` : ''}.${benchNote} Compare against my closest matched benchmarks, challenge what could be overly optimistic, and suggest 1 real-world test.`;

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
              {activeBenchmark && (
                <span className="inline-flex items-center gap-1.5 text-pri">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--text-muted)]" />
                  {activeBenchmark.name} ({activeBenchmark.totalPercent}%)
                </span>
              )}
            </div>
          </div>

          <ScoreComparisonChart
            dimensions={dimensions}
            totalPercent={totalPercent}
            verifiedPercent={verifiedPercent}
            benchmarkId={benchmarkId}
            activeBenchmark={activeBenchmark}
            onSelectDimension={handleSelectDimensionFromChart}
          />

          <div className="mt-4 space-y-3 border-t border-def pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-medium text-sec">
                  Compare with:
                </span>
                <span className="pill-brand inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" />
                  <span>
                    Auto-matched ·{' '}
                    {inferredSectors[0] ||
                      (inferredGroup === 'non_it' ? 'Non-IT / Local' : 'IT / Tech')}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <ListFilter className="h-3.5 w-3.5" />
                  <span>Browse All ({allPlatformBenchmarks.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(true)}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Comparison</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectBenchmark('none')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  benchmarkId === 'none' ? 'pill-brand' : 'pill-neutral hover:text-pri'
                }`}
              >
                Your Idea Only
              </button>

              {recommendedBenchmarks.map((item, idx) => {
                const isSelected = benchmarkId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectBenchmark(item.id)}
                    title={
                      item.matchReasons?.length
                        ? `${item.matchScore ?? ''}% match: ${item.matchReasons.join(' · ')}`
                        : item.notes || item.categoryTag
                    }
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      isSelected ? 'pill-brand' : 'pill-neutral hover:text-pri'
                    }`}
                  >
                    {idx === 0 && <Sparkles className="h-3 w-3 shrink-0" />}
                    <span>
                      vs {item.name.split(' (')[0]} ({item.totalPercent}%)
                    </span>
                  </button>
                );
              })}

              {extraSelectedPlatformBenchmark && (
                <button
                  type="button"
                  onClick={() =>
                    selectBenchmark(extraSelectedPlatformBenchmark.id)
                  }
                  className="pill-brand inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <span>
                    vs {extraSelectedPlatformBenchmark.name.split(' (')[0]} (
                    {extraSelectedPlatformBenchmark.totalPercent}%)
                  </span>
                </button>
              )}

              {customBenchmarks.map((item) => {
                const isSelected = benchmarkId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`inline-flex items-center gap-1 rounded-xl pl-3 pr-1.5 py-1 text-xs font-semibold transition ${
                      isSelected ? 'pill-brand' : 'pill-neutral'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectBenchmark(item.id)}
                      title={item.notes || item.categoryTag || 'Custom comparison'}
                      className="hover:underline"
                    >
                      vs {item.name} ({item.totalPercent}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveCustomBenchmark(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-full p-0.5 opacity-70 transition hover:bg-black/10 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {activeBenchmark && (
              <div className="subtle-bg space-y-1.5 rounded-2xl border border-def/70 px-3.5 py-2.5 text-[11.5px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong className="text-sec">{activeBenchmark.name}</strong>
                  {activeBenchmark.categoryTag && (
                    <span className="pill-neutral rounded-full px-2 py-0.5 text-[10px]">
                      {activeBenchmark.categoryTag}
                    </span>
                  )}
                  {typeof activeBenchmark.matchScore === 'number' && (
                    <span className="pill-verified rounded-full px-2 py-0.5 text-[10px] font-semibold">
                      {activeBenchmark.matchScore}% idea match
                    </span>
                  )}
                </div>
                {activeBenchmark.matchReasons &&
                  activeBenchmark.matchReasons.length > 0 && (
                    <p className="text-[11px] text-mut">
                      Why matched: {activeBenchmark.matchReasons.join(' · ')}
                    </p>
                  )}
                {activeBenchmark.notes && (
                  <p className="text-sec">{activeBenchmark.notes}</p>
                )}
                {activeBenchmark.sources &&
                  activeBenchmark.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="text-[10.5px] font-semibold text-mut">
                        Sources:
                      </span>
                      {activeBenchmark.sources.slice(0, 3).map((url, idx) => {
                        let label = `Source ${idx + 1}`;
                        try {
                          label = new URL(url).hostname.replace(/^www\./, '');
                        } catch {
                          // fallback label
                        }
                        return (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[var(--brand-soft-fg)] hover:underline"
                          >
                            <span>{label}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        );
                      })}
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>

        <BenchmarkPickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          allBenchmarks={allPlatformBenchmarks}
          recommendedIds={recommendedBenchmarks.map((r) => r.id)}
          selectedId={benchmarkId}
          defaultGroup={inferredGroup}
          inferredSectors={inferredSectors}
          onSelect={(bench) => selectBenchmark(bench.id)}
        />

        <CustomBenchmarkModal
          open={customModalOpen}
          onClose={() => setCustomModalOpen(false)}
          onSaveBenchmarks={handleSaveCustomBenchmarks}
        />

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
