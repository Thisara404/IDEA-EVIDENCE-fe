'use client';

import {
  BookOpen,
  Check,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';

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
      showToast('Validation recommendations refreshed', 'brand');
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
      status === 'accepted' ? 'Framework selected' : 'Framework updated',
      status === 'accepted' ? 'verified' : 'brand',
    );
  };

  return (
    <div className="space-y-6">
      <div className="prism-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-pri">
            Validation Framework Recommendations
          </h2>
          <p className="mt-1 text-xs text-sec">
            Proven validation methodologies matched to your business category,
            stage, and highest-risk assumptions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRegenerate}
          disabled={regenerating}
          className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`}
          />
          <span>
            {regenerating ? 'Re-evaluating...' : 'Refresh Recommendations'}
          </span>
        </button>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec) => {
          const details = rec.frameworkDetails || {};
          return (
            <div
              key={rec._id}
              className={`prism-card rounded-2xl p-6 transition ${
                rec.status === 'rejected' ? 'opacity-60' : ''
              }`}
              style={
                rec.status === 'accepted'
                  ? { borderColor: 'var(--verified-bd)' }
                  : undefined
              }
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill-brand tabular-nums rounded-md px-2.5 py-0.5 text-xs font-bold">
                      {rec.matchScore}% Context Match
                    </span>
                    <span className="pill-neutral rounded-md px-2 py-0.5 text-xs font-medium">
                      v{rec.frameworkVersion || 1}
                    </span>
                    {rec.status === 'accepted' && (
                      <span className="pill-verified inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold">
                        <Check className="h-3.5 w-3.5" />
                        Selected Methodology
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-pri">
                    {rec.frameworkName}
                  </h3>
                  <p className="mt-1 text-xs text-sec">{details.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(rec._id, 'accepted')}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      rec.status === 'accepted'
                        ? 'pill-verified'
                        : 'btn-ghost'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Accept Framework</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(
                        rec._id,
                        rec.status === 'rejected' ? 'recommended' : 'rejected',
                      )
                    }
                    className="btn-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-mut"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>{rec.status === 'rejected' ? 'Restore' : 'Skip'}</span>
                  </button>
                </div>
              </div>

              <div className="subtle-bg mt-4 grid gap-4 rounded-2xl border border-def p-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-bold text-pri">Why Recommended:</span>
                  <p className="mt-1 text-sec">{rec.deterministicRationale}</p>
                </div>
                <div>
                  <span
                    className="font-bold"
                    style={{ color: 'var(--brand-soft-fg)' }}
                  >
                    Tailored Guidance for &ldquo;{project.title}&rdquo;:
                  </span>
                  <p className="mt-1 text-sec">{rec.aiAdaptedGuidance}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-sec">
                    Actionable Validation Steps
                  </h4>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-sec">
                    {(rec.tailoredSteps || details.actionableSteps || []).map(
                      (step: string, i: number) => (
                        <li key={i}>{step}</li>
                      ),
                    )}
                  </ol>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-sec">
                    Limitations &amp; References
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-sec">
                    {(details.limitations || []).map((lim: string, i: number) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                  {details.references?.length > 0 && (
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-mut">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Sources: {details.references.join(' · ')}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
