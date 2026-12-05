'use client';

import { ArrowRight, ChevronDown, Compass, MessageSquare, Save } from 'lucide-react';
import React, { useState } from 'react';
import { api, BusinessCategory, DevelopmentStage } from '../../lib/api';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';

interface OverviewTabProps {
  project: any;
  brief: any;
  dashboard: any;
  onSelectTab: (tab: string) => void;
  onRefresh: () => Promise<void>;
}

const CATEGORY_OPTIONS = [
  { value: 'software', label: 'Software / SaaS / App' },
  { value: 'physical_product', label: 'Physical Product / Hardware' },
  { value: 'service', label: 'Service / Agency / Consulting' },
  { value: 'marketplace', label: 'Marketplace / Platform' },
  { value: 'retail', label: 'Retail / E-Commerce / Food' },
  { value: 'other', label: 'Other Business Model' },
];

const STAGE_OPTIONS = [
  { value: 'idea', label: 'Raw Idea' },
  { value: 'problem_discovery', label: 'Problem Discovery' },
  { value: 'solution_validation', label: 'Solution Validation' },
  { value: 'mvp_testing', label: 'MVP Testing' },
  { value: 'early_traction', label: 'Early Traction' },
];

export function OverviewTab({
  project,
  brief,
  dashboard,
  onSelectTab,
  onRefresh,
}: OverviewTabProps) {
  const { showToast } = useToast();
  const [rawDescription, setRawDescription] = useState(brief?.rawDescription || '');
  const [problemStatement, setProblemStatement] = useState(
    brief?.problemStatement || '',
  );
  const [targetAudience, setTargetAudience] = useState(brief?.targetAudience || '');
  const [targetMarket, setTargetMarket] = useState(brief?.targetMarket || '');
  const [valueProposition, setValueProposition] = useState(
    brief?.valueProposition || '',
  );
  const [existingAlternatives, setExistingAlternatives] = useState(
    brief?.existingAlternatives || '',
  );
  const [revenueHypothesis, setRevenueHypothesis] = useState(
    brief?.revenueHypothesis || '',
  );
  const [keyConstraints, setKeyConstraints] = useState(brief?.keyConstraints || '');
  const [category, setCategory] = useState<BusinessCategory>(
    project?.category || 'software',
  );
  const [stage, setStage] = useState<DevelopmentStage>(project?.stage || 'idea');
  const [saving, setSaving] = useState(false);

  const summary = dashboard?.progressSummary || {};
  const nextAction = dashboard?.nextRecommendedAction;

  const handleSaveBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        api.projects.update(project._id, { category, stage }),
        api.projects.updateBrief(project._id, {
          rawDescription,
          problemStatement,
          targetAudience,
          targetMarket,
          valueProposition,
          existingAlternatives,
          revenueHypothesis,
          keyConstraints,
        }),
      ]);
      await onRefresh();
      showToast(
        `Idea Brief saved (v${(brief?.version || 1) + 1})`,
        'verified',
      );
    } catch (err: any) {
      showToast(err.message || 'Could not save Idea Brief', 'risk');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {nextAction && (
        <div className="prism-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="btn-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span
                className="text-[13px] font-medium"
                style={{ color: 'var(--brand-soft-fg)' }}
              >
                Next step · {nextAction.stepNumber} of 8
              </span>
              <h3 className="text-[16px] font-semibold text-pri">
                {nextAction.title}
              </h3>
              <p className="mt-0.5 line-clamp-2 text-[14px] text-sec">
                {nextAction.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab(nextAction.tab)}
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-4 text-[13.5px]"
          >
            <span>Open step</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="prism-card rounded-2xl p-4">
          <span className="text-xs font-medium text-mut">
            Identified Hypotheses
          </span>
          <p className="tabular-nums mt-1 text-2xl font-bold text-pri">
            {summary.totalHypotheses || 0}
          </p>
          <p className="mt-1 text-xs text-sec">
            {summary.statusCounts?.supported || 0} supported ·{' '}
            {summary.statusCounts?.contradicted || 0} contradicted
          </p>
        </div>

        <div className="prism-card rounded-2xl p-4">
          <span className="text-xs font-medium text-mut">
            Unresolved Critical Risks
          </span>
          <p
            className="tabular-nums mt-1 text-2xl font-bold"
            style={{
              color:
                (summary.unresolvedCriticalRisksCount || 0) > 0
                  ? 'var(--unverified-fg)'
                  : 'var(--verified-fg)',
            }}
          >
            {summary.unresolvedCriticalRisksCount || 0}
          </p>
          <p className="mt-1 text-xs text-sec">
            High Impact × High Uncertainty
          </p>
        </div>

        <div className="prism-card rounded-2xl p-4">
          <span className="text-xs font-medium text-mut">
            Experiments Completed
          </span>
          <p className="tabular-nums mt-1 text-2xl font-bold text-pri">
            {summary.completedExperiments || 0} / {summary.totalExperiments || 0}
          </p>
          <p className="mt-1 text-xs text-sec">
            {summary.inProgressExperiments || 0} currently active
          </p>
        </div>

        <div className="prism-card rounded-2xl p-4">
          <span className="text-xs font-medium text-mut">
            Verified Real-World Proof
          </span>
          <p
            className="tabular-nums mt-1 text-2xl font-bold"
            style={{ color: 'var(--verified-fg)' }}
          >
            {summary.verifiedEvidenceCount || 0}
          </p>
          <p className="mt-1 text-xs text-sec">
            +{summary.unverifiedEvidenceCount || 0} unverified notes
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSaveBrief}
        className="prism-card space-y-5 rounded-3xl p-6"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-def pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-pri">
                Structured Idea Brief
              </h2>
              <span className="pill-neutral rounded-full px-2.5 py-0.5 text-xs font-semibold">
                v{brief?.version || 1}
              </span>
            </div>
            <p className="text-xs text-sec">
              Clarify the core customer problem before committing to a solution.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('discovery')}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Refine with AI Coach</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Brief'}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Business Model / Category
            </label>
            <PrismSelect
              value={category}
              onChange={(val) => setCategory(val as BusinessCategory)}
              options={CATEGORY_OPTIONS}
              ariaLabel="Business category"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Current Validation Stage
            </label>
            <PrismSelect
              value={stage}
              onChange={(val) => setStage(val as DevelopmentStage)}
              options={STAGE_OPTIONS}
              ariaLabel="Validation stage"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-sec">
            Raw Idea Description
          </label>
          <textarea
            rows={3}
            value={rawDescription}
            onChange={(e) => setRawDescription(e.target.value)}
            className="input-field w-full rounded-2xl px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Customer Problem Statement
            </label>
            <textarea
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Who experiences the frustration, how often, and why does it hurt?"
              className="input-field w-full rounded-2xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Target Customer Segment
            </label>
            <textarea
              rows={3}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Specific early-adopter persona you can reach this week..."
              className="input-field w-full rounded-2xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <details className="disclosure subtle-bg rounded-2xl border border-def p-4" open>
          <summary className="text-[13.5px] font-semibold text-pri">
            <span>Value proposition, alternatives, pricing &amp; constraints</span>
            <ChevronDown className="disclosure-chevron h-4 w-4 shrink-0 text-mut" />
          </summary>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Value Proposition Hypothesis
              </label>
              <textarea
                rows={2}
                value={valueProposition}
                onChange={(e) => setValueProposition(e.target.value)}
                placeholder="Measurable outcome and differentiation over alternatives..."
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Existing Alternatives &amp; Workarounds
              </label>
              <textarea
                rows={2}
                value={existingAlternatives}
                onChange={(e) => setExistingAlternatives(e.target.value)}
                placeholder="Competitors, spreadsheets, manual workarounds, status quo..."
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Target Market &amp; Beachhead
              </label>
              <textarea
                rows={2}
                value={targetMarket}
                onChange={(e) => setTargetMarket(e.target.value)}
                placeholder="Initial beachhead geography or vertical..."
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Revenue &amp; Pricing Hypothesis
              </label>
              <textarea
                rows={2}
                value={revenueHypothesis}
                onChange={(e) => setRevenueHypothesis(e.target.value)}
                placeholder="Who pays, target price point, and billing model..."
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Key Operational, Technical, or Supply Constraints
              </label>
              <textarea
                rows={2}
                value={keyConstraints}
                onChange={(e) => setKeyConstraints(e.target.value)}
                placeholder="Delivery bottlenecks, supplier dependencies, or compliance limits..."
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>
        </details>
      </form>
    </div>
  );
}
