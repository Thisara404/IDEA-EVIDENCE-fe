'use client';

import {
  AlertCircle,
  ClipboardPlus,
  FlaskConical,
  LayoutGrid,
  List,
  Plus,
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
import { useConfirm } from '../ui/ConfirmModal';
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

const DIMENSIONS: HypothesisDimension[] = ['desirability', 'feasibility', 'viability'];

const DIMENSION_INFO: Record<HypothesisDimension, { label: string; question: string }> = {
  desirability: { label: 'Desirability', question: 'Do customers really want this?' },
  feasibility: { label: 'Feasibility', question: 'Can you build and deliver it?' },
  viability: { label: 'Viability', question: 'Will it make enough money?' },
};

const DIMENSION_OPTIONS = DIMENSIONS.map((d) => ({
  value: d,
  label: DIMENSION_INFO[d].label,
  description: DIMENSION_INFO[d].question,
}));

const IMPACT_OPTIONS = [
  { value: 'high', label: 'High', description: 'Fatal to the idea if wrong' },
  { value: 'medium', label: 'Medium', description: 'A major setback if wrong' },
  { value: 'low', label: 'Low', description: 'A minor adjustment if wrong' },
];

const UNCERTAINTY_OPTIONS = [
  { value: 'high', label: 'High', description: 'No evidence yet' },
  { value: 'medium', label: 'Medium', description: 'Some indirect signal' },
  { value: 'low', label: 'Low', description: 'Strong proof already' },
];

const STATUS_OPTIONS = [
  { value: 'untested', label: 'Untested', description: 'No test has run yet', dot: 'var(--unverified-solid)' },
  { value: 'testing', label: 'Testing', description: 'An experiment is running', dot: 'var(--brand-solid)' },
  { value: 'supported', label: 'Supported', description: 'Needs verified evidence', dot: 'var(--verified-solid)' },
  { value: 'contradicted', label: 'Contradicted', description: 'Evidence says it is wrong', dot: 'var(--risk-solid)' },
  { value: 'inconclusive', label: 'Inconclusive', description: 'Mixed or weak signal', dot: 'var(--text-muted)' },
];

function riskTone(score: number, status: string) {
  if (status === 'supported') {
    return { label: 'Backed by evidence', color: 'var(--verified-fg)', badge: 'pill-verified' };
  }
  if (status === 'contradicted') {
    return { label: 'Contradicted — rethink', color: 'var(--risk-fg)', badge: 'pill-risk' };
  }
  if (score >= 6) return { label: 'High risk · test first', color: 'var(--risk-fg)', badge: 'pill-risk' };
  if (score >= 3) return { label: 'Medium risk', color: 'var(--unverified-fg)', badge: 'pill-unverified' };
  return { label: 'Low risk', color: 'var(--text-secondary)', badge: 'pill-neutral' };
}

const levelToScore = (level?: string): 1 | 2 | 3 => {
  if (level === 'high') return 3;
  if (level === 'medium') return 2;
  return 1;
};

export function HypothesesRisksTab({
  project,
  hypotheses,
  onRefresh,
  onSelectTab,
}: HypothesesRisksTabProps) {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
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
      showToast('Hypothesis added', 'verified');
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
        const label = STATUS_OPTIONS.find((s) => s.value === patch.status)?.label;
        showToast(`Marked as ${label?.toLowerCase() || patch.status}`, 'brand');
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to update hypothesis';
      setError(msg);
      showToast(msg, 'risk');
    }
  };

  const handleDelete = async (hyp: any) => {
    const ok = await confirm({
      title: 'Delete this hypothesis?',
      message: `"${hyp.statement}" will be removed from your risk list.`,
      confirmLabel: 'Delete',
      tone: 'risk',
    });
    if (!ok) return;
    await api.hypotheses.delete(project._id, hyp._id);
    await onRefresh();
    showToast('Hypothesis deleted', 'unverified');
  };

  const countFor = (dim: 'all' | HypothesisDimension) =>
    dim === 'all' ? hypotheses.length : hypotheses.filter((h) => h.dimension === dim).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold text-pri">Hypotheses &amp; risks</h2>
          <p className="mt-1 text-[14.5px] leading-relaxed text-sec">
            Riskiest first. A hypothesis only counts as supported once verified,
            real-world evidence backs it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={viewMode}
            onChange={(v) => setViewMode(v as 'list' | 'matrix')}
            options={[
              { value: 'list', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
              { value: 'matrix', label: 'Matrix', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            ]}
          />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px]"
          >
            <Plus className="h-4 w-4" />
            Add hypothesis
          </button>
        </div>
      </div>

      {/* Dimension filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg-track scroll-none max-w-full flex-nowrap overflow-x-auto" role="tablist" aria-label="Filter by dimension">
          {(['all', ...DIMENSIONS] as const).map((dim) => {
            const active = dimFilter === dim;
            return (
              <button
                key={dim}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDimFilter(dim)}
                title={dim === 'all' ? undefined : DIMENSION_INFO[dim].question}
                className={`seg-btn ${active ? 'seg-btn-active' : ''}`}
              >
                {dim === 'all' ? 'All' : DIMENSION_INFO[dim].label}
                <span className="tabular-nums text-mut">{countFor(dim)}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[13px] text-mut">Sorted by risk = impact × uncertainty</span>
      </div>

      {error && (
        <div className="pill-risk flex items-start gap-2.5 rounded-xl px-4 py-3 text-[13.5px] font-medium">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {viewMode === 'matrix' ? (
        <RiskMatrix hypotheses={filteredHypotheses} onOpen={(id) => openQuickLog(id)} />
      ) : filteredHypotheses.length === 0 ? (
        <div className="prism-card rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-pri">
            {hypotheses.length === 0 ? 'No hypotheses yet' : 'Nothing in this dimension'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-sec">
            {hypotheses.length === 0
              ? 'Write down the beliefs your idea depends on, then test the riskiest one first.'
              : 'Pick another dimension, or add a hypothesis here.'}
          </p>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-ghost mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-medium"
          >
            <Plus className="h-4 w-4" />
            Add hypothesis
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHypotheses.map((hyp, idx) => {
            const ev = hyp.evidenceSummary || {};
            const verified = ev.verifiedCount || 0;
            const unverified = ev.unverifiedCount || 0;
            const tone = riskTone(hyp.riskScore, hyp.status);
            const dim = DIMENSION_INFO[hyp.dimension as HypothesisDimension];
            return (
              <article key={hyp._id} className="prism-card overflow-hidden rounded-2xl">
                <div className="flex gap-4 px-5 pb-4 pt-5 sm:px-6">
                  <div
                    className={`tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${tone.badge}`}
                    title={`Risk score ${hyp.riskScore} of 9 (impact × uncertainty)`}
                  >
                    {idx + 1}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-2 pt-1 text-[13px]">
                        <span className="font-medium text-sec" title={dim?.question}>
                          {dim?.label || hyp.dimension}
                        </span>
                        <span className="text-mut" aria-hidden>·</span>
                        <span className="font-medium" style={{ color: tone.color }}>
                          {tone.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(hyp)}
                        className="-mr-1.5 -mt-0.5 rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
                        title="Delete hypothesis"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-1 text-[16.5px] font-medium leading-relaxed text-pri">
                      {hyp.statement}
                    </p>

                    <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[12.5px] font-medium text-mut">How to test</p>
                        <p className="mt-0.5 text-[14px] leading-relaxed text-sec">
                          {hyp.recommendedTestMethod || (
                            <span className="text-mut">Not planned yet</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[12.5px] font-medium text-mut">Passes if</p>
                        <p className="mt-0.5 text-[14px] leading-relaxed text-sec">
                          {hyp.successCriterion || (
                            <span className="text-mut">Set a pass mark before you test</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-def px-5 py-3 sm:pl-[76px] sm:pr-6">
                  <PrismSelect
                    variant="chip"
                    prefix="Impact"
                    value={hyp.impact}
                    onChange={(val) => handleUpdateField(hyp._id, { impact: val as RiskLevel })}
                    options={IMPACT_OPTIONS}
                    menuMinWidth={220}
                    ariaLabel="Impact if wrong"
                  />
                  <PrismSelect
                    variant="chip"
                    prefix="Uncertainty"
                    value={hyp.uncertainty}
                    onChange={(val) => handleUpdateField(hyp._id, { uncertainty: val as RiskLevel })}
                    options={UNCERTAINTY_OPTIONS}
                    menuMinWidth={220}
                    ariaLabel="Uncertainty"
                  />
                  <PrismSelect
                    variant="chip"
                    value={hyp.status}
                    onChange={(val) => handleUpdateField(hyp._id, { status: val as HypothesisStatus })}
                    options={STATUS_OPTIONS}
                    menuMinWidth={230}
                    ariaLabel="Hypothesis status"
                  />

                  <span className="ml-auto text-[13px] text-mut">
                    {verified + unverified === 0 ? (
                      'No evidence yet'
                    ) : (
                      <>
                        <span style={{ color: 'var(--verified-fg)' }} className="font-medium">
                          {verified} verified
                        </span>
                        {' · '}
                        {unverified} self-reported
                      </>
                    )}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openQuickLog(hyp._id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-sec transition hover:bg-[var(--bg-hover)] hover:text-pri"
                    >
                      <ClipboardPlus className="h-4 w-4" />
                      Log evidence
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTab('experiments')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-sec transition hover:bg-[var(--bg-hover)] hover:text-pri"
                    >
                      <FlaskConical className="h-4 w-4" />
                      Plan a test
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Add a hypothesis"
        subtitle="A belief your idea depends on, written so it can be proven wrong."
      >
        <form onSubmit={handleAddHypothesis} className="space-y-5">
          <Field label="Hypothesis" required>
            <textarea
              rows={3}
              required
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="e.g. Solo contractors will pay $29/month for voice-to-quote."
              className="input-field w-full rounded-[9px] px-3 py-2.5 text-[14px] leading-relaxed"
            />
          </Field>

          <Field label="Dimension">
            <PrismSelect
              value={dimension}
              onChange={(val) => setDimension(val as HypothesisDimension)}
              options={DIMENSION_OPTIONS}
              ariaLabel="Dimension"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Impact if wrong">
              <PrismSelect
                value={impact}
                onChange={(val) => setImpact(val as RiskLevel)}
                options={IMPACT_OPTIONS}
                ariaLabel="Impact if wrong"
              />
            </Field>
            <Field label="Uncertainty today">
              <PrismSelect
                value={uncertainty}
                onChange={(val) => setUncertainty(val as RiskLevel)}
                options={UNCERTAINTY_OPTIONS}
                ariaLabel="Uncertainty today"
              />
            </Field>
          </div>

          <Field label="How you'll test it">
            <input
              type="text"
              value={recommendedTestMethod}
              onChange={(e) => setRecommendedTestMethod(e.target.value)}
              placeholder="e.g. Pricing interviews plus a pre-order page"
              className="input-field h-[38px] w-full rounded-[9px] px-3 text-[14px]"
            />
          </Field>

          <Field label="It passes if">
            <input
              type="text"
              value={successCriterion}
              onChange={(e) => setSuccessCriterion(e.target.value)}
              placeholder="e.g. At least 7 of 10 say they already pay for a workaround"
              className="input-field h-[38px] w-full rounded-[9px] px-3 text-[14px]"
            />
          </Field>

          <div className="flex justify-end gap-2 border-t border-def pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn-ghost h-9 rounded-lg px-4 text-[13.5px] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding}
              className="btn-brand inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[13.5px]"
            >
              {adding ? 'Adding…' : 'Add hypothesis'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium text-sec">
        {label}
        {required && <span className="text-mut"> *</span>}
      </label>
      {children}
    </div>
  );
}

function RiskMatrix({
  hypotheses,
  onOpen,
}: {
  hypotheses: any[];
  onOpen: (id: string) => void;
}) {
  const cols = [
    { val: 1, label: 'Low impact' },
    { val: 2, label: 'Medium impact' },
    { val: 3, label: 'High impact' },
  ];
  const rows = [
    { val: 3, label: 'High uncertainty' },
    { val: 2, label: 'Medium uncertainty' },
    { val: 1, label: 'Low uncertainty' },
  ];

  return (
    <div className="prism-card overflow-x-auto rounded-2xl p-5 sm:p-6">
      <p className="mb-4 text-[14px] text-sec">
        The top-right cells are the riskiest. Click a hypothesis to log evidence for it.
      </p>
      <div className="min-w-[640px]">
        <div className="grid grid-cols-[132px_1fr_1fr_1fr] gap-2">
          <div />
          {cols.map((c) => (
            <div key={c.val} className="pb-1 text-center text-[13px] font-medium text-sec">
              {c.label}
            </div>
          ))}

          {rows.map((row) => (
            <React.Fragment key={row.val}>
              <div className="flex items-center justify-end pr-2 text-right text-[13px] font-medium text-sec">
                {row.label}
              </div>
              {cols.map((col) => {
                const score = row.val * col.val;
                const hot = score >= 6;
                const cell = hypotheses.filter(
                  (h) =>
                    levelToScore(h.uncertainty) === row.val &&
                    levelToScore(h.impact) === col.val,
                );
                return (
                  <div
                    key={`${row.val}-${col.val}`}
                    className="flex min-h-[112px] flex-col gap-2 rounded-xl border p-2.5"
                    style={{
                      borderColor: hot ? 'var(--risk-bd)' : 'var(--border-default)',
                      backgroundColor: hot ? 'var(--matrix-hot)' : 'var(--bg-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between text-[12px] font-medium text-mut">
                      <span className="tabular-nums">Risk {score}</span>
                      {hot && <span style={{ color: 'var(--risk-fg)' }}>Test first</span>}
                    </div>
                    {cell.map((hyp) => {
                      const dot =
                        STATUS_OPTIONS.find((s) => s.value === hyp.status)?.dot ||
                        'var(--text-muted)';
                      return (
                        <button
                          key={hyp._id}
                          type="button"
                          onClick={() => onOpen(hyp._id)}
                          title={hyp.statement}
                          className="prism-card prism-card-interactive rounded-lg p-2.5 text-left"
                        >
                          <span className="flex items-center gap-1.5 text-[12px] font-medium text-mut">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />
                            {DIMENSION_INFO[hyp.dimension as HypothesisDimension]?.label || hyp.dimension}
                          </span>
                          <span className="mt-1 line-clamp-2 block text-[13px] font-medium leading-snug text-pri">
                            {hyp.statement}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
