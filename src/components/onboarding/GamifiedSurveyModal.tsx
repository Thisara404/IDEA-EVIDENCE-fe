'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Maximize2,
  Sparkles,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';

interface GamifiedSurveyModalProps {
  surveyState: any;
  onStateChange: (nextState: any) => void;
  onCompletedProjectCreated?: (projectId: string) => void;
}

export function GamifiedSurveyModal({
  surveyState,
  onStateChange,
  onCompletedProjectCreated,
}: GamifiedSurveyModalProps) {
  const router = useRouter();
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [customText, setCustomText] = useState<string>('');
  const [isCustomFocused, setIsCustomFocused] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showCelebration, setShowCelebration] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const node = surveyState?.currentNode;
  const isMinimized = Boolean(surveyState?.isMinimizedToCorner);
  const isCompleted = surveyState?.status === 'completed';

  // Reset local selection when question node changes
  useEffect(() => {
    setSelectedOptionId('');
    setCustomText('');
    setIsCustomFocused(false);
    setError('');
  }, [surveyState?.currentQuestionId]);

  // Support pressing keyboard keys 1-4 to select numbered options
  useEffect(() => {
    if (!node || isMinimized || isCompleted || isCustomFocused) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = node.options?.[idx];
        if (opt) {
          setSelectedOptionId(opt.id);
          setCustomText('');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [node, isMinimized, isCompleted, isCustomFocused]);

  if (!surveyState) return null;

  // If completed and celebration screen was dismissed, hide widget
  if (isCompleted && !showCelebration) {
    return null;
  }

  const handleMinimizeToCorner = async () => {
    try {
      const updated = await api.onboarding.toggleMinimize(true);
      onStateChange(updated);
    } catch {
      onStateChange({ ...surveyState, isMinimizedToCorner: true });
    }
  };

  const handleRestoreFromCorner = async () => {
    try {
      const updated = await api.onboarding.toggleMinimize(false);
      onStateChange(updated);
    } catch {
      onStateChange({ ...surveyState, isMinimizedToCorner: false });
    }
  };

  const handleStepBack = async () => {
    setSubmitting(true);
    try {
      const updated = await api.onboarding.stepBack();
      onStateChange(updated);
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinue = async (overrideOptionId?: string) => {
    if (!node) return;
    const optId = overrideOptionId || selectedOptionId;

    if (
      node.type === 'question' &&
      !optId &&
      !customText.trim()
    ) {
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await api.onboarding.submitAnswer({
        questionId: node.id,
        selectedOptionId: customText.trim() ? undefined : optId,
        customAnswerText: customText.trim() || undefined,
      });

      if (updated.status === 'completed') {
        setShowCelebration(true);
      }
      onStateChange(updated);
    } catch (err: any) {
      setError(err.message || 'Could not save answer');
    } finally {
      setSubmitting(false);
    }
  };

  // ============================================================================
  // 1. FIXED BOTTOM-RIGHT CORNER FLOATING DOCK (When user closes popup mid-survey)
  // ============================================================================
  if (isMinimized && !isCompleted) {
    return (
      <div className="fixed bottom-5 right-5 z-50 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl transition-all">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-bold text-white">
              {surveyState.completionPercentage}%
            </span>
            <span className="text-xs font-bold text-slate-900">
              Quick Idea Setup Paused
            </span>
          </div>
          <button
            type="button"
            onClick={handleRestoreFromCorner}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Expand</span>
          </button>
        </div>

        {/* Clean Green Progress Bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#22c55e] transition-all duration-300"
            style={{ width: `${surveyState.completionPercentage}%` }}
          />
        </div>

        {node && (
          <p className="mt-2.5 line-clamp-1 text-xs text-slate-600">
            Next question: <strong className="text-slate-900">{node.prompt}</strong>
          </p>
        )}

        <button
          type="button"
          onClick={handleRestoreFromCorner}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <span>Continue Setup (Step {surveyState.currentStepIndex})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // ============================================================================
  // 2. CELEBRATION / FREE ROADMAP UNLOCK MODAL (When survey reaches 100%)
  // ============================================================================
  if (showCelebration || isCompleted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-full rounded-full bg-[#22c55e]" />
          </div>

          <div className="mx-auto mt-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 shadow-xs">
            <Sparkles className="h-7 w-7" />
          </div>

          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            Planning complete!
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your validation workspace is ready to begin — 100% Free MVP Access
          </p>

          <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left text-sm leading-relaxed text-slate-800">
            {surveyState.synthesizedMission ||
              'We have structured your Idea Brief, prioritized your top Desirability, Feasibility, and Viability hypotheses, and matched your validation frameworks.'}
          </div>

          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setShowCelebration(false);
                if (surveyState.projectId) {
                  if (onCompletedProjectCreated) {
                    onCompletedProjectCreated(surveyState.projectId);
                  } else {
                    router.push(`/projects/${surveyState.projectId}`);
                  }
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-7 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <span>Open My Validation Roadmap</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 3. GAMIFIED ADAPTIVE SURVEY POPUP MODAL (Distraction-Free Minimalist UI)
  // ============================================================================
  const canSubmit =
    node?.type === 'milestone' ||
    Boolean(selectedOptionId) ||
    Boolean(customText.trim());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col justify-between overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-10">
        {/* Top Progress Header */}
        <div className="flex items-center gap-4">
          {surveyState.canGoBack ? (
            <button
              type="button"
              onClick={handleStepBack}
              disabled={submitting}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
              title="Previous question"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <div className="w-7" />
          )}

          {/* Clean Gamified Green Progress Bar */}
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#22c55e] transition-all duration-300"
              style={{ width: `${surveyState.completionPercentage}%` }}
            />
          </div>

          {/* Close button -> Docks survey to fixed bottom-right corner until completed */}
          <button
            type="button"
            onClick={handleMinimizeToCorner}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
            title="Minimize to bottom-right corner and continue later"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Question or Milestone Body */}
        {node && (
          <div className="my-8 mx-auto w-full max-w-lg">
            {/* Minimalist Coach Prompt Bubble */}
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-900 text-xs font-bold text-white shadow-xs">
                IE
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
                <h2 className="text-base font-semibold leading-snug text-slate-900">
                  {node.prompt}
                </h2>
                {node.subtext && (
                  <p className="mt-1 text-xs text-slate-500">{node.subtext}</p>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            {/* Milestone Interstitial Content */}
            {node.type === 'milestone' && node.milestoneBullets && (
              <div className="mt-7 space-y-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-5">
                {node.milestoneBullets.map((b: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-none last:pb-0"
                  >
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {b.title}
                      </div>
                      <div className="text-xs text-slate-500">{b.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tactile Numbered Option Cards (1..4) */}
            {node.type === 'question' && (
              <div className="mt-6 space-y-2.5">
                {(node.options || []).map((opt: any) => {
                  const isSelected =
                    selectedOptionId === opt.id && !customText.trim();
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedOptionId(opt.id);
                        setCustomText('');
                        setIsCustomFocused(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${
                        isSelected
                          ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-500'
                          }`}
                        >
                          {opt.number}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {opt.title}
                          </div>
                          {opt.subtitle && (
                            <div className="text-xs text-slate-500">
                              {opt.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      {opt.tag ? (
                        <span className="text-xs font-medium text-slate-400">
                          {opt.tag}
                        </span>
                      ) : isSelected ? (
                        <Check className="h-4 w-4 text-slate-900" />
                      ) : null}
                    </button>
                  );
                })}

                {/* "Something else" Custom Input Option */}
                {node.allowCustomInput && (
                  <div
                    className={`rounded-2xl border px-4 py-3 transition ${
                      customText.trim() || isCustomFocused
                        ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <input
                      type="text"
                      value={customText}
                      onFocus={() => {
                        setIsCustomFocused(true);
                        setSelectedOptionId('');
                      }}
                      onBlur={() => setIsCustomFocused(false)}
                      onChange={(e) => {
                        setCustomText(e.target.value);
                        setSelectedOptionId('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customText.trim()) {
                          e.preventDefault();
                          handleContinue();
                        }
                      }}
                      placeholder={
                        node.customInputPlaceholder || 'Something else...'
                      }
                      className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleMinimizeToCorner}
            className="text-xs font-medium text-slate-400 hover:text-slate-700"
          >
            Pause & dock to bottom-right
          </button>

          <button
            type="button"
            disabled={!canSubmit || submitting}
            onClick={() => handleContinue()}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
          >
            <span>{submitting ? 'Saving...' : 'Continue'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
