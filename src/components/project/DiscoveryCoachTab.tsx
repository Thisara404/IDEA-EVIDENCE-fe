'use client';

import {
  CheckCircle2,
  Compass,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../ui/ToastProvider';

interface DiscoveryCoachTabProps {
  project: any;
  brief: any;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function DiscoveryCoachTab({
  project,
  brief,
  onRefresh,
  onSelectTab,
}: DiscoveryCoachTabProps) {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState<
    Array<{
      question: string;
      focusArea: string;
      whyItMatters: string;
      beginnerTip: string;
      answer: string;
    }>
  >(
    (brief?.clarificationQa || []).map((q: any) => ({
      question: q.question,
      focusArea: 'Clarification',
      whyItMatters: q.rationale || '',
      beginnerTip: '',
      answer: q.answer || '',
    })),
  );
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [draftOutput, setDraftOutput] = useState<any | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [providerUsed, setProviderUsed] = useState<string>('');
  const [error, setError] = useState('');

  const handleGenerateQuestions = async () => {
    setError('');
    setLoadingQuestions(true);
    try {
      const res = await api.ai.clarify(project._id);
      setProviderUsed(res.provider);
      setQuestions(
        res.questions.map((q: any) => ({
          ...q,
          answer: '',
        })),
      );
      showToast('Clarification questions ready', 'brand');
    } catch (err: any) {
      setError(err.message || 'Failed to generate clarification questions');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleSynthesizeDraft = async () => {
    setError('');
    setSynthesizing(true);
    try {
      const qaPairs = questions.map((q) => ({
        question: q.question,
        answer: q.answer,
      }));
      const res = await api.ai.synthesizeBrief(project._id, qaPairs);
      setProviderUsed(res.provider);
      setDraftOutput(res);
    } catch (err: any) {
      setError(err.message || 'Failed to synthesize brief and hypotheses');
    } finally {
      setSynthesizing(false);
    }
  };

  const handleAcceptAndSaveDraft = async () => {
    if (!draftOutput) return;
    setSavingDraft(true);
    setError('');
    try {
      await api.projects.updateBrief(project._id, {
        ...draftOutput.briefDraft,
        clarificationQa: questions.map((q) => ({
          question: q.question,
          answer: q.answer,
          rationale: q.whyItMatters,
          askedAt: new Date(),
        })),
      });
      if (
        Array.isArray(draftOutput.suggestedHypotheses) &&
        draftOutput.suggestedHypotheses.length > 0
      ) {
        await api.hypotheses.createBatch(
          project._id,
          draftOutput.suggestedHypotheses.map((h: any) => ({
            ...h,
            origin: 'ai_suggested',
          })),
        );
      }
      await onRefresh();
      showToast('Brief & hypotheses saved to workspace', 'verified');
      onSelectTab('hypotheses');
    } catch (err: any) {
      setError(err.message || 'Failed to save reviewed draft');
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="prism-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="pill-brand inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <Compass className="h-3.5 w-3.5" />
              AI Validation Coach
            </span>
            <h2 className="mt-2 text-lg font-semibold text-pri">
              Opportunity Clarification &amp; Assumption Discovery
            </h2>
            <p className="mt-1 text-xs text-sec">
              Identifies missing context about your customers, problems,
              existing alternatives, and constraints—then drafts an editable Idea
              Brief and prioritized hypotheses for your review.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateQuestions}
            disabled={loadingQuestions}
            className="btn-brand inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <MessageSquare className="h-4 w-4" />
            <span>
              {loadingQuestions
                ? 'Analyzing Idea...'
                : questions.length > 0
                  ? 'Regenerate Questions'
                  : 'Ask AI Coach for Questions'}
            </span>
          </button>
        </div>

        {providerUsed && (
          <p className="mt-3 text-[12.5px] text-mut">
            Coach Engine:{' '}
            {providerUsed === 'gemini'
              ? 'Google Gemini AI'
              : 'Guided Validation Coach'}
          </p>
        )}
      </div>

      {error && (
        <div className="pill-risk rounded-xl p-3 text-xs font-semibold">
          {error}
        </div>
      )}

      {questions.length > 0 && (
        <div className="prism-card space-y-5 rounded-3xl p-6">
          <div>
            <h3 className="text-base font-semibold text-pri">
              Step 1: Answer Clarification Questions
            </h3>
            <p className="text-xs text-sec">
              Answer honestly—if you don&apos;t know an answer yet, write
              &quot;Not sure yet&quot; so we can turn it into a testable
              hypothesis.
            </p>
          </div>

          <div className="space-y-4">
            {questions.map((item, idx) => (
              <div
                key={idx}
                className="subtle-bg rounded-2xl border border-def p-4"
              >
                <span className="pill-brand inline-block rounded-md px-2 py-0.5 text-[12.5px] font-semibold">
                  Question {idx + 1} · {item.focusArea}
                </span>
                <p className="mt-2 text-sm font-semibold text-pri">
                  {item.question}
                </p>
                {item.whyItMatters && (
                  <p className="mt-1 text-xs text-sec">
                    <strong className="text-pri">Why this matters:</strong>{' '}
                    {item.whyItMatters}
                  </p>
                )}
                {item.beginnerTip && (
                  <p
                    className="mt-1 flex items-center gap-1 text-xs"
                    style={{ color: 'var(--brand-soft-fg)' }}
                  >
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Tip:</strong> {item.beginnerTip}
                    </span>
                  </p>
                )}

                <textarea
                  rows={2}
                  value={item.answer}
                  onChange={(e) => {
                    const next = [...questions];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setQuestions(next);
                  }}
                  placeholder="Write your current thinking or assumption here..."
                  className="input-field mt-3 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSynthesizeDraft}
              disabled={synthesizing}
              className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              <Compass className="h-4 w-4" />
              <span>
                {synthesizing
                  ? 'Synthesizing Brief & Hypotheses...'
                  : 'Generate Editable Brief & Hypotheses'}
              </span>
            </button>
          </div>
        </div>
      )}

      {draftOutput && (
        <div
          className="prism-card space-y-6 rounded-3xl p-6"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="border-b border-def pb-4">
            <span className="pill-unverified inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Review &amp; Edit Before Saving
            </span>
            <h3 className="mt-2 text-lg font-semibold text-pri">
              Step 2: Review Synthesized Brief &amp; Testable Hypotheses
            </h3>
            <p className="mt-1 text-xs text-sec">{draftOutput.coachNote}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Draft Problem Statement
              </label>
              <textarea
                rows={2}
                value={draftOutput.briefDraft.problemStatement}
                onChange={(e) =>
                  setDraftOutput({
                    ...draftOutput,
                    briefDraft: {
                      ...draftOutput.briefDraft,
                      problemStatement: e.target.value,
                    },
                  })
                }
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Draft Target Customer Segment
              </label>
              <textarea
                rows={2}
                value={draftOutput.briefDraft.targetAudience}
                onChange={(e) =>
                  setDraftOutput({
                    ...draftOutput,
                    briefDraft: {
                      ...draftOutput.briefDraft,
                      targetAudience: e.target.value,
                    },
                  })
                }
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Draft Existing Alternatives
              </label>
              <textarea
                rows={2}
                value={draftOutput.briefDraft.existingAlternatives}
                onChange={(e) =>
                  setDraftOutput({
                    ...draftOutput,
                    briefDraft: {
                      ...draftOutput.briefDraft,
                      existingAlternatives: e.target.value,
                    },
                  })
                }
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Draft Revenue &amp; Pricing Hypothesis
              </label>
              <textarea
                rows={2}
                value={draftOutput.briefDraft.revenueHypothesis}
                onChange={(e) =>
                  setDraftOutput({
                    ...draftOutput,
                    briefDraft: {
                      ...draftOutput.briefDraft,
                      revenueHypothesis: e.target.value,
                    },
                  })
                }
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-pri">
              Suggested Testable Hypotheses (Editable before saving)
            </h4>
            <div className="mt-3 space-y-3">
              {draftOutput.suggestedHypotheses.map((hyp: any, idx: number) => (
                <div
                  key={idx}
                  className="subtle-bg space-y-2 rounded-2xl border border-def p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="pill-brand rounded-md px-2 py-0.5 text-xs font-semibold capitalize">
                      {hyp.dimension}
                    </span>
                    <div className="flex items-center gap-2 text-xs text-sec">
                      <span>
                        Impact: <strong className="text-pri">{hyp.impact}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Uncertainty:{' '}
                        <strong className="text-pri">{hyp.uncertainty}</strong>
                      </span>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={hyp.statement}
                    onChange={(e) => {
                      const next = [...draftOutput.suggestedHypotheses];
                      next[idx] = { ...next[idx], statement: e.target.value };
                      setDraftOutput({
                        ...draftOutput,
                        suggestedHypotheses: next,
                      });
                    }}
                    className="input-field w-full rounded-xl px-3 py-1.5 text-xs font-medium"
                  />
                  <input
                    type="text"
                    value={hyp.successCriterion}
                    onChange={(e) => {
                      const next = [...draftOutput.suggestedHypotheses];
                      next[idx] = {
                        ...next[idx],
                        successCriterion: e.target.value,
                      };
                      setDraftOutput({
                        ...draftOutput,
                        suggestedHypotheses: next,
                      });
                    }}
                    placeholder="Success criterion before testing..."
                    className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-def pt-4">
            <button
              type="button"
              onClick={() => setDraftOutput(null)}
              className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Discard Draft
            </button>
            <button
              type="button"
              onClick={handleAcceptAndSaveDraft}
              disabled={savingDraft}
              className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {savingDraft
                  ? 'Saving...'
                  : 'Accept & Save Brief + Hypotheses'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
