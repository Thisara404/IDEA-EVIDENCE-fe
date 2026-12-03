'use client';

import {
  AlertCircle,
  FlaskConical,
  LayoutGrid,
  List,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import {
  api,
  HypothesisDimension,
  HypothesisStatus,
  RiskLevel,
} from '../../lib/api';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';

interface HypothesesRisksTabProps {
  project: any;
  hypotheses: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

const DIMENSION_INFO: Record<
  HypothesisDimension,
  { label: string; question: string; pillClass: string }
> = {
  desirability: {
    label: 'Desirability (Customer Need)',
    question: 'Do customers urgently want or need this?',
    pillClass: 'pill-brand',
  },
  feasibility: {
    label: 'Feasibility (Delivery & Ops)',
    question: 'Can we realistically build, source, and deliver it?',
    pillClass: 'pill-neutral',
  },
  viability: {
    label: 'Viability (Revenue & Margin)',
    question: 'Will customers pay enough to sustain the business?',
    pillClass: 'pill-verified',
  },
};

const DIMENSION_OPTIONS = [
  { value: 'desirability', label: 'Desirability (Do they want it?)' },
  { value: 'feasibility', label: 'Feasibility (Can we deliver it?)' },
  { value: 'viability', label: 'Viability (Will it make money?)' },
];

const IMPACT_OPTIONS = [
  { value: 'high', label: 'High (Fatal if wrong)' },
  { value: 'medium', label: 'Medium (Major setback)' },
  { value: 'low', label: 'Low (Minor adjustment)' },
];

const UNCERTAINTY_OPTIONS = [
  { value: 'high', label: 'High (Zero evidence yet)' },
  { value: 'medium', label: 'Medium (Some indirect signal)' },
  { value: 'low', label: 'Low (Strong prior proof)' },
];

const STATUS_OPTIONS = [
  { value: 'untested', label: 'Untested', dot: 'var(--unverified-solid)' },
  { value: 'testing', label: 'Testing', dot: 'var(--brand-solid)' },
  {
    value: 'supported',
    label: 'Supported (Verified Proof Required)',
    dot: 'var(--verified-solid)',
  },
  { value: 'contradicted', label: 'Contradicted', dot: 'var(--risk-solid)' },
  { value: 'inconclusive', label: 'Inconclusive', dot: 'var(--text-muted)' },
];

export function HypothesesRisksTab({
  project,
  hypotheses,
  onRefresh,
  onSelectTab,
}: HypothesesRisksTabProps) {
  const { showToast } = useToast();
  const { openQuickLog } = useAppShell();
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');
  const [dimFilter, setDimFilter] = useState<'all' | HypothesisDimension>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statement, setStatement] = useState('');
  const [dimension, setDimension] = useState<HypothesisDimension>('desirability');
  const [impact, setImpact] = useState<RiskLevel>('high');
  const [uncertainty, setUncertainty] = useState<RiskLevel>('high');
  const [recommendedTestMethod, setRecommendedTestMethod] = useState('');
  const [successCriterion, setSuccessCriterion] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const filteredHypotheses = useMemo(() => {
    if (dimFilter === 'all') return hypotheses;
    return hypotheses.filter((h) => h.dimension === dimFilter);
  }, [hypotheses, dimFilter]);

  const levelToScore = (level?: string): 1 | 2 | 3 => {
    if (level === 'high') return 3;
    if (level === 'medium') return 2;
    return 1;
  };

  const handleAddHypothesis = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAdding(true);
    try {
      await api.hypotheses.create(project._id, {
        statement,
        dimension,
        impact,
        uncertainty,
        recommendedTestMethod,
        successCriterion,
        origin: 'founder_created',
      });
      setStatement('');
      setRecommendedTestMethod('');
      setSuccessCriterion('');
      setDrawerOpen(false);
      await onRefresh();
      showToast('Hypothesis added to Risk Matrix', 'verified');
    } catch (err: any) {
      setError(err.message || 'Could not create hypothesis');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateField = async (hypId: string, patch: any) => {
    setError('');
    try {
      await api.hypotheses.update(project._id, hypId, patch);
      await onRefresh();
      if (patch.status) {
        showToast(`Status updated to ${patch.status}`, 'brand');
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to update hypothesis';
      setError(msg);
      showToast(msg, 'risk');
    }
  };

  const handleDelete = async (hypId: string) => {
    await api.hypotheses.delete(project._id, hypId);
    await onRefresh();
    showToast('Hypothesis removed', 'unverified');
  };

  return (
    <div className="space-y-6">
      <div className="prism-card rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-pri">
              Hypotheses &amp; Risk Prioritization
            </h2>
            <p className="mt-1 text-xs text-sec">
              Assumptions sorted by Risk Score (Impact × Uncertainty). Hypotheses
              require verified real-world evidence before they can be marked
              Supported.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={viewMode}
              onChange={(v) => setViewMode(v as 'list' | 'matrix')}
              options={[
                {
                  value: 'list',
                  label: 'List',
                  icon: <List className="h-3.5 w-3.5" />,
                },
                {
                  value: 'matrix',
                  label: '3×3 Matrix',
                  icon: <LayoutGrid className="h-3.5 w-3.5" />,
                },
              ]}
            />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-brand inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Add Hypothesis</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(['desirability', 'feasibility', 'viability'] as HypothesisDimension[]).map(
            (dim) => {
              const info = DIMENSION_INFO[dim];
              const count = hypotheses.filter((h) => h.dimension === dim).length;
              const isSelected = dimFilter === dim;
              return (
                <button
                  key={dim}
                  type="button"
                  onClick={() =>
                    setDimFilter((prev) => (prev === dim ? 'all' : dim))
                  }
                  className="subtle-bg rounded-2xl border p-3.5 text-left transition"
                  style={{
                    borderColor: isSelected
                      ? 'var(--brand-solid)'
                      : 'var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${info.pillClass}`}
                    >
                      {info.label}
                    </span>
                    {isSelected && (
                      <span
                        className="text-[10px] font-bold uppercase"
                        style={{ color: 'var(--brand-soft-fg)' }}
                      >
                        Filtered
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-sec">{info.question}</p>
                  <p className="tabular-nums mt-2 text-xs font-bold text-pri">
                    {count} hypothesis/hypotheses
                  </p>
                </button>
              );
            },
          )}
        </div>
        {dimFilter !== 'all' && (
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-sec">
              Showing {filteredHypotheses.length} of {hypotheses.length}{' '}
              hypotheses in <strong className="text-pri capitalize">{dimFilter}</strong>
            </span>
            <button
              type="button"
              onClick={() => setDimFilter('all')}
              className="font-semibold transition hover:opacity-80"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              Show All Dimensions
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="pill-risk flex items-start gap-2.5 rounded-2xl p-4 text-xs font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {viewMode === 'matrix' ? (
        <div className="prism-card overflow-x-auto rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-pri">
                3×3 Impact × Uncertainty Risk Matrix
              </h3>
              <p className="text-xs text-sec">
                Click any card inside a cell to log real-world evidence for that
                assumption right away.
              </p>
            </div>
            <span className="pill-risk rounded-full px-2.5 py-1 text-[11px] font-semibold">
              Top-right cells = Critical Risk (Score 6–9)
            </span>
          </div>

          <div className="min-w-[660px]">
            <div className="grid grid-cols-[120px_1fr_1fr_1fr] gap-2.5">
              <div />
              {[
                { val: 1, label: 'Low Impact (1)' },
                { val: 2, label: 'Medium Impact (2)' },
                { val: 3, label: 'High Impact (3)' },
              ].map((col) => (
                <div
                  key={col.val}
                  className="py-1 text-center text-[11px] font-bold uppercase tracking-wider text-sec"
                >
                  {col.label}
                </div>
              ))}

              {[
                { val: 3, label: 'High Uncertainty (3)' },
                { val: 2, label: 'Medium Uncertainty (2)' },
                { val: 1, label: 'Low Uncertainty (1)' },
              ].map((row) => (
                <React.Fragment key={row.val}>
                  <div className="flex items-center justify-end pr-2 text-right text-[11px] font-bold text-sec">
                    {row.label}
                  </div>
                  {[1, 2, 3].map((colVal) => {
                    const cellScore = row.val * colVal;
                    const isHot = cellScore >= 6;
                    const cellHyps = filteredHypotheses.filter(
                      (h) =>
                        levelToScore(h.uncertainty) === row.val &&
                        levelToScore(h.impact) === colVal,
                    );
                    return (
                      <div
                        key={`${row.val}-${colVal}`}
                        className="subtle-bg flex min-h-[120px] flex-col gap-2 rounded-2xl border p-2.5"
                        style={
                          isHot
                            ? {
                                borderColor: 'var(--risk-bd)',
                                backgroundColor: 'var(--risk-bg)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-mut">
                          <span>Score {cellScore}/9</span>
                          {isHot && (
                            <span style={{ color: 'var(--risk-fg)' }}>
                              Test First
                            </span>
                          )}
                        </div>
                        {cellHyps.length === 0 ? (
                          <div className="flex flex-1 items-center justify-center text-[11px] text-mut">
                            —
                          </div>
                        ) : (
                          cellHyps.map((hyp) => {
                            const statusOpt = STATUS_OPTIONS.find(
                              (s) => s.value === hyp.status,
                            );
                            return (
                              <button
                                key={hyp._id}
                                type="button"
                                onClick={() => openQuickLog(hyp._id)}
                                className="prism-card rounded-xl p-2.5 text-left transition hover:border-[var(--brand-solid)]"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[10px] font-bold uppercase text-mut">
                                    {hyp.dimension}
                                  </span>
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{
                                      backgroundColor:
                                        statusOpt?.dot || 'var(--text-muted)',
                                    }}
                                  />
                                </div>
                                <p className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug text-pri">
                                  {hyp.statement}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHypotheses.length === 0 ? (
            <div className="prism-card rounded-3xl border-dashed p-10 text-center">
              <p className="text-sm font-semibold text-pri">
                No hypotheses match this view
              </p>
              <p className="mt-1 text-xs text-sec">
                Click &ldquo;Add Hypothesis&rdquo; above or reset dimension
                filters.
              </p>
            </div>
          ) : (
            filteredHypotheses.map((hyp, idx) => {
            const ev = hyp.evidenceSummary || {};
            const isCritical = hyp.riskScore >= 6;
            return (
              <div
                key={hyp._id}
                className="prism-card rounded-2xl p-5"
                style={
                  isCritical && hyp.status !== 'supported'
                    ? { borderColor: 'var(--unverified-bd)' }
                    : undefined
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill-neutral tabular-nums rounded-md px-2 py-0.5 text-[11px] font-bold">
                      Priority #{idx + 1} · Risk {hyp.riskScore}/9
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                        DIMENSION_INFO[hyp.dimension as HypothesisDimension]
                          ?.pillClass || 'pill-neutral'
                      }`}
                    >
                      {hyp.dimension}
                    </span>
                    {isCritical && hyp.status !== 'supported' && (
                      <span className="pill-unverified inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold">
                        <ShieldAlert className="h-3 w-3" />
                        Critical Risk — Test First
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-sec">
                      Verified Proof:{' '}
                      <strong
                        className="tabular-nums"
                        style={{ color: 'var(--verified-fg)' }}
                      >
                        {ev.verifiedCount || 0}
                      </strong>{' '}
                      <span className="text-mut">
                        (Unverified: {ev.unverifiedCount || 0})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(hyp._id)}
                      className="rounded-lg p-1 text-mut transition hover:text-pri"
                      title="Delete Hypothesis"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-base font-bold text-pri">
                  &ldquo;{hyp.statement}&rdquo;
                </p>

                <div className="subtle-bg mt-3 grid gap-3 rounded-xl border border-def p-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-mut">
                      Recommended Test:
                    </span>{' '}
                    <span className="text-pri">
                      {hyp.recommendedTestMethod || 'Not specified'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-mut">
                      Success Criterion:
                    </span>{' '}
                    <span className="text-pri">
                      {hyp.successCriterion || 'Define before testing'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-def pt-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-mut">Impact:</span>
                      <PrismSelect
                        value={hyp.impact}
                        onChange={(val) =>
                          handleUpdateField(hyp._id, {
                            impact: val as RiskLevel,
                          })
                        }
                        options={[
                          { value: 'high', label: 'High' },
                          { value: 'medium', label: 'Medium' },
                          { value: 'low', label: 'Low' },
                        ]}
                        className="w-28"
                        ariaLabel="Impact"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-mut">Uncertainty:</span>
                      <PrismSelect
                        value={hyp.uncertainty}
                        onChange={(val) =>
                          handleUpdateField(hyp._id, {
                            uncertainty: val as RiskLevel,
                          })
                        }
                        options={[
                          { value: 'high', label: 'High' },
                          { value: 'medium', label: 'Medium' },
                          { value: 'low', label: 'Low' },
                        ]}
                        className="w-28"
                        ariaLabel="Uncertainty"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-mut">Status:</span>
                      <PrismSelect
                        value={hyp.status}
                        onChange={(val) =>
                          handleUpdateField(hyp._id, {
                            status: val as HypothesisStatus,
                          })
                        }
                        options={STATUS_OPTIONS}
                        className="w-56"
                        ariaLabel="Hypothesis status"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTab('experiments')}
                    className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>Design Experiment</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
      )}

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Add Testable Hypothesis"
        subtitle="Define an assumption across Desirability, Feasibility, or Viability"
      >
        <form onSubmit={handleAddHypothesis} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Assumption Statement *
            </label>
            <textarea
              rows={3}
              required
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder='e.g., "Solo contractors will pay $29/mo for voice-to-quote CRM."'
              className="input-field w-full rounded-2xl p-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Category
            </label>
            <PrismSelect
              value={dimension}
              onChange={(val) => setDimension(val as HypothesisDimension)}
              options={DIMENSION_OPTIONS}
              ariaLabel="Hypothesis category"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Impact if Incorrect
              </label>
              <PrismSelect
                value={impact}
                onChange={(val) => setImpact(val as RiskLevel)}
                options={IMPACT_OPTIONS}
                ariaLabel="Impact if incorrect"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Current Uncertainty
              </label>
              <PrismSelect
                value={uncertainty}
                onChange={(val) => setUncertainty(val as RiskLevel)}
                options={UNCERTAINTY_OPTIONS}
                ariaLabel="Current uncertainty"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Planned Test Method
            </label>
            <input
              type="text"
              value={recommendedTestMethod}
              onChange={(e) => setRecommendedTestMethod(e.target.value)}
              placeholder="e.g., Pricing interviews + offer test"
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Predetermined Success Criterion
            </label>
            <input
              type="text"
              value={successCriterion}
              onChange={(e) => setSuccessCriterion(e.target.value)}
              placeholder="e.g., >= 7/10 confirm active spend"
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-def pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{adding ? 'Adding...' : 'Save Hypothesis'}</span>
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
