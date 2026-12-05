'use client';

import { Clock, FileText, Flag, History, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { api, DecisionOutcome } from '../../lib/api';
import { stripRuleCodes } from '../../lib/copy';
import { useToast } from '../ui/ToastProvider';
import { TabHeader } from './TabHeader';

interface DecisionTabProps {
  project: any;
  dashboard: any;
  onRefresh: () => Promise<void>;
}

const DECISION_OPTIONS: Array<{
  value: DecisionOutcome;
  label: string;
  desc: string;
}> = [
  {
    value: 'proceed',
    label: 'Proceed',
    desc: 'Enough real-world evidence to justify the next build or investment step.',
  },
  {
    value: 'pivot',
    label: 'Pivot',
    desc: 'Evidence suggests changing the target customer, solution, or pricing model.',
  },
  {
    value: 'test_further',
    label: 'Test further',
    desc: 'Critical uncertainty remains or verified proof is still insufficient.',
  },
  {
    value: 'stop',
    label: 'Stop',
    desc: 'Real-world results do not justify continuing with the current concept.',
  },
];

export function DecisionTab({ project, dashboard, onRefresh }: DecisionTabProps) {
  const { showToast } = useToast();
  const sysEval = dashboard?.systemDecisionEvaluation || {
    systemRecommendation: 'test_further',
    systemRationale: '',
    recommendedNextActions: [],
  };

  const [outcome, setOutcome] = useState<DecisionOutcome>(
    sysEval.systemRecommendation || 'test_further',
  );
  const [founderRationale, setFounderRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [summaryReport, setSummaryReport] = useState<any | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.projects
      .getSummaryReport(project._id)
      .then(setSummaryReport)
      .catch(() => {});
  }, [project._id, dashboard]);

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.projects.recordDecision(project._id, {
        outcome,
        founderRationale,
      });
      setFounderRationale('');
      await onRefresh();
      const rep = await api.projects.getSummaryReport(project._id);
      setSummaryReport(rep);
      showToast(
        `Decision recorded: ${DECISION_OPTIONS.find((o) => o.value === outcome)?.label || outcome}`,
        'verified',
      );
    } catch (err: any) {
      setError(err.message || 'Could not record decision');
    } finally {
      setSubmitting(false);
    }
  };

  const outcomeLabel = (v?: string) =>
    DECISION_OPTIONS.find((o) => o.value === v)?.label || (v || '').replace(/_/g, ' ');

  return (
    <div className="space-y-5">
      <TabHeader
        title="Decision"
        description="Decide what to do next based on the evidence. The system gives a suggestion; you make the call."
      />

      <div className="prism-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-4 w-4" style={{ color: 'var(--brand-solid)' }} />
          <span className="text-[13.5px] font-medium text-sec">System suggestion</span>
          <span className="pill-brand rounded-full px-2.5 py-0.5 text-[13px] font-semibold">
            {outcomeLabel(sysEval.systemRecommendation)}
          </span>
        </div>

        {sysEval.systemRationale && (
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-pri">
            {stripRuleCodes(sysEval.systemRationale)}
          </p>
        )}

        {sysEval.recommendedNextActions?.length > 0 && (
          <div className="mt-4">
            <p className="text-[12.5px] font-medium text-mut">Do this next</p>
            <ol className="mt-2 space-y-2">
              {sysEval.recommendedNextActions.map((act: string, i: number) => (
                <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-sec">
                  <span className="tabular-nums mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-hover)] text-[12px] font-semibold text-pri">
                    {i + 1}
                  </span>
                  <span>{stripRuleCodes(act)}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {error && (
        <div className="pill-risk rounded-xl px-4 py-3 text-[13.5px] font-medium">
          {error}
        </div>
      )}

      <form
        onSubmit={handleRecordDecision}
        className="prism-card space-y-5 rounded-2xl p-5 sm:p-6"
      >
        <div>
          <h3 className="text-[16px] font-semibold text-pri">Your decision</h3>
          <p className="mt-0.5 text-[14px] text-sec">
            Saved with a snapshot of your evidence, so you can look back on why you chose it.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="Decision">
          {DECISION_OPTIONS.map((opt) => {
            const isSelected = outcome === opt.value;
            const suggested = sysEval.systemRecommendation === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setOutcome(opt.value)}
                className={`survey-option flex flex-col items-start rounded-xl p-4 text-left ${
                  isSelected ? 'selected' : ''
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-pri">{opt.label}</span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      isSelected ? 'border-[var(--ink)]' : 'border-[var(--border-specular)]'
                    }`}
                  >
                    {isSelected && <span className="h-2 w-2 rounded-full bg-[var(--ink)]" />}
                  </span>
                </span>
                <span className="mt-1 text-[13.5px] leading-relaxed text-sec">{opt.desc}</span>
                {suggested && (
                  <span className="mt-2 text-[12.5px] font-medium" style={{ color: 'var(--brand-soft-fg)' }}>
                    Suggested
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-sec">
            Why, and what happens next <span className="text-mut">*</span>
          </label>
          <textarea
            rows={3}
            required
            value={founderRationale}
            onChange={(e) => setFounderRationale(e.target.value)}
            placeholder="What did the evidence show, and what will you do next?"
            className="input-field w-full rounded-[9px] px-3 py-2.5 text-[14px] leading-relaxed"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="btn-brand inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13.5px]"
          >
            <Flag className="h-4 w-4" />
            {submitting ? 'Saving…' : `Record "${outcomeLabel(outcome)}"`}
          </button>
        </div>
      </form>

      {summaryReport && (
        <div className="prism-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-mut" />
            <h3 className="text-[16px] font-semibold text-pri">Summary report</h3>
          </div>

          <div className="grid gap-5 text-[14px] sm:grid-cols-3">
            <div>
              <p className="text-[12.5px] font-medium text-mut">Problem</p>
              <p className="mt-1 leading-relaxed text-sec">
                {summaryReport.brief?.problemStatement ||
                  summaryReport.brief?.rawDescription}
              </p>
            </div>
            <div>
              <p className="text-[12.5px] font-medium text-mut">Customer</p>
              <p className="mt-1 leading-relaxed text-sec">
                {summaryReport.brief?.targetAudience || 'Not specified'}
              </p>
            </div>
            <div>
              <p className="text-[12.5px] font-medium text-mut">Evidence so far</p>
              <p className="mt-1 leading-relaxed text-sec">
                {summaryReport.verifiedEvidence?.length || 0} verified ·{' '}
                {summaryReport.unverifiedAssumptionsAndNotes?.length || 0} unverified notes ·{' '}
                {summaryReport.limitationsDisclosed?.length || 0} known limitations
              </p>
            </div>
          </div>

          <div>
            <h4 className="flex items-center gap-1.5 border-t border-def pt-4 text-[13.5px] font-semibold text-pri">
              <History className="h-4 w-4 text-mut" />
              Decision history
            </h4>
            {(dashboard?.decisionHistory || []).length === 0 ? (
              <p className="mt-1.5 text-[14px] text-mut">No decisions recorded yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {dashboard.decisionHistory.map((dec: any) => (
                  <div
                    key={dec._id}
                    className="subtle-bg rounded-xl border border-def p-4 text-[13.5px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="pill-verified rounded-full px-2.5 py-0.5 font-semibold">
                          You chose: {outcomeLabel(dec.outcome)}
                        </span>
                        <span className="text-mut">
                          System suggested {outcomeLabel(dec.systemRecommendation).toLowerCase()}
                        </span>
                      </div>
                      <span className="text-mut">
                        {new Date(dec.decidedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-pri">{dec.founderRationale}</p>
                    <p className="mt-1 text-sec">
                      Snapshot:{' '}
                      {dec.snapshotSummary?.supportedHypotheses || 0}/
                      {dec.snapshotSummary?.totalHypotheses || 0} hypotheses
                      supported ·{' '}
                      {dec.snapshotSummary?.verifiedEvidenceCount || 0} verified
                      evidence record(s)
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(dashboard?.recentAuditEvents || []).length > 0 && (
            <div>
              <h4 className="flex items-center gap-1.5 border-t border-def pt-4 text-[13.5px] font-semibold text-pri">
                <Clock className="h-4 w-4 text-mut" />
                Change log
              </h4>
              <div className="mt-2 space-y-2">
                {dashboard.recentAuditEvents.map((evt: any) => (
                  <div
                    key={evt._id}
                    className="subtle-bg flex flex-wrap items-center justify-between gap-2 rounded-xl border border-def px-3 py-2 text-[12.5px] text-sec"
                  >
                    <span>
                      <strong className="font-medium capitalize text-pri">
                        {evt.entityType} {evt.action.replace(/_/g, ' ')}
                      </strong>
                      {evt.reason ? ` — ${stripRuleCodes(evt.reason)}` : ''}
                    </span>
                    <span className="text-mut">
                      {new Date(evt.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
