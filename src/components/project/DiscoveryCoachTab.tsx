'use client';

import {
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import React, { useState } from 'react';
import { api, ExperienceMode } from '../../lib/api';

interface DiscoveryCoachTabProps {
  project: any;
  brief: any;
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function DiscoveryCoachTab({
  project,
  brief,
  experienceMode,
  onRefresh,
  onSelectTab,
}: DiscoveryCoachTabProps) {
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

  // FR-007: Users shall be able to review and modify AI-generated content before accepting it.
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
      onSelectTab('hypotheses');
    } catch (err: any) {
      setError(err.message || 'Failed to save reviewed draft');
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Coach Intro Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              AI Validation Coach (FR-006 & FR-007)
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Opportunity Clarification & Assumption Discovery
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              The coach identifies missing context about your customers, problems,
              existing alternatives, and constraints—then drafts an editable Idea Brief and
              prioritized hypotheses for your review.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateQuestions}
            disabled={loadingQuestions}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <MessageSquare className="h-4 w-4" />
            <span>
              {loadingQuestions
                ? 'Analyzing Idea...'
                : questions.length > 0
                  ? 'Regenerate Clarification Questions'
                  : 'Ask AI Coach for Clarification Questions'}
            </span>
          </button>
        </div>

        {providerUsed && (
          <p className="mt-3 text-[11px] text-slate-400">
            Coach Engine: {providerUsed === 'gemini' ? 'Google Gemini AI' : 'Deterministic Validation Coach Engine'}
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Clarification Q&A Form */}
      {questions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Step 1: Answer Clarification Questions
            </h3>
            <p className="text-xs text-slate-500">
              Answer as honestly as you can—if you don&apos;t know an answer yet, write
              &quot;Not sure yet&quot; so we can turn it into a testable hypothesis.
            </p>
          </div>

          <div className="space-y-4">
            {questions.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                    Question {idx + 1} · {item.focusArea}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {item.question}
                </p>
                {item.whyItMatters && (
                  <p className="mt-1 text-xs text-slate-600">
                    <strong>Why this matters:</strong> {item.whyItMatters}
                  </p>
                )}
                {experienceMode === 'beginner' && item.beginnerTip && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-indigo-700">
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Beginner Tip:</strong> {item.beginnerTip}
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
                  className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSynthesizeDraft}
              disabled={synthesizing}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-600 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {synthesizing
                  ? 'Synthesizing Brief & Hypotheses...'
                  : 'Generate Editable Idea Brief & Testable Hypotheses'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Review & Edit AI Draft Before Accepting (FR-007) */}
      {draftOutput && (
        <div className="rounded-2xl border-2 border-indigo-500 bg-white p-6 shadow-md space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              Review & Modify Before Accepting (FR-007 · BR-01)
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              Step 2: Review Synthesized Brief & Testable Hypotheses
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {draftOutput.coachNote}
            </p>
          </div>

          {/* Editable Brief Draft */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Draft Revenue & Pricing Hypothesis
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Editable Suggested Hypotheses */}
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Suggested Testable Hypotheses (Editable before saving)
            </h4>
            <div className="mt-3 space-y-3">
              {draftOutput.suggestedHypotheses.map((hyp: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold uppercase text-indigo-800">
                      {hyp.dimension}
                    </span>
                    <div className="flex items-center gap-2 text-xs">
                      <span>Impact: <strong>{hyp.impact}</strong></span>
                      <span>·</span>
                      <span>Uncertainty: <strong>{hyp.uncertainty}</strong></span>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={hyp.statement}
                    onChange={(e) => {
                      const next = [...draftOutput.suggestedHypotheses];
                      next[idx] = { ...next[idx], statement: e.target.value };
                      setDraftOutput({ ...draftOutput, suggestedHypotheses: next });
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                  />
                  <input
                    type="text"
                    value={hyp.successCriterion}
                    onChange={(e) => {
                      const next = [...draftOutput.suggestedHypotheses];
                      next[idx] = { ...next[idx], successCriterion: e.target.value };
                      setDraftOutput({ ...draftOutput, suggestedHypotheses: next });
                    }}
                    placeholder="Success criterion before testing..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setDraftOutput(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Discard Draft
            </button>
            <button
              type="button"
              onClick={handleAcceptAndSaveDraft}
              disabled={savingDraft}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {savingDraft
                  ? 'Saving...'
                  : 'Accept & Save Brief + Hypotheses to Project'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
