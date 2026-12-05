'use client';

import {
  ArrowRight,
  Edit3,
  GitBranch,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { validateMeaningfulText } from '../../lib/validation';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';

interface SurveyOptionNode {
  id: string;
  number: number;
  title: string;
  subtitle?: string;
  tag?: string;
  nextNodeId: string;
  mapsToCategory?: string;
  mapsToStage?: string;
}

interface QuestionTreeNode {
  id: string;
  type: 'question' | 'milestone';
  phase: string;
  prompt: string;
  subtext?: string;
  allowCustomInput?: boolean;
  customInputPlaceholder?: string;
  options: SurveyOptionNode[];
  defaultNextNodeId: string;
  isCustomized?: boolean;
  incomingFrom?: string[];
}

const PHASE_ORDER = [
  { key: 'founder_profile', label: '1. Founder Profile' },
  { key: 'idea_branch', label: '2. Idea Branch' },
  { key: 'traction_branch', label: '3. Traction Branch' },
  { key: 'viability_branch', label: '4. Viability & Launch' },
  { key: 'completion', label: '5. Completion' },
];

export function QuestionsMapView() {
  const { showToast } = useToast();
  const [nodes, setNodes] = useState<QuestionTreeNode[]>([]);
  const [entryNodeId, setEntryNodeId] = useState('founder_starting_point');
  const [loading, setLoading] = useState(true);

  // Interactive path simulator state
  const [simTrail, setSimTrail] = useState<
    Array<{ nodeId: string; answerTitle: string; nextNodeId: string }>
  >([]);
  const [simCurrentId, setSimCurrentId] = useState('founder_starting_point');

  // Node editor state
  const [editingNode, setEditingNode] = useState<QuestionTreeNode | null>(null);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftSubtext, setDraftSubtext] = useState('');
  const [draftOptions, setDraftOptions] = useState<SurveyOptionNode[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadTree = async () => {
    setLoading(true);
    try {
      const res = await api.onboarding.getQuestionTree();
      setEntryNodeId(res.entryNodeId || 'founder_starting_point');
      setNodes(Array.isArray(res.nodes) ? res.nodes : []);
      setSimCurrentId(res.entryNodeId || 'founder_starting_point');
      setSimTrail([]);
    } catch (err: any) {
      showToast(err.message || 'Could not load questions map', 'risk');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTree();
  }, []);

  const nodeById = useMemo(() => {
    const map = new Map<string, QuestionTreeNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const targetSelectOptions = useMemo(() => {
    return [
      ...nodes.map((n) => ({
        value: n.id,
        label: `${n.id}`,
        meta: n.phase.replace('_branch', ''),
      })),
      { value: 'COMPLETED', label: 'COMPLETED (Create Workspace)', meta: 'End' },
    ];
  }, [nodes]);

  const simActiveNode =
    simCurrentId !== 'COMPLETED' ? nodeById.get(simCurrentId) : null;
  const visitedIds = useMemo(
    () => new Set([simCurrentId, ...simTrail.map((s) => s.nodeId)]),
    [simCurrentId, simTrail],
  );

  const handleSimPick = (answerTitle: string, nextNodeId: string) => {
    if (!simActiveNode) return;
    setSimTrail((prev) => [
      ...prev,
      { nodeId: simActiveNode.id, answerTitle, nextNodeId },
    ]);
    setSimCurrentId(nextNodeId);
  };

  const handleOpenEdit = (node: QuestionTreeNode) => {
    setEditingNode(node);
    setDraftPrompt(node.prompt);
    setDraftSubtext(node.subtext || '');
    setDraftOptions(node.options.map((o) => ({ ...o })));
    setEditError(null);
  };

  const handleSaveNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNode) return;

    const promptCheck = validateMeaningfulText(draftPrompt, {
      minChars: 4,
      label: 'Question prompt',
    });
    if (!promptCheck.valid) {
      setEditError(promptCheck.error || 'Enter a valid prompt.');
      return;
    }

    for (let i = 0; i < draftOptions.length; i += 1) {
      const optCheck = validateMeaningfulText(draftOptions[i].title, {
        minChars: 2,
        label: `Option #${i + 1}`,
      });
      if (!optCheck.valid) {
        setEditError(optCheck.error || `Option #${i + 1} is invalid.`);
        return;
      }
    }

    setEditError(null);
    setSaving(true);
    try {
      const updated = await api.onboarding.updateQuestionNode(editingNode.id, {
        prompt: draftPrompt.trim(),
        subtext: draftSubtext.trim(),
        options: draftOptions,
      });
      setNodes((prev) =>
        prev.map((n) => (n.id === editingNode.id ? { ...n, ...updated } : n)),
      );
      showToast(`Saved changes to "${editingNode.id}"`, 'verified');
      setEditingNode(null);
    } catch (err: any) {
      setEditError(err.message || 'Could not save question node');
    } finally {
      setSaving(false);
    }
  };

  const handleResetNode = async (nodeId: string) => {
    try {
      const restored = await api.onboarding.resetQuestionNode(nodeId);
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, ...restored } : n)),
      );
      showToast(`Reset "${nodeId}" to built-in default`, 'brand');
      if (editingNode?.id === nodeId) {
        setEditingNode(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Could not reset question node', 'risk');
    }
  };

  if (loading) {
    return (
      <div className="prism-card space-y-3 rounded-2xl p-6">
        <div className="skeleton h-5 w-1/3 rounded" />
        <div className="skeleton h-28 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Interactive Decision-Path Simulator */}
      <div className="prism-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch
                className="h-4 w-4"
                style={{ color: 'var(--brand-soft-fg)' }}
              />
              <h2 className="text-base font-semibold text-pri">
                Interactive Question Flow Simulator
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-sec">
              Click any answer below to trace step-by-step where each user answer
              branches next.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSimCurrentId(entryNodeId);
              setSimTrail([]);
            }}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart Preview</span>
          </button>
        </div>

        {/* Active Trail Breadcrumb */}
        <div className="subtle-bg flex flex-wrap items-center gap-1.5 rounded-xl border border-def px-3 py-2 text-[12px]">
          <span className="font-semibold text-mut">Path:</span>
          <span className="pill-brand mono rounded-md px-2 py-0.5 font-semibold">
            {entryNodeId}
          </span>
          {simTrail.map((step, i) => (
            <React.Fragment key={`${step.nodeId}-${i}`}>
              <ArrowRight className="h-3 w-3 text-mut" />
              <span className="text-sec">“{step.answerTitle}”</span>
              <ArrowRight className="h-3 w-3 text-mut" />
              <span className="pill-neutral mono rounded-md px-2 py-0.5 font-semibold">
                {step.nextNodeId}
              </span>
            </React.Fragment>
          ))}
        </div>

        {/* Active Step Choices */}
        {simCurrentId === 'COMPLETED' ? (
          <div className="subtle-bg rounded-2xl border border-def p-4 text-xs">
            <p className="font-semibold text-pri">
              Flow Complete → Generates Validation Workspace &amp; Scorecard
            </p>
            <p className="mt-1 text-sec">
              Completed in {simTrail.length} step(s). Click Restart Preview above to
              test another branch.
            </p>
          </div>
        ) : simActiveNode ? (
          <div className="subtle-bg space-y-3 rounded-2xl border border-def p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="mono text-[11.5px] font-semibold text-mut">
                Active Node: {simActiveNode.id}
              </span>
              <button
                type="button"
                onClick={() => handleOpenEdit(simActiveNode)}
                className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold"
              >
                <Edit3 className="h-3 w-3" />
                <span>Edit This Question</span>
              </button>
            </div>
            <p className="text-sm font-semibold text-pri">{simActiveNode.prompt}</p>
            {simActiveNode.type === 'milestone' ? (
              <button
                type="button"
                onClick={() =>
                  handleSimPick('Continue', simActiveNode.defaultNextNodeId)
                }
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <span>Continue → {simActiveNode.defaultNextNodeId}</span>
              </button>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {simActiveNode.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSimPick(opt.title, opt.nextNodeId)}
                    className="btn-ghost flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-pri">
                      {opt.number}. {opt.title}
                    </span>
                    <span className="mono pill-brand shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
                      → {opt.nextNodeId}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Full Phase-by-Phase Decision Tree Map */}
      <div className="space-y-6">
        {PHASE_ORDER.map((phaseGroup) => {
          const phaseNodes = nodes.filter((n) => n.phase === phaseGroup.key);
          if (phaseNodes.length === 0) return null;

          return (
            <div key={phaseGroup.key} className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-mut">
                {phaseGroup.label}
              </h3>

              <div className="grid gap-4 lg:grid-cols-2">
                {phaseNodes.map((node) => {
                  const isInSim = visitedIds.has(node.id);
                  return (
                    <div
                      key={node.id}
                      className={`prism-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5 ${
                        isInSim ? 'ring-1 ring-[var(--brand-solid)]' : ''
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="mono pill-neutral rounded-md px-2 py-0.5 text-[11.5px] font-semibold">
                              {node.id}
                            </span>
                            <span className="pill-brand rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize">
                              {node.type}
                            </span>
                            {node.isCustomized && (
                              <span className="pill-verified rounded-full px-2 py-0.5 text-[11px] font-semibold">
                                Customized
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {node.isCustomized && (
                              <button
                                type="button"
                                onClick={() => handleResetNode(node.id)}
                                title="Reset to built-in default"
                                className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reset</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(node)}
                              className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </div>

                        <p className="text-sm font-semibold text-pri">{node.prompt}</p>
                        {node.subtext && (
                          <p className="text-xs text-sec">{node.subtext}</p>
                        )}
                        {node.incomingFrom && node.incomingFrom.length > 0 && (
                          <p className="mono text-[11px] text-mut">
                            From: {node.incomingFrom.join(', ')}
                          </p>
                        )}
                      </div>

                      {node.type === 'milestone' ? (
                        <div className="subtle-bg flex items-center justify-between rounded-xl border border-def px-3 py-2 text-xs">
                          <span className="text-sec">Next step on Continue</span>
                          <span className="mono pill-brand rounded-md px-2 py-0.5 text-[11.5px] font-semibold">
                            → {node.defaultNextNodeId}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1.5 border-t border-def pt-2.5">
                          {node.options.map((opt) => (
                            <div
                              key={opt.id}
                              className="subtle-bg flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs"
                            >
                              <span className="min-w-0 flex-1 truncate font-medium text-pri">
                                {opt.number}. {opt.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (opt.nextNodeId !== 'COMPLETED') {
                                    setSimCurrentId(opt.nextNodeId);
                                  }
                                }}
                                title={`Branches to ${opt.nextNodeId}`}
                                className="mono pill-brand shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold hover:opacity-85"
                              >
                                → {opt.nextNodeId}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Question Node Editor Modal */}
      {editingNode && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          onClick={() => setEditingNode(null)}
        >
          <form
            onSubmit={handleSaveNode}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="prism-card animate-in max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-def pb-3">
              <div>
                <span className="mono text-[11.5px] font-semibold text-mut">
                  Editing Node: {editingNode.id}
                </span>
                <h3 className="text-base font-semibold text-pri">
                  Edit Question &amp; Branch Targets
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingNode(null)}
                aria-label="Close editor"
                className="rounded-lg p-1.5 text-mut hover:text-pri"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="pill-risk rounded-xl p-2.5 text-xs font-semibold">
                {editError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Question Prompt *
              </label>
              <textarea
                rows={2}
                value={draftPrompt}
                onChange={(e) => setDraftPrompt(e.target.value)}
                className="input-field w-full rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Helper Subtext (Optional)
              </label>
              <input
                type="text"
                value={draftSubtext}
                onChange={(e) => setDraftSubtext(e.target.value)}
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            {draftOptions.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-sec">
                  Answer Options &amp; Next Question Routing
                </p>
                {draftOptions.map((opt, idx) => (
                  <div
                    key={opt.id}
                    className="subtle-bg space-y-2 rounded-2xl border border-def p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-mut">
                          Option #{idx + 1} Title *
                        </label>
                        <input
                          type="text"
                          value={opt.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftOptions((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, title: val } : o,
                              ),
                            );
                          }}
                          className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-mut">
                          When Chosen → Go To
                        </label>
                        <PrismSelect
                          value={opt.nextNodeId}
                          onChange={(nextVal) =>
                            setDraftOptions((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, nextNodeId: nextVal } : o,
                              ),
                            )
                          }
                          options={targetSelectOptions}
                          ariaLabel={`Next node for option ${idx + 1}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-mut">
                        Option Subtitle
                      </label>
                      <input
                        type="text"
                        value={opt.subtitle || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftOptions((prev) =>
                            prev.map((o, i) =>
                              i === idx ? { ...o, subtitle: val } : o,
                            ),
                          );
                        }}
                        className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-3">
              {editingNode.isCustomized ? (
                <button
                  type="button"
                  onClick={() => handleResetNode(editingNode.id)}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset to Default</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNode(null)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Question'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
