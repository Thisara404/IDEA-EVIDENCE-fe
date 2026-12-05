'use client';

import { BookOpen, Check, ChevronDown, RefreshCw } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';
import { TabHeader } from './TabHeader';

interface ValidationPlanTabProps {
  project: any;
  recommendations: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function ValidationPlanTab({
  project,
  recommendations,
  onRefresh,
}: ValidationPlanTabProps) {
  const { showToast } = useToast();
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.methodology.generateRecommendations(project._id);
      await onRefresh();
      showToast('Recommendations refreshed', 'brand');
    } finally {
      setRegenerating(false);
    }
  };

  const handleStatusChange = async (
    recId: string,
    status: 'recommended' | 'accepted' | 'rejected',
  ) => {
    await api.methodology.updateRecommendationStatus(project._id, recId, status);
    await onRefresh();
    showToast(
      status === 'accepted'
        ? 'Added to your plan'
        : status === 'rejected'
          ? 'Skipped'
          : 'Restored',
      status === 'accepted' ? 'verified' : 'brand',
    );
  };

  const selectedCount = recommendations.filter((r) => r.status === 'accepted').length;

  return (
    <div className="space-y-5">
      <TabHeader
        title="Validation plan"
        description="Proven methods matched to your stage and riskiest hypotheses. Pick one or two to follow."
        actions={
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={regenerating}
            className="btn-ghost inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-medium"
          >
            <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      />

      {recommendations.length > 0 && (
        <p className="text-[13px] text-mut">
          {recommendations.length} methods suggested
          {selectedCount > 0 && ` · ${selectedCount} in your plan`}
        </p>
      )}

      <div className="space-y-3">
        {recommendations.map((rec) => {
          const details = rec.frameworkDetails || {};
          const steps: string[] = rec.tailoredSteps || details.actionableSteps || [];
          const limitations: string[] = details.limitations || [];
          const accepted = rec.status === 'accepted';
          const rejected = rec.status === 'rejected';

          return (
            <article
              key={rec._id}
              className={`prism-card overflow-hidden rounded-2xl transition ${rejected ? 'opacity-55' : ''}`}
              style={accepted ? { borderColor: 'var(--verified-bd)' } : undefined}
            >
              <div className="flex flex-col gap-4 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[17px] font-semibold text-pri">{rec.frameworkName}</h3>
                    <span
                      className="pill-brand tabular-nums rounded-full px-2 py-0.5 text-[12px] font-medium"
                      title="How well this method fits your stage, category and riskiest hypotheses"
                    >
                      {rec.matchScore}% match
                    </span>
                  </div>
                  {details.summary && (
                    <p className="mt-1 max-w-3xl text-[14.5px] leading-relaxed text-sec">
                      {details.summary}
                    </p>
                  )}
                  {rec.deterministicRationale && (
                    <p className="mt-2 text-[13.5px] text-mut">
                      <span className="font-medium text-sec">Why it fits: </span>
                      {rec.deterministicRationale}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {accepted ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(rec._id, 'recommended')}
                      title="Remove from your plan"
                      className="pill-verified inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium"
                    >
                      <Check className="h-4 w-4" />
                      In your plan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(rec._id, 'accepted')}
                      disabled={rejected}
                      className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium disabled:opacity-50"
                    >
                      Use this method
                    </button>
                  )}
                  {!accepted && (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(rec._id, rejected ? 'recommended' : 'rejected')
                      }
                      className="inline-flex h-9 items-center rounded-lg px-3 text-[13.5px] font-medium text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
                    >
                      {rejected ? 'Restore' : 'Skip'}
                    </button>
                  )}
                </div>
              </div>

              <details className="disclosure mt-4 border-t border-def" open={accepted}>
                <summary className="px-5 py-3 text-[13.5px] font-medium text-sec transition hover:text-pri sm:px-6">
                  <span>
                    How to run it
                    {steps.length > 0 && (
                      <span className="font-normal text-mut"> · {steps.length} steps</span>
                    )}
                  </span>
                  <ChevronDown className="disclosure-chevron h-4 w-4 shrink-0 text-mut" />
                </summary>

                <div className="grid gap-6 px-5 pb-5 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
                  <div>
                    {rec.aiAdaptedGuidance && (
                      <div className="subtle-bg mb-4 rounded-xl px-4 py-3 text-[14px] leading-relaxed text-sec">
                        <span className="font-medium text-pri">For {project.title}: </span>
                        {rec.aiAdaptedGuidance}
                      </div>
                    )}
                    <ol className="space-y-2.5">
                      {steps.map((step, i) => (
                        <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-sec">
                          <span className="tabular-nums mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-hover)] text-[12px] font-semibold text-pri">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {(limitations.length > 0 || details.references?.length > 0) && (
                    <div>
                      {limitations.length > 0 && (
                        <>
                          <p className="text-[12.5px] font-medium text-mut">Watch out for</p>
                          <ul className="mt-1.5 space-y-1.5">
                            {limitations.map((lim, i) => (
                              <li key={i} className="flex gap-2 text-[13.5px] leading-relaxed text-sec">
                                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[var(--text-muted)]" />
                                <span>{lim}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {details.references?.length > 0 && (
                        <p className="mt-3 flex items-start gap-1.5 text-[12.5px] leading-relaxed text-mut">
                          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{details.references.join(' · ')}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </div>
  );
}
