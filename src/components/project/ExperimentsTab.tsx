'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import {
  api,
  ExperienceMode,
  ExperimentStatus,
} from '../../lib/api';

interface ExperimentsTabProps {
  project: any;
  hypotheses: any[];
  templates: any[];
  experiments: any[];
  experienceMode: ExperienceMode;
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

export function ExperimentsTab({
  project,
  hypotheses,
  templates,
  experiments,
  experienceMode,
  onRefresh,
  onSelectTab,
}: ExperimentsTabProps) {
  const [selectedHypothesisId, setSelectedHypothesisId] = useState(
    hypotheses[0]?._id || '',
  );
  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState(
    templates[0]?.slug || 'customer_interview',
  );
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [targetParticipants, setTargetParticipants] = useState('');
  const [executionStepsText, setExecutionStepsText] = useState('');
  const [promptsText, setPromptsText] = useState('');
  const [metricsText, setMetricsText] = useState('');
  const [successCriteria, setSuccessCriteria] = useState('');
  const [requiredEvidence, setRequiredEvidence] = useState('');
  const [effortLevel, setEffortLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [draftingAi, setDraftingAi] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingCriteriaExpId, setEditingCriteriaExpId] = useState<string | null>(
    null,
  );
  const [editedCriteriaValue, setEditedCriteriaValue] = useState('');
  const [error, setError] = useState('');

  const handleLoadTemplateOrAiDraft = async () => {
    const hypId = selectedHypothesisId || hypotheses[0]?._id;
    if (!hypId) {
      setError('Please create at least one hypothesis first (Tab 3).');
      return;
    }
    setError('');
    setDraftingAi(true);
    try {
      const draft = await api.ai.draftExperiment(
        project._id,
        hypId,
        selectedTemplateSlug,
      );
      setTitle(draft.title || '');
      setObjective(draft.objective || '');
      setTargetParticipants(draft.targetParticipants || '');
      setExecutionStepsText((draft.executionSteps || []).join('\n'));
      setPromptsText((draft.interviewOrTaskPrompts || []).join('\n'));
      setMetricsText((draft.metrics || []).join('\n'));
      setSuccessCriteria(draft.successCriteria || '');
      setRequiredEvidence(draft.requiredEvidence || '');
      setEffortLevel(draft.effortLevel || 'medium');
    } catch (err: any) {
      setError(err.message || 'Failed to draft experiment plan');
    } finally {
      setDraftingAi(false);
    }
  };

  const handleCreateExperiment = async (e: React.FormEvent) => {
    e.preventDefault();
    const hypId = selectedHypothesisId || hypotheses[0]?._id;
    if (!hypId) {
      setError('Please create and select a hypothesis to link (FR-013).');
      return;
    }
    setError('');
    setCreating(true);
    try {
      await api.experiments.create(project._id, {
        hypothesisIds: [hypId],
        templateSlug: selectedTemplateSlug,
        title: title || undefined,
        objective: objective || undefined,
        targetParticipants: targetParticipants || undefined,
        executionSteps: executionStepsText
          ? executionStepsText.split('\n').filter((s) => s.trim())
          : undefined,
        interviewOrTaskPrompts: promptsText
          ? promptsText.split('\n').filter((s) => s.trim())
          : undefined,
        metrics: metricsText
          ? metricsText.split('\n').filter((s) => s.trim())
          : undefined,
        successCriteria: successCriteria || undefined,
        requiredEvidence: requiredEvidence || undefined,
        effortLevel,
        status: 'ready',
      });
      setTitle('');
      setObjective('');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Could not create experiment');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (expId: string, status: ExperimentStatus) => {
    await api.experiments.update(project._id, expId, { status });
    await onRefresh();
  };

  const handleSaveModifiedCriteria = async (expId: string) => {
    await api.experiments.update(project._id, expId, {
      successCriteria: editedCriteriaValue,
      criteriaChangeReason:
        'Updated experiment success criteria via Experiment Planner (audited per FR-019)',
    });
    setEditingCriteriaExpId(null);
    await onRefresh();
  };

  const handleDeleteExperiment = async (expId: string) => {
    await api.experiments.delete(project._id, expId);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Experiment Planner Builder (Section 4.5, US-07, FR-013..FR-015) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Experiment Planner — 5 Curated Templates (Section 4.5 · US-07)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {experienceMode === 'beginner'
                ? 'Beginner Guide: Pick a hypothesis and one of the 5 experiment templates below. Click "Generate Tailored Plan" to get unbiased interview questions and step-by-step instructions to carry out in the real world.'
                : 'Design real-world experiments with predetermined success criteria. Per US-07, generating an experiment marks the hypothesis as Testing—never Supported.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadTemplateOrAiDraft}
            disabled={draftingAi || hypotheses.length === 0}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {draftingAi
                ? 'Drafting Experiment...'
                : 'Auto-Fill Plan with AI Coach'}
            </span>
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateExperiment} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                1. Hypothesis to Investigate (FR-013) *
              </label>
              <select
                value={selectedHypothesisId}
                onChange={(e) => setSelectedHypothesisId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium"
              >
                {hypotheses.length === 0 ? (
                  <option value="">No hypotheses yet — create one in Tab 3</option>
                ) : (
                  hypotheses.map((h) => (
                    <option key={h._id} value={h._id}>
                      [{h.dimension.toUpperCase()} · Risk {h.riskScore}/9] {h.statement}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                2. Select Experiment Template (5 MVP Templates) *
              </label>
              <select
                value={selectedTemplateSlug}
                onChange={(e) => setSelectedTemplateSlug(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium"
              >
                {templates.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} (Effort: {t.typicalEffort})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Experiment Title (Leave blank to use template default)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Customer Discovery Interviews with 10 Downtown Office Managers"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Estimated Effort Level
              </label>
              <select
                value={effortLevel}
                onChange={(e) => setEffortLevel(e.target.value as any)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="low">Low (1-3 days)</option>
                <option value="medium">Medium (1 week)</option>
                <option value="high">High (2+ weeks)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Target Participants / Research Sources
              </label>
              <input
                type="text"
                value={targetParticipants}
                onChange={(e) => setTargetParticipants(e.target.value)}
                placeholder="Who you will interview, observe, or test with..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Predetermined Success Criteria (Defined Before Testing · FR-014)
              </label>
              <input
                type="text"
                value={successCriteria}
                onChange={(e) => setSuccessCriteria(e.target.value)}
                placeholder="e.g., At least 7 of 10 participants confirm active problem in last 30 days"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Execution Steps (One per line)
              </label>
              <textarea
                rows={3}
                value={executionStepsText}
                onChange={(e) => setExecutionStepsText(e.target.value)}
                placeholder="Click 'Auto-Fill Plan with AI Coach' or enter custom steps..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Unbiased Interview Questions or Research Tasks (One per line)
              </label>
              <textarea
                rows={3}
                value={promptsText}
                onChange={(e) => setPromptsText(e.target.value)}
                placeholder="Non-leading behavioral questions or research checklist items..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating || hypotheses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-600 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{creating ? 'Saving Plan...' : 'Save Experiment Plan'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Planned & Active Experiments List */}
      <div className="space-y-4">
        {experiments.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No experiments created yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Select a hypothesis above and create your first real-world experiment plan.
            </p>
          </div>
        ) : (
          experiments.map((exp) => (
            <div
              key={exp._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                      Template: {exp.templateSlug.replace(/_/g, ' ')} (v
                      {exp.templateVersion || 1})
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      Effort: {exp.effortLevel}
                    </span>
                    {exp.criteriaModifiedAfterStart && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800"
                        title="Success criteria or metrics were modified after execution started (FR-019 Audit Record logged)"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Criteria Modified Post-Start (Audited · FR-019)
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {exp.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">{exp.objective}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={exp.status}
                    onChange={(e) =>
                      handleStatusChange(exp._id, e.target.value as ExperimentStatus)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                  >
                    <option value="draft">Status: Draft</option>
                    <option value="ready">Status: Ready</option>
                    <option value="in_progress">Status: In Progress</option>
                    <option value="completed">Status: Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDeleteExperiment(exp._id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Predetermined Success Criteria with FR-019 Audited Edit */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-indigo-950">
                    Predetermined Success Criteria:
                  </span>
                  {editingCriteriaExpId !== exp._id && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCriteriaExpId(exp._id);
                        setEditedCriteriaValue(exp.successCriteria);
                      }}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      Edit Criteria{' '}
                      {exp.status === 'in_progress' || exp.status === 'completed'
                        ? '(Will Log Audit Event · FR-019)'
                        : ''}
                    </button>
                  )}
                </div>

                {editingCriteriaExpId === exp._id ? (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={editedCriteriaValue}
                      onChange={(e) => setEditedCriteriaValue(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveModifiedCriteria(exp._id)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCriteriaExpId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 font-medium text-slate-800">
                    {exp.successCriteria}
                  </p>
                )}
              </div>

              {/* Execution Steps & Interview Questions */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="font-bold text-slate-800">
                    Execution Instructions:
                  </span>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-700">
                    {(exp.executionSteps || []).map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <span className="font-bold text-slate-800">
                    Interview Guide / Research Tasks:
                  </span>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-700">
                    {(exp.interviewOrTaskPrompts || []).map(
                      (q: string, i: number) => (
                        <li key={i}>{q}</li>
                      ),
                    )}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-600">
                  Target Participants: <strong>{exp.targetParticipants}</strong> ·
                  Verified Evidence Logged:{' '}
                  <strong className="text-emerald-700">
                    {exp.verifiedEvidenceCount || 0}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab('evidence')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Record Real-World Evidence</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
