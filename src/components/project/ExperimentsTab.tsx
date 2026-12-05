'use client';

import {
  AlertTriangle,
  ChevronDown,
  ClipboardList,
  FlaskConical,
  Plus,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { api, ExperimentStatus } from '../../lib/api';
import { sentenceCase } from '../../lib/copy';
import { PrismSelect } from '../ui/PrismSelect';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';
import { TabHeader } from './TabHeader';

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
  { value: 'in_progress', label: 'In progress', dot: 'var(--brand-solid)' },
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
    <div className="space-y-5">
      <TabHeader
        title="Experiments"
        description="Small real-world tests with a pass mark set in advance. Linked hypotheses move to Testing until evidence comes in."
        actions={
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px]"
          >
            <Plus className="h-4 w-4" />
            New experiment
          </button>
        }
      />

      {error && (
        <div className="pill-risk rounded-xl p-3 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {experiments.length === 0 ? (
          <div className="prism-card rounded-2xl border-dashed px-6 py-12 text-center">
            <p className="text-[15px] font-semibold text-pri">No experiments yet</p>
            <p className="mx-auto mt-1 max-w-sm text-[14px] text-sec">
              Start with your riskiest hypothesis. Pick a template and set the result
              that would count as a pass.
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-ghost mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-medium"
            >
              <Plus className="h-4 w-4" />
              New experiment
            </button>
          </div>
        ) : (
          experiments.map((exp) => {
            const steps: string[] = exp.executionSteps || [];
            const prompts: string[] = exp.interviewOrTaskPrompts || [];
            const started = exp.status === 'in_progress' || exp.status === 'completed';
            return (
              <article key={exp._id} className="prism-card overflow-hidden rounded-2xl">
                <div className="px-5 pt-5 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-mut">
                        <span className="font-medium text-sec">
                          {sentenceCase(exp.templateSlug.replace(/_/g, ' '))}
                        </span>
                        <span aria-hidden>·</span>
                        <span>{exp.effortLevel} effort</span>
                        {exp.criteriaModifiedAfterStart && (
                          <span
                            className="pill-unverified inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium"
                            title="The pass mark was changed after the experiment started. The change is logged."
                          >
                            <AlertTriangle className="h-3 w-3" />
                            Pass mark edited after start
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-[17px] font-semibold text-pri">{exp.title}</h3>
                      {exp.objective && (
                        <p className="mt-1 max-w-3xl text-[14.5px] leading-relaxed text-sec">
                          {exp.objective}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <PrismSelect
                        variant="chip"
                        value={exp.status}
                        onChange={(val) => handleStatusChange(exp._id, val as ExperimentStatus)}
                        options={EXP_STATUS_OPTIONS}
                        ariaLabel="Experiment status"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteExperiment(exp._id)}
                        className="rounded-lg p-1.5 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
                        title="Delete experiment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="subtle-bg mt-4 rounded-xl px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium text-mut">Passes if</span>
                      {editingCriteriaExpId !== exp._id && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCriteriaExpId(exp._id);
                            setEditedCriteriaValue(exp.successCriteria);
                          }}
                          className="text-[13px] font-medium hover:underline"
                          style={{ color: 'var(--brand-soft-fg)' }}
                          title={started ? 'The experiment has started, so this change will be logged.' : undefined}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {editingCriteriaExpId === exp._id ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={editedCriteriaValue}
                          onChange={(e) => setEditedCriteriaValue(e.target.value)}
                          className="input-field h-9 min-w-0 flex-1 rounded-lg px-3 text-[14px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveModifiedCriteria(exp._id)}
                          className="btn-brand h-9 rounded-lg px-3.5 text-[13.5px]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCriteriaExpId(null)}
                          className="btn-ghost h-9 rounded-lg px-3 text-[13.5px] font-medium"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="mt-0.5 text-[14.5px] font-medium leading-relaxed text-pri">
                        {exp.successCriteria}
                      </p>
                    )}
                  </div>
                </div>

                {(steps.length > 0 || prompts.length > 0) && (
                  <details className="disclosure mt-4 border-t border-def">
                    <summary className="px-5 py-3 text-[13.5px] font-medium text-sec transition hover:text-pri sm:px-6">
                      <span>
                        How to run it
                        <span className="font-normal text-mut">
                          {steps.length > 0 && ` · ${steps.length} steps`}
                          {prompts.length > 0 && ` · ${prompts.length} questions to ask`}
                        </span>
                      </span>
                      <ChevronDown className="disclosure-chevron h-4 w-4 shrink-0 text-mut" />
                    </summary>
                    <div className="grid gap-6 px-5 pb-5 sm:px-6 lg:grid-cols-2">
                      {steps.length > 0 && (
                        <div>
                          <p className="text-[12.5px] font-medium text-mut">Steps</p>
                          <ol className="mt-2 space-y-2.5">
                            {steps.map((st, i) => (
                              <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-sec">
                                <span className="tabular-nums mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-hover)] text-[12px] font-semibold text-pri">
                                  {i + 1}
                                </span>
                                <span>{st}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                      {prompts.length > 0 && (
                        <div>
                          <p className="text-[12.5px] font-medium text-mut">Questions to ask</p>
                          <ul className="mt-2 space-y-2">
                            {prompts.map((q, i) => (
                              <li
                                key={i}
                                className="border-l-2 border-def pl-3 text-[14px] italic leading-relaxed text-sec"
                              >
                                {q}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </details>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-def px-5 py-3 text-[13.5px] sm:px-6 [details+&]:mt-0">
                  <span className="min-w-0 text-sec">
                    <span className="text-mut">Test with </span>
                    <span className="font-medium text-pri">{exp.targetParticipants || 'target customers'}</span>
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums text-mut">
                      {exp.verifiedEvidenceCount
                        ? `${exp.verifiedEvidenceCount} verified evidence`
                        : 'No evidence yet'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectTab('evidence')}
                      className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium"
                    >
                      <ClipboardList className="h-4 w-4" />
                      Log results
                    </button>
                  </div>
                </div>
              </article>
            );
          })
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
                description: `${h.dimension.charAt(0).toUpperCase()}${h.dimension.slice(1)} · risk ${h.riskScore}/9`,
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
