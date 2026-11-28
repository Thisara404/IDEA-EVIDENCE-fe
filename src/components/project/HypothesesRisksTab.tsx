'use client';

import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  api,
  ExperienceMode,
  HypothesisDimension,
  HypothesisStatus,
  RiskLevel,
} from '../../lib/api';

interface HypothesesRisksTabProps {
  project: any;
  hypotheses: any[];
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

const DIMENSION_INFO: Record<
  HypothesisDimension,
  { label: string; question: string; badgeClass: string }
> = {
  desirability: {
    label: 'Desirability (Customer Need)',
    question: 'Do customers urgently want or need this?',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  feasibility: {
    label: 'Feasibility (Delivery & Operations)',
    question: 'Can we realistically build, source, and deliver it?',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  viability: {
    label: 'Viability (Revenue & Sustainability)',
    question: 'Will customers pay enough to sustain the business?',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export function HypothesesRisksTab({
  project,
  hypotheses,
  experienceMode,
  onRefresh,
  onSelectTab,
}: HypothesesRisksTabProps) {
  const [statement, setStatement] = useState('');
  const [dimension, setDimension] = useState<HypothesisDimension>('desirability');
  const [impact, setImpact] = useState<RiskLevel>('high');
  const [uncertainty, setUncertainty] = useState<RiskLevel>('high');
  const [recommendedTestMethod, setRecommendedTestMethod] = useState('');
  const [successCriterion, setSuccessCriterion] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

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
      await onRefresh();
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
    } catch (err: any) {
      setError(err.message || 'Failed to update hypothesis');
    }
  };

  const handleDelete = async (hypId: string) => {
    await api.hypotheses.delete(project._id, hypId);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header & Risk Prioritization Explanation (Section 4.4) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Hypotheses & Risk Prioritization Matrix (Section 4.4)
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          {experienceMode === 'beginner'
            ? 'Beginner Guide: Every business idea is made of guesses (hypotheses). Test the guesses that would sink your business if wrong (High Impact) and that you have zero proof for yet (High Uncertainty).'
            : 'Advanced Mode: Manage Desirability, Feasibility, and Viability (DFV) hypotheses sorted by Risk Score (Impact × Uncertainty). Business Rules BR-01 & BR-02 block marking any hypothesis as Supported without verified real-world evidence.'}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(['desirability', 'feasibility', 'viability'] as HypothesisDimension[]).map(
            (dim) => {
              const info = DIMENSION_INFO[dim];
              const count = hypotheses.filter((h) => h.dimension === dim).length;
              return (
                <div
                  key={dim}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <span
                    className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${info.badgeClass}`}
                  >
                    {info.label}
                  </span>
                  <p className="mt-1.5 text-xs text-slate-600">{info.question}</p>
                  <p className="mt-2 text-xs font-bold text-slate-900">
                    {count} hypothesis/hypotheses
                  </p>
                </div>
              );
            },
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <div>{error}</div>
        </div>
      )}

      {/* Add New Hypothesis Form */}
      <form
        onSubmit={handleAddHypothesis}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900">
          Add a Testable Hypothesis (US-05 · FR-008)
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Testable Hypothesis Statement *
            </label>
            <input
              type="text"
              required
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder='e.g., "Customers will pay $15 for same-day healthy meal delivery."'
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Validation Dimension (FR-009)
            </label>
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value as HypothesisDimension)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="desirability">Desirability (Do they want it?)</option>
              <option value="feasibility">Feasibility (Can we deliver it?)</option>
              <option value="viability">Viability (Will it make money?)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Impact if Incorrect
            </label>
            <select
              value={impact}
              onChange={(e) => setImpact(e.target.value as RiskLevel)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="high">High (Fatal if wrong)</option>
              <option value="medium">Medium (Major setback)</option>
              <option value="low">Low (Minor adjustment)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Current Uncertainty
            </label>
            <select
              value={uncertainty}
              onChange={(e) => setUncertainty(e.target.value as RiskLevel)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="high">High (Zero evidence yet)</option>
              <option value="medium">Medium (Some indirect signal)</option>
              <option value="low">Low (Strong prior proof)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Planned Test Method
            </label>
            <input
              type="text"
              value={recommendedTestMethod}
              onChange={(e) => setRecommendedTestMethod(e.target.value)}
              placeholder="e.g., Pricing interviews + offer test"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Predetermined Success Criterion
            </label>
            <input
              type="text"
              value={successCriterion}
              onChange={(e) => setSuccessCriterion(e.target.value)}
              placeholder="e.g., >= 7/10 confirm active spend"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>{adding ? 'Adding...' : 'Add Hypothesis'}</span>
          </button>
        </div>
      </form>

      {/* Prioritized Hypotheses List */}
      <div className="space-y-4">
        {hypotheses.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No hypotheses recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Add a hypothesis above or use the AI Discovery Coach to generate
              prioritized assumptions from your idea brief.
            </p>
          </div>
        ) : (
          hypotheses.map((hyp, idx) => {
            const ev = hyp.evidenceSummary || {};
            const isCritical = hyp.riskScore >= 6;
            return (
              <div
                key={hyp._id}
                className={`rounded-2xl border bg-white p-5 shadow-sm ${
                  isCritical && hyp.status !== 'supported'
                    ? 'border-amber-300'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      Priority #{idx + 1} · Risk Score {hyp.riskScore}/9
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                        DIMENSION_INFO[hyp.dimension as HypothesisDimension]
                          ?.badgeClass || ''
                      }`}
                    >
                      {hyp.dimension}
                    </span>
                    {isCritical && hyp.status !== 'supported' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <ShieldAlert className="h-3 w-3" />
                        Critical Risk — Test First
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      Verified Evidence:{' '}
                      <strong className="text-emerald-700">
                        {ev.verifiedCount || 0}
                      </strong>{' '}
                      (Unverified: {ev.unverifiedCount || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(hyp._id)}
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete Hypothesis"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-base font-bold text-slate-900">
                  &ldquo;{hyp.statement}&rdquo;
                </p>

                <div className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-slate-600">
                      Recommended Test Method:
                    </span>{' '}
                    <span className="text-slate-800">
                      {hyp.recommendedTestMethod || 'Not specified'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-600">
                      Predetermined Success Criterion:
                    </span>{' '}
                    <span className="text-slate-800">
                      {hyp.successCriterion || 'Define before testing'}
                    </span>
                  </div>
                </div>

                {/* Controls: Impact, Uncertainty, Status (with BR-01/BR-02 indicator) */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-600">Impact:</span>
                      <select
                        value={hyp.impact}
                        onChange={(e) =>
                          handleUpdateField(hyp._id, {
                            impact: e.target.value as RiskLevel,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-600">Uncertainty:</span>
                      <select
                        value={hyp.uncertainty}
                        onChange={(e) =>
                          handleUpdateField(hyp._id, {
                            uncertainty: e.target.value as RiskLevel,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-600">Status:</span>
                      <select
                        value={hyp.status}
                        onChange={(e) =>
                          handleUpdateField(hyp._id, {
                            status: e.target.value as HypothesisStatus,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-900"
                      >
                        <option value="untested">Untested</option>
                        <option value="testing">Testing</option>
                        <option value="supported">
                          Supported (Requires Verified Evidence)
                        </option>
                        <option value="contradicted">Contradicted</option>
                        <option value="inconclusive">Inconclusive</option>
                      </select>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTab('experiments')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>Design Experiment for This</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
