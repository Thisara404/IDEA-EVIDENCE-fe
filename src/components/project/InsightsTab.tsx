'use client';

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Eye,
  HelpCircle,
  Scale,
} from 'lucide-react';
import React, { useState } from 'react';
import { api, HypothesisStatus } from '../../lib/api';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';

interface InsightsTabProps {
  project: any;
  hypotheses: any[];
  evidence: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function InsightsTab({
  project,
  hypotheses,
  onRefresh,
  onSelectTab,
}: InsightsTabProps) {
  const { showToast } = useToast();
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
      showToast('Evidence analysis complete', 'brand');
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
      showToast(`Hypothesis updated to ${status}`, 'verified');
    } catch (err: any) {
      const msg = err.message || 'Could not update hypothesis status';
      setError(msg);
      showToast(msg, 'risk');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="prism-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-pri">
              Evidence Interpretation &amp; Insights
            </h2>
            <p className="mt-1 text-xs text-sec">
              Strictly separates direct source-linked observations from AI
              interpretations, conflicting findings, and unresolved
              uncertainties.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeEvidence}
            disabled={analyzing || !selectedHypothesis}
            className="btn-brand inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <BarChart3 className="h-4 w-4" />
            <span>
              {analyzing ? 'Analyzing Evidence...' : 'Analyze Linked Evidence'}
            </span>
          </button>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-sec">
            Select Hypothesis to Evaluate
          </label>
          <PrismSelect
            value={selectedHypothesis?._id || ''}
            onChange={(val) => {
              setSelectedHypothesisId(val);
              setAnalysisResult(null);
            }}
            placeholder="No hypotheses available"
            options={hypotheses.map((h) => ({
              value: h._id,
              label: h.statement,
              meta: `${h.status.toUpperCase()} · ${h.evidenceSummary?.verifiedCount || 0} verified`,
            }))}
            ariaLabel="Hypothesis to evaluate"
          />
        </div>
      </div>

      {error && (
        <div className="pill-risk rounded-2xl p-4 text-xs font-semibold">
          {error}
        </div>
      )}

      {analysisResult && selectedHypothesis && (
        <div className="prism-card space-y-6 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-def pb-4">
            <div>
              <span className="text-xs font-semibold text-mut">
                Evaluated Hypothesis:
              </span>
              <h3 className="text-base font-bold text-pri">
                &ldquo;{selectedHypothesis.statement}&rdquo;
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-sec">
                System Evaluation:
              </span>
              <span
                className={`rounded-lg px-3 py-1 text-xs font-extrabold uppercase ${
                  analysisResult.recommendedOutcome === 'supported'
                    ? 'pill-verified'
                    : analysisResult.recommendedOutcome === 'contradicted'
                      ? 'pill-risk'
                      : 'pill-unverified'
                }`}
              >
                {analysisResult.recommendedOutcome}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="subtle-bg rounded-2xl border border-def p-4">
              <div
                className="flex items-center gap-2 text-xs font-bold"
                style={{ color: 'var(--verified-fg)' }}
              >
                <Eye className="h-4 w-4" />
                <span>1. Direct Verified Observations</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-pri">
                {(analysisResult.verifiedObservations || []).map(
                  (obs: string, i: number) => (
                    <li key={i}>{obs}</li>
                  ),
                )}
              </ul>
            </div>

            <div className="subtle-bg rounded-2xl border border-def p-4">
              <div
                className="flex items-center gap-2 text-xs font-bold"
                style={{ color: 'var(--brand-soft-fg)' }}
              >
                <Scale className="h-4 w-4" />
                <span>2. Disclosed AI Interpretations</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-pri">
                {(analysisResult.aiInterpretations || []).map(
                  (interp: string, i: number) => (
                    <li key={i}>{interp}</li>
                  ),
                )}
              </ul>
            </div>

            <div className="subtle-bg rounded-2xl border border-def p-4">
              <div
                className="flex items-center gap-2 text-xs font-bold"
                style={{ color: 'var(--unverified-fg)' }}
              >
                <AlertTriangle className="h-4 w-4" />
                <span>3. Conflicting Findings Across Experiments</span>
              </div>
              {(analysisResult.conflictingFindings || []).length === 0 ? (
                <p className="mt-2 text-xs text-sec">
                  No conflicting verified findings detected across current
                  evidence records.
                </p>
              ) : (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-pri">
                  {analysisResult.conflictingFindings.map(
                    (c: string, i: number) => (
                      <li key={i}>{c}</li>
                    ),
                  )}
                </ul>
              )}
            </div>

            <div className="subtle-bg rounded-2xl border border-def p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-pri">
                <HelpCircle className="h-4 w-4 text-mut" />
                <span>4. Unresolved Uncertainties &amp; Limitations</span>
              </div>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-sec">
                {(analysisResult.remainingUncertainties || []).map(
                  (u: string, i: number) => (
                    <li key={i}>{u}</li>
                  ),
                )}
              </ul>
            </div>
          </div>

          <div className="elevated-bg flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-def p-4">
            <div className="text-xs text-sec">
              <span
                className="font-semibold"
                style={{ color: 'var(--brand-soft-fg)' }}
              >
                Evaluation Rationale:
              </span>{' '}
              <span className="text-pri">{analysisResult.rationale}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleApplyRecommendedStatus(
                    analysisResult.recommendedOutcome,
                  )
                }
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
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
                className="btn-ghost rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Proceed to Decision →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
