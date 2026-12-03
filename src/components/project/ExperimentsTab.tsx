'use client';

import {
  AlertTriangle,
  ClipboardList,
  FlaskConical,
  Plus,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { api, ExperimentStatus } from '../../lib/api';
import { PrismSelect } from '../ui/PrismSelect';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';

interface ExperimentsTabProps {
  project: any;
  hypotheses: any[];
  templates: any[];
  experiments: any[];
  onRefresh: () => Promise<void>;
  onSelectTab: (tab: string) => void;
}

const EFFORT_OPTIONS = [
  { value: 'low', label: 'Low (1-3 days)' },
  { value: 'medium', label: 'Medium (1 week)' },
  { value: 'high', label: 'High (2+ weeks)' },
];

const EXP_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', dot: 'var(--text-muted)' },
  { value: 'ready', label: 'Ready', dot: 'var(--unverified-solid)' },
  { value: 'in_progress', label: 'In Progress', dot: 'var(--brand-solid)' },
  { value: 'completed', label: 'Completed', dot: 'var(--verified-solid)' },
];

export function ExperimentsTab({
  project,
  hypotheses,
  templates,
  experiments,
  onRefresh,
  onSelectTab,
}: ExperimentsTabProps) {
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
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
  const [effortLevel, setEffortLevel] = useState<'low' | 'medium' | 'high'>(
    'medium',
  );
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
      setError('Please create at least one hypothesis first.');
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
      showToast('Drafted experiment plan', 'brand');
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
      setError('Please create and link a hypothesis first.');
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
      setDrawerOpen(false);
      await onRefresh();
      showToast('Experiment plan saved', 'verified');
    } catch (err: any) {
      setError(err.message || 'Could not create experiment');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (expId: string, status: ExperimentStatus) => {
    await api.experiments.update(project._id, expId, { status });
    await onRefresh();
    showToast(`Experiment marked ${status.replace('_', ' ')}`, 'brand');
  };

  const handleSaveModifiedCriteria = async (expId: string) => {
    await api.experiments.update(project._id, expId, {
      successCriteria: editedCriteriaValue,
      criteriaChangeReason: 'Updated experiment success criteria',
    });
    setEditingCriteriaExpId(null);
    await onRefresh();
    showToast('Success criteria updated (audit recorded)', 'unverified');
  };

  const handleDeleteExperiment = async (expId: string) => {
    await api.experiments.delete(project._id, expId);
    await onRefresh();
    showToast('Experiment removed', 'unverified');
  };

  return (
    <div className="space-y-6">
      <div className="prism-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <h2 className="text-lg font-bold text-pri">
            Experiment Planner — 5 Real-World Templates
          </h2>
          <p className="mt-1 text-xs text-sec">
            Design real-world tests with predetermined success criteria.
            Creating a test marks linked hypotheses as Testing—never Supported
            until verified proof is recorded.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="btn-brand inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>New Experiment</span>
        </button>
      </div>

      {error && (
        <div className="pill-risk rounded-xl p-3 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {experiments.length === 0 ? (
          <div className="prism-card rounded-3xl border-dashed p-10 text-center">
            <p className="text-sm font-semibold text-pri">
              No experiments created yet
            </p>
            <p className="mt-1 text-xs text-sec">
              Click &ldquo;New Experiment&rdquo; to design your first real-world
              validation test.
            </p>
          </div>
        ) : (
          experiments.map((exp) => (
            <div key={exp._id} className="prism-card space-y-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill-brand rounded-md px-2.5 py-0.5 text-xs font-bold">
                      {exp.templateSlug.replace(/_/g, ' ')} (v
                      {exp.templateVersion || 1})
                    </span>
                    <span className="pill-neutral rounded-md px-2 py-0.5 text-xs font-medium">
                      Effort: {exp.effortLevel}
                    </span>
                    {exp.criteriaModifiedAfterStart && (
                      <span className="pill-unverified inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Criteria Edited Post-Start (Audited)
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-pri">
                    {exp.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-sec">{exp.objective}</p>
                </div>

                <div className="flex items-center gap-2">
                  <PrismSelect
                    value={exp.status}
                    onChange={(val) =>
                      handleStatusChange(exp._id, val as ExperimentStatus)
                    }
                    options={EXP_STATUS_OPTIONS}
                    className="w-40"
                    ariaLabel="Experiment status"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteExperiment(exp._id)}
                    className="rounded-lg p-1.5 text-mut transition hover:text-pri"
                    title="Delete Experiment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="subtle-bg rounded-2xl border border-def p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-pri">
                    Predetermined Success Criteria:
                  </span>
                  {editingCriteriaExpId !== exp._id && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCriteriaExpId(exp._id);
                        setEditedCriteriaValue(exp.successCriteria);
                      }}
                      className="text-[11px] font-semibold hover:underline"
                      style={{ color: 'var(--brand-soft-fg)' }}
                    >
                      Edit Criteria
                      {exp.status === 'in_progress' ||
                      exp.status === 'completed'
                        ? ' (Logs Audit Event)'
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
                      className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveModifiedCriteria(exp._id)}
                      className="btn-brand rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCriteriaExpId(null)}
                      className="btn-ghost rounded-xl px-2.5 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 font-medium text-sec">
                    {exp.successCriteria}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="subtle-bg rounded-xl border border-def p-3.5 text-xs">
                  <span className="font-bold text-pri">
                    Execution Instructions:
                  </span>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-sec">
                    {(exp.executionSteps || []).map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="subtle-bg rounded-xl border border-def p-3.5 text-xs">
                  <span className="font-bold text-pri">
                    Interview Guide / Research Tasks:
                  </span>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sec">
                    {(exp.interviewOrTaskPrompts || []).map(
                      (q: string, i: number) => (
                        <li key={i}>{q}</li>
                      ),
                    )}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-3 text-xs">
                <span className="text-sec">
                  Target Participants:{' '}
                  <strong className="text-pri">{exp.targetParticipants}</strong>{' '}
                  · Verified Evidence:{' '}
                  <strong
                    className="tabular-nums"
                    style={{ color: 'var(--verified-fg)' }}
                  >
                    {exp.verifiedEvidenceCount || 0}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab('evidence')}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Record Real-World Evidence</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Create Experiment Plan"
        subtitle="Select a hypothesis and template, or auto-fill with AI Coach"
      >
        <form onSubmit={handleCreateExperiment} className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleLoadTemplateOrAiDraft}
              disabled={draftingAi || hypotheses.length === 0}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {draftingAi ? 'Drafting...' : 'Auto-Fill Plan with AI Coach'}
              </span>
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              1. Hypothesis to Investigate *
            </label>
            <PrismSelect
              value={selectedHypothesisId}
              onChange={setSelectedHypothesisId}
              placeholder="Select a hypothesis"
              options={hypotheses.map((h) => ({
                value: h._id,
                label: h.statement,
                meta: `${h.dimension.toUpperCase()} · ${h.riskScore}/9`,
              }))}
              ariaLabel="Linked hypothesis"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                2. Experiment Template *
              </label>
              <PrismSelect
                value={selectedTemplateSlug}
                onChange={setSelectedTemplateSlug}
                options={templates.map((t) => ({
                  value: t.slug,
                  label: t.name,
                  meta: t.typicalEffort,
                }))}
                ariaLabel="Experiment template"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Estimated Effort
              </label>
              <PrismSelect
                value={effortLevel}
                onChange={(val) => setEffortLevel(val as any)}
                options={EFFORT_OPTIONS}
                ariaLabel="Effort level"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Experiment Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Customer Interviews with 10 Solo Contractors"
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Target Participants / Sources
            </label>
            <input
              type="text"
              value={targetParticipants}
              onChange={(e) => setTargetParticipants(e.target.value)}
              placeholder="Who you will interview, observe, or test with..."
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Predetermined Success Criteria
            </label>
            <input
              type="text"
              value={successCriteria}
              onChange={(e) => setSuccessCriteria(e.target.value)}
              placeholder="e.g., At least 7 of 10 confirm active pain in last 30 days"
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Execution Steps (One per line)
            </label>
            <textarea
              rows={3}
              value={executionStepsText}
              onChange={(e) => setExecutionStepsText(e.target.value)}
              placeholder="Click 'Auto-Fill Plan' or enter custom steps..."
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Interview Questions or Tasks (One per line)
            </label>
            <textarea
              rows={3}
              value={promptsText}
              onChange={(e) => setPromptsText(e.target.value)}
              placeholder="Non-leading behavioral questions..."
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-def pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || hypotheses.length === 0}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{creating ? 'Saving...' : 'Save Experiment Plan'}</span>
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
