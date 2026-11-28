'use client';

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCheck,
  FlaskConical,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  api,
  BusinessCategory,
  DevelopmentStage,
  ExperienceMode,
} from '../../lib/api';

interface OverviewTabProps {
  project: any;
  brief: any;
  dashboard: any;
  experienceMode: ExperienceMode;
  onSelectTab: (tab: string) => void;
  onRefresh: () => Promise<void>;
}

export function OverviewTab({
  project,
  brief,
  dashboard,
  experienceMode,
  onSelectTab,
  onRefresh,
}: OverviewTabProps) {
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
  const [savedMsg, setSavedMsg] = useState('');

  const summary = dashboard?.progressSummary || {};
  const nextAction = dashboard?.nextRecommendedAction;

  const handleSaveBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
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
      setSavedMsg('Idea Brief saved (Version v' + ((brief?.version || 1) + 1) + ')');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Next Recommended Action Banner (FR-023) */}
      {nextAction && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-indigo-50/40 p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Recommended Next Validation Action · Step {nextAction.stepNumber} of 8
              </span>
              <h3 className="text-base font-bold text-slate-900">
                {nextAction.title}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {nextAction.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab(nextAction.tab)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <span>Go to {nextAction.tab.toUpperCase()}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Learning Progress Metrics (Section 4.7 — No Arbitrary AI Idea Score) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">
            Identified Hypotheses
          </span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {summary.totalHypotheses || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.statusCounts?.supported || 0} supported ·{' '}
            {summary.statusCounts?.contradicted || 0} contradicted
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">
            Unresolved Critical Risks
          </span>
          <p
            className={`mt-1 text-2xl font-extrabold ${
              (summary.unresolvedCriticalRisksCount || 0) > 0
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            {summary.unresolvedCriticalRisksCount || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            High Impact × High Uncertainty unknowns
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">
            Experiments Completed
          </span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {summary.completedExperiments || 0} / {summary.totalExperiments || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.inProgressExperiments || 0} currently active
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">
            Verified Real-World Evidence
          </span>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {summary.verifiedEvidenceCount || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            +{summary.unverifiedEvidenceCount || 0} unverified predictions/notes
          </p>
        </div>
      </div>

      {/* Idea Brief Editor — Adapts to Beginner vs Advanced Mode (Section 4.1, FR-002, BR-06) */}
      <form
        onSubmit={handleSaveBrief}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Structured Idea Brief
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                v{brief?.version || 1}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {experienceMode === 'beginner'
                ? 'Beginner Mode: Answer plain-English questions about the customer problem you want to solve. Switching to Advanced Mode keeps all your answers.'
                : 'Advanced Mode: Edit full structured problem, segment, value proposition, alternatives, revenue, and constraint fields.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('discovery')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Refine with AI Coach</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Brief'}</span>
            </button>
          </div>
        </div>

        {savedMsg && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {savedMsg}
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Business Model / Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BusinessCategory)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="software">Software / SaaS / App</option>
              <option value="physical_product">Physical Product / Hardware</option>
              <option value="service">Service / Agency / Consulting</option>
              <option value="marketplace">Marketplace / Platform</option>
              <option value="retail">Retail / E-Commerce / Food</option>
              <option value="other">Other Business Model</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Current Validation Stage
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as DevelopmentStage)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="idea">Raw Idea</option>
              <option value="problem_discovery">Problem Discovery</option>
              <option value="solution_validation">Solution Validation</option>
              <option value="mvp_testing">MVP Testing</option>
              <option value="early_traction">Early Traction</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700">
            {experienceMode === 'beginner'
              ? '1. Your Idea in Plain Language (What is the core idea?)'
              : 'Raw Idea Description'}
          </label>
          <textarea
            rows={3}
            value={rawDescription}
            onChange={(e) => setRawDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        {experienceMode === 'beginner' ? (
          /* Beginner Guided Questions View (Section 4.1) */
          <div className="mt-5 space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/30 p-5">
            <div>
              <label className="block text-xs font-bold text-slate-800">
                2. What problem are you trying to solve, and why is it painful?
              </label>
              <p className="text-[11px] text-slate-500">
                Tip: Focus on the frustration your customer feels before your product exists.
              </p>
              <textarea
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="e.g., Busy office workers struggle to find healthy lunches that arrive within 30 minutes without paying $15 in delivery fees."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800">
                3. Who experiences this problem most acutely right now?
              </label>
              <p className="text-[11px] text-slate-500">
                Tip: Be specific enough that you could find 10 of these people this week.
              </p>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Downtown office employees working in teams of 15-100 people"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800">
                4. How are they dealing with this problem today (without you)?
              </label>
              <input
                type="text"
                value={existingAlternatives}
                onChange={(e) => setExistingAlternatives(e.target.value)}
                placeholder="e.g., UberEats, bringing food from home, skipping lunch, or nearby fast food"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800">
                5. How will your business make money, and what might be hard to deliver?
              </label>
              <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={revenueHypothesis}
                  onChange={(e) => setRevenueHypothesis(e.target.value)}
                  placeholder="How you charge (e.g., $12 per meal batch order)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={keyConstraints}
                  onChange={(e) => setKeyConstraints(e.target.value)}
                  placeholder="Hardest part (e.g., Commercial kitchen & 12pm delivery window)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        ) : (
          /* Advanced Founder Structured Grid View (Section 4.1) */
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Problem Statement (Problem Before Solution)
              </label>
              <textarea
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Core problem severity, frequency, and trigger..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Customer Segment (Early Adopter Archetype)
              </label>
              <textarea
                rows={3}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Decision maker, user persona, and qualifying traits..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Value Proposition Hypothesis
              </label>
              <textarea
                rows={2}
                value={valueProposition}
                onChange={(e) => setValueProposition(e.target.value)}
                placeholder="Measurable outcome and differentiation over alternatives..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Existing Alternatives & Behavioral Workarounds
              </label>
              <textarea
                rows={2}
                value={existingAlternatives}
                onChange={(e) => setExistingAlternatives(e.target.value)}
                placeholder="Direct competitors, spreadsheets, manual workarounds, status quo..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Market & Beachhead Geography
              </label>
              <textarea
                rows={2}
                value={targetMarket}
                onChange={(e) => setTargetMarket(e.target.value)}
                placeholder="Initial beachhead market, channel access, and segment size..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Revenue & Pricing Hypothesis
              </label>
              <textarea
                rows={2}
                value={revenueHypothesis}
                onChange={(e) => setRevenueHypothesis(e.target.value)}
                placeholder="Payer, pricing metric, target price point, unit economics..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Key Operational, Technical, Regulatory, or Supply Constraints
              </label>
              <textarea
                rows={2}
                value={keyConstraints}
                onChange={(e) => setKeyConstraints(e.target.value)}
                placeholder="Critical delivery bottlenecks, supplier dependencies, or compliance requirements..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
