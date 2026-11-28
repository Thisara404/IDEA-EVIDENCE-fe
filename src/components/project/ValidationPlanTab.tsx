'use client';

import {
  BookOpen,
  Check,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { api, ExperienceMode } from '../../lib/api';

interface ValidationPlanTabProps {
  project: any;
  recommendations: any[];
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function ValidationPlanTab({
  project,
  recommendations,
  experienceMode,
  onRefresh,
  onSelectTab,
}: ValidationPlanTabProps) {
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.methodology.generateRecommendations(project._id);
      await onRefresh();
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
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Validation Framework Recommendations (Section 4.3 · FR-010 · FR-011)
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {experienceMode === 'beginner'
              ? 'Beginner Guide: These are proven startup validation methods matched to your idea stage and riskiest questions. Accept the method you want to follow.'
              : 'Hybrid Recommendation Engine: Deterministic rules match your business category, stage, and highest-risk DFV dimensions against the versioned methodology library, with AI-adapted execution guidance.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRegenerate}
          disabled={regenerating}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
          <span>{regenerating ? 'Re-evaluating...' : 'Refresh Recommendations'}</span>
        </button>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec) => {
          const details = rec.frameworkDetails || {};
          return (
            <div
              key={rec._id}
              className={`rounded-2xl border bg-white p-6 shadow-sm transition ${
                rec.status === 'accepted'
                  ? 'border-emerald-400 ring-1 ring-emerald-400'
                  : rec.status === 'rejected'
                    ? 'border-slate-200 opacity-60'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      {rec.matchScore}% Context Match
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      Framework v{rec.frameworkVersion || 1}
                    </span>
                    {rec.status === 'accepted' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        <Check className="h-3.5 w-3.5" />
                        Selected Methodology
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {rec.frameworkName}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{details.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(rec._id, 'accepted')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      rec.status === 'accepted'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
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
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>{rec.status === 'rejected' ? 'Restore' : 'Skip'}</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-800">
                    Why Recommended (Deterministic Rule Match):
                  </span>
                  <p className="mt-1 text-slate-600">{rec.deterministicRationale}</p>
                </div>
                <div>
                  <span className="font-bold text-indigo-800">
                    Tailored Guidance for &ldquo;{project.title}&rdquo;:
                  </span>
                  <p className="mt-1 text-slate-700">{rec.aiAdaptedGuidance}</p>
                </div>
              </div>

              {/* Actionable Steps & Limitations (US-06, FR-011) */}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Actionable Validation Steps
                  </h4>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-slate-700">
                    {(rec.tailoredSteps || details.actionableSteps || []).map(
                      (step: string, i: number) => (
                        <li key={i}>{step}</li>
                      ),
                    )}
                  </ol>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Methodology Limitations & References (FR-011)
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {(details.limitations || []).map((lim: string, i: number) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                  {details.references?.length > 0 && (
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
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
