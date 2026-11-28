'use client';

import {
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  History,
  RefreshCcw,
  ShieldCheck,
  XOctagon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  api,
  DecisionOutcome,
  ExperienceMode,
} from '../../lib/api';

interface DecisionTabProps {
  project: any;
  dashboard: any;
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
}

const DECISION_OPTIONS: Array<{
  value: DecisionOutcome;
  label: string;
  desc: string;
  colorClass: string;
}> = [
  {
    value: 'proceed',
    label: 'Proceed',
    desc: 'Enough relevant real-world evidence to justify the next investment or build step.',
    colorClass: 'border-emerald-500 bg-emerald-50/70 text-emerald-900',
  },
  {
    value: 'pivot',
    label: 'Pivot',
    desc: 'Evidence suggests changing the target customer, solution, positioning, or pricing model.',
    colorClass: 'border-amber-500 bg-amber-50/70 text-amber-900',
  },
  {
    value: 'test_further',
    label: 'Test Further',
    desc: 'Critical uncertainty remains or available verified evidence is still insufficient.',
    colorClass: 'border-indigo-500 bg-indigo-50/70 text-indigo-900',
  },
  {
    value: 'stop',
    label: 'Stop / Archive',
    desc: 'Real-world results do not justify continuing with the current concept.',
    colorClass: 'border-rose-500 bg-rose-50/70 text-rose-900',
  },
];

export function DecisionTab({
  project,
  dashboard,
  experienceMode,
  onRefresh,
}: DecisionTabProps) {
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
    } catch (err: any) {
      setError(err.message || 'Could not record decision');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* System Recommendation Banner vs Founder Decision (Section 4.7 · BR-05) */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Transparent System Evaluation (BR-05: System Recommendation ≠ Founder
            Decision)
          </span>
          <span className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-extrabold uppercase text-white">
            System Suggests: {sysEval.systemRecommendation?.replace('_', ' ')}
          </span>
        </div>

        <p className="mt-3 text-sm font-medium text-slate-800">
          {sysEval.systemRationale}
        </p>

        {sysEval.recommendedNextActions?.length > 0 && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs">
            <span className="font-bold text-slate-700">
              Recommended Next Actions:
            </span>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
              {sysEval.recommendedNextActions.map((act: string, i: number) => (
                <li key={i}>{act}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Founder Decision Recording Form (FR-024 · BR-05) */}
      <form
        onSubmit={handleRecordDecision}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Record Your Founder Validation Decision (FR-024)
          </h3>
          <p className="text-xs text-slate-500">
            You remain responsible for the final decision. The platform records both the
            system recommendation and your chosen decision with an immutable evidence
            snapshot (US-11).
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DECISION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setOutcome(opt.value)}
              className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                outcome === opt.value
                  ? `${opt.colorClass} ring-2 ring-indigo-600`
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="text-sm font-extrabold uppercase">
                {opt.label}
              </span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {opt.desc}
              </p>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Founder Decision Rationale & Planned Next Step *
          </label>
          <textarea
            rows={3}
            required
            value={founderRationale}
            onChange={(e) => setFounderRationale(e.target.value)}
            placeholder="Explain why you chose this decision based on the evidence collected and what you will do next..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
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

      {/* In-App Validation Summary Report (FR-025) */}
      {summaryReport && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                In-App Validation Summary Report (FR-025)
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              Evidence-Linked Executive Snapshot
            </span>
          </div>

          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="font-bold text-slate-700">Problem Statement:</span>
              <p className="mt-1 text-slate-600">
                {summaryReport.brief?.problemStatement ||
                  summaryReport.brief?.rawDescription}
              </p>
            </div>
            <div>
              <span className="font-bold text-slate-700">Target Audience:</span>
              <p className="mt-1 text-slate-600">
                {summaryReport.brief?.targetAudience || 'Not specified'}
              </p>
            </div>
            <div>
              <span className="font-bold text-slate-700">
                Evidence & Limitations Summary:
              </span>
              <p className="mt-1 text-slate-600">
                {summaryReport.verifiedEvidence?.length || 0} verified real-world
                record(s) · {summaryReport.unverifiedAssumptionsAndNotes?.length || 0}{' '}
                unverified note(s) ·{' '}
                {summaryReport.limitationsDisclosed?.length || 0} disclosed
                limitation(s)
              </p>
            </div>
          </div>

          {/* Decision History Timeline (US-11) */}
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              <History className="h-3.5 w-3.5" />
              <span>Validation Decision History (US-11)</span>
            </h4>
            {(dashboard?.decisionHistory || []).length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No decisions recorded for this project yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {dashboard.decisionHistory.map((dec: any) => (
                  <div
                    key={dec._id}
                    className="rounded-xl border border-slate-200 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-extrabold uppercase text-white">
                          Founder Decision: {dec.outcome.replace('_', ' ')}
                        </span>
                        <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                          System Recommended:{' '}
                          {dec.systemRecommendation.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-slate-400">
                        {new Date(dec.decidedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 font-medium text-slate-800">
                      <strong>Founder Rationale:</strong> {dec.founderRationale}
                    </p>
                    <p className="mt-1 text-slate-500">
                      Snapshot at Decision:{' '}
                      {dec.snapshotSummary?.supportedHypotheses || 0}/
                      {dec.snapshotSummary?.totalHypotheses || 0} hypotheses supported
                      · {dec.snapshotSummary?.verifiedEvidenceCount || 0} verified
                      evidence record(s)
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Trail (FR-019) */}
          {(dashboard?.recentAuditEvents || []).length > 0 && (
            <div>
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Clock className="h-3.5 w-3.5" />
                <span>Audit Trail & Criteria Modification Log (FR-019)</span>
              </h4>
              <div className="mt-2 space-y-2">
                {dashboard.recentAuditEvents.map((evt: any) => (
                  <div
                    key={evt._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-600"
                  >
                    <span>
                      <strong className="uppercase text-slate-800">
                        [{evt.entityType}] {evt.action.replace(/_/g, ' ')}
                      </strong>
                      : {evt.reason}
                    </span>
                    <span className="text-slate-400">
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
