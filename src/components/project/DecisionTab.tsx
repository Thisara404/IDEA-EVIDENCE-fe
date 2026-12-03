'use client';

import { Clock, FileText, Flag, History, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { api, DecisionOutcome } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';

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
    label: 'Test Further',
    desc: 'Critical uncertainty remains or verified proof is still insufficient.',
  },
  {
    value: 'stop',
    label: 'Stop / Archive',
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
        `Decision recorded: ${outcome.replace('_', ' ').toUpperCase()}`,
        'verified',
      );
    } catch (err: any) {
      setError(err.message || 'Could not record decision');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="prism-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="pill-brand inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            System Evaluation (Founder Remains Final Decision-Maker)
          </span>
          <span className="pill-neutral rounded-lg px-3 py-1 text-xs font-extrabold uppercase text-pri">
            System Suggests: {sysEval.systemRecommendation?.replace('_', ' ')}
          </span>
        </div>

        <p className="mt-3 text-sm font-medium text-pri">
          {sysEval.systemRationale}
        </p>

        {sysEval.recommendedNextActions?.length > 0 && (
          <div className="subtle-bg mt-3 rounded-2xl border border-def p-3.5 text-xs">
            <span className="font-bold text-pri">
              Recommended Next Actions:
            </span>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sec">
              {sysEval.recommendedNextActions.map((act: string, i: number) => (
                <li key={i}>{act}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <div className="pill-risk rounded-xl p-3 text-xs font-semibold">
          {error}
        </div>
      )}

      <form
        onSubmit={handleRecordDecision}
        className="prism-card space-y-4 rounded-3xl p-6"
      >
        <div>
          <h3 className="text-base font-bold text-pri">
            Record Your Validation Decision
          </h3>
          <p className="text-xs text-sec">
            Both the system evaluation and your decision rationale are saved
            with an immutable evidence snapshot.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DECISION_OPTIONS.map((opt) => {
            const isSelected = outcome === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setOutcome(opt.value)}
                className={`survey-option flex flex-col items-start rounded-2xl p-4 text-left ${
                  isSelected ? 'selected' : ''
                }`}
              >
                <span className="text-sm font-extrabold uppercase text-pri">
                  {opt.label}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-sec">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-sec">
            Founder Decision Rationale &amp; Planned Next Step *
          </label>
          <textarea
            rows={3}
            required
            value={founderRationale}
            onChange={(e) => setFounderRationale(e.target.value)}
            placeholder="Explain why you chose this decision based on the evidence collected and what you will do next..."
            className="input-field w-full rounded-2xl px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            <Flag className="h-4 w-4" />
            <span>
              {submitting
                ? 'Recording Decision...'
                : `Commit "${outcome.replace('_', ' ').toUpperCase()}" Decision`}
            </span>
          </button>
        </div>
      </form>

      {summaryReport && (
        <div className="prism-card space-y-5 rounded-3xl p-6">
          <div className="flex items-center justify-between border-b border-def pb-4">
            <div className="flex items-center gap-2">
              <FileText
                className="h-5 w-5"
                style={{ color: 'var(--brand-soft-fg)' }}
              />
              <h3 className="text-base font-bold text-pri">
                In-App Validation Summary Report
              </h3>
            </div>
            <span className="text-xs text-mut">
              Evidence-Linked Executive Snapshot
            </span>
          </div>

          <div className="subtle-bg grid gap-4 rounded-2xl border border-def p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="font-bold text-pri">Problem Statement:</span>
              <p className="mt-1 text-sec">
                {summaryReport.brief?.problemStatement ||
                  summaryReport.brief?.rawDescription}
              </p>
            </div>
            <div>
              <span className="font-bold text-pri">Target Audience:</span>
              <p className="mt-1 text-sec">
                {summaryReport.brief?.targetAudience || 'Not specified'}
              </p>
            </div>
            <div>
              <span className="font-bold text-pri">
                Evidence &amp; Limitations Summary:
              </span>
              <p className="mt-1 text-sec">
                {summaryReport.verifiedEvidence?.length || 0} verified real-world
                record(s) ·{' '}
                {summaryReport.unverifiedAssumptionsAndNotes?.length || 0}{' '}
                unverified note(s) ·{' '}
                {summaryReport.limitationsDisclosed?.length || 0} disclosed
                limitation(s)
              </p>
            </div>
          </div>

          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sec">
              <History className="h-3.5 w-3.5" />
              <span>Validation Decision History</span>
            </h4>
            {(dashboard?.decisionHistory || []).length === 0 ? (
              <p className="mt-2 text-xs text-mut">
                No decisions recorded for this workspace yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {dashboard.decisionHistory.map((dec: any) => (
                  <div
                    key={dec._id}
                    className="subtle-bg rounded-2xl border border-def p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="pill-verified rounded-md px-2.5 py-0.5 font-extrabold uppercase">
                          Founder: {dec.outcome.replace('_', ' ')}
                        </span>
                        <span className="pill-brand rounded-md px-2.5 py-0.5 font-semibold">
                          System Suggested:{' '}
                          {dec.systemRecommendation.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-mut">
                        {new Date(dec.decidedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 font-medium text-pri">
                      <strong>Rationale:</strong> {dec.founderRationale}
                    </p>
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
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sec">
                <Clock className="h-3.5 w-3.5" />
                <span>Audit Trail &amp; Criteria Modification Log</span>
              </h4>
              <div className="mt-2 space-y-2">
                {dashboard.recentAuditEvents.map((evt: any) => (
                  <div
                    key={evt._id}
                    className="subtle-bg flex flex-wrap items-center justify-between gap-2 rounded-xl border border-def px-3 py-2 text-[11px] text-sec"
                  >
                    <span>
                      <strong className="uppercase text-pri">
                        [{evt.entityType}] {evt.action.replace(/_/g, ' ')}
                      </strong>
                      : {evt.reason}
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
