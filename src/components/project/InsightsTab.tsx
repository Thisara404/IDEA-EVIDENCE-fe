'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  HelpCircle,
  Scale,
  Sparkles,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  api,
  ExperienceMode,
  HypothesisStatus,
} from '../../lib/api';

interface InsightsTabProps {
  project: any;
  hypotheses: any[];
  evidence: any[];
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function InsightsTab({
  project,
  hypotheses,
  evidence,
  experienceMode,
  onRefresh,
  onSelectTab,
}: InsightsTabProps) {
  const [selectedHypothesisId, setSelectedHypothesisId] = useState(
    hypotheses[0]?._id || '',
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');

  const selectedHypothesis =
    hypotheses.find((h) => h._id === selectedHypothesisId) || hypotheses[0];

  const handleAnalyzeEvidence = async () => {
    if (!selectedHypothesis) return;
    setError('');
    setAnalyzing(true);
    try {
      const res = await api.ai.analyzeEvidence(
        project._id,
        selectedHypothesis._id,
      );
      setAnalysisResult(res);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze evidence');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyRecommendedStatus = async (status: HypothesisStatus) => {
    if (!selectedHypothesis) return;
    setError('');
    setUpdatingStatus(true);
    try {
      await api.hypotheses.update(project._id, selectedHypothesis._id, {
        status,
      });
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Could not update hypothesis status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Evidence Interpretation & Insights (US-09 · FR-021 · BR-03)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {experienceMode === 'beginner'
                ? 'Beginner Guide: Select a hypothesis to see what your real-world evidence proves, where findings conflict, and what still remains uncertain.'
                : 'Enforces Business Rule BR-03: Every conclusion strictly separates direct source-linked observations from AI interpretations, conflicting findings (BR-04), and unresolved uncertainties.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeEvidence}
            disabled={analyzing || !selectedHypothesis}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {analyzing
                ? 'Analyzing Evidence...'
                : 'Analyze Linked Evidence for Hypothesis'}
            </span>
          </button>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700">
            Select Hypothesis to Evaluate
          </label>
          <select
            value={selectedHypothesis?._id || ''}
            onChange={(e) => {
              setSelectedHypothesisId(e.target.value);
              setAnalysisResult(null);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
          >
            {hypotheses.map((h) => (
              <option key={h._id} value={h._id}>
                [{h.status.toUpperCase()} · {h.dimension}] {h.statement} (Verified
                Evidence: {h.evidenceSummary?.verifiedCount || 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Structured Analysis Output (US-09: Distinguish observations, interpretations, and uncertainties) */}
      {analysisResult && selectedHypothesis && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-semibold text-slate-500">
                Evaluated Hypothesis:
              </span>
              <h3 className="text-base font-bold text-slate-900">
                &ldquo;{selectedHypothesis.statement}&rdquo;
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">
                System Evaluation:
              </span>
              <span
                className={`rounded-lg px-3 py-1 text-xs font-extrabold uppercase ${
                  analysisResult.recommendedOutcome === 'supported'
                    ? 'bg-emerald-100 text-emerald-800'
                    : analysisResult.recommendedOutcome === 'contradicted'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {analysisResult.recommendedOutcome}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* 1. Direct Verified Observations */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <Eye className="h-4 w-4 text-emerald-700" />
                <span>1. Direct Verified Observations (Source-Linked Facts)</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                {(analysisResult.verifiedObservations || []).map(
                  (obs: string, i: number) => (
                    <li key={i}>{obs}</li>
                  ),
                )}
              </ul>
            </div>

            {/* 2. AI Interpretations (Explicitly Disclosed per BR-03) */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                <Scale className="h-4 w-4 text-indigo-700" />
                <span>2. Disclosed AI Interpretations (BR-03)</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                {(analysisResult.aiInterpretations || []).map(
                  (interp: string, i: number) => (
                    <li key={i}>{interp}</li>
                  ),
                )}
              </ul>
            </div>

            {/* 3. Conflicting Findings (BR-04) */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                <span>3. Conflicting Findings Across Experiments (BR-04)</span>
              </div>
              {(analysisResult.conflictingFindings || []).length === 0 ? (
                <p className="mt-2 text-xs text-slate-600">
                  No conflicting verified findings detected across current evidence records.
                </p>
              ) : (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                  {analysisResult.conflictingFindings.map(
                    (c: string, i: number) => (
                      <li key={i}>{c}</li>
                    ),
                  )}
                </ul>
              )}
            </div>

            {/* 4. Remaining Uncertainties & Evidence Limitations (FR-021) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <HelpCircle className="h-4 w-4 text-slate-700" />
                <span>4. Unresolved Uncertainties & Limitations (FR-021)</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                {(analysisResult.remainingUncertainties || []).map(
                  (u: string, i: number) => (
                    <li key={i}>{u}</li>
                  ),
                )}
              </ul>
            </div>
          </div>

          {/* Apply Status Decision Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 p-4 text-white">
            <div className="text-xs">
              <span className="font-semibold text-indigo-300">
                Evaluation Rationale:
              </span>{' '}
              <span>{analysisResult.rationale}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleApplyRecommendedStatus(analysisResult.recommendedOutcome)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  Set Hypothesis to &ldquo;
                  {analysisResult.recommendedOutcome.toUpperCase()}&rdquo;
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('decision')}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Proceed to Validation Decision →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
