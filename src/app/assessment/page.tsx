'use client';

import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { WorkspaceSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getVerdict } from '../../lib/score-utils';
import { validateMeaningfulText } from '../../lib/validation';

function AssessmentContent() {
  const { user, loading: authLoading } = useAuth();
  const {
    activeProjectId,
    activeProjects,
    surveyState,
    setSurveyState,
    refreshProjects,
  } = useAppShell();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [selectedOptId, setSelectedOptId] = useState<string>('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [loadingScenarios, setLoadingScenarios] = useState(false);
  const [customScenarios, setCustomScenarios] = useState<any[] | null>(null);
  const [customTopicLabel, setCustomTopicLabel] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completedProjectInfo, setCompletedProjectInfo] = useState<{
    projectId: string;
    title: string;
    scorePercent: number;
  } | null>(null);
  const lastInitKeyRef = useRef<string>('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    const initKey = `${user.id || user.email}:${searchParams.toString()}`;
    if (lastInitKeyRef.current === initKey) return;
    lastInitKeyRef.current = initKey;

    const init = async () => {
      setLoading(true);
      try {
        const isNew = searchParams.get('new') === '1';
        const seed = searchParams.get('seed') || '';
        let state;
        if (isNew) {
          state = await api.onboarding.reset(seed || undefined);
        } else {
          state = await api.onboarding.getState();
          if (state.status === 'completed') {
            state = await api.onboarding.reset(seed || undefined);
          } else if (state.isMinimizedToCorner) {
            state = await api.onboarding.toggleMinimize(false);
          }
        }
        setSurveyState(state);
      } catch (err: any) {
        showToast(err.message || 'Could not load Idea Assessment', 'risk');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user, searchParams]);

  const node = surveyState?.currentNode;

  useEffect(() => {
    setSelectedOptId('');
    setCustomOpen(false);
    setCustomInput('');
    setCustomError(null);
    setCustomScenarios(null);
    setCustomTopicLabel('');
  }, [surveyState?.currentQuestionId]);

  const submitSelection = async (
    optId?: string,
    customTextOverride?: string,
  ) => {
    if (!node || submitting) return;
    setSubmitting(true);
    try {
      const updated = await api.onboarding.submitAnswer({
        questionId: node.id,
        selectedOptionId: customTextOverride ? undefined : optId,
        customAnswerText: customTextOverride || undefined,
      });
      setSurveyState(updated);

      if (updated.status === 'completed' && updated.projectId) {
        await refreshProjects();
        const createdProj = await api.projects
          .get(updated.projectId)
          .catch(() => null);
        setCompletedProjectInfo({
          projectId: updated.projectId,
          title:
            createdProj?.project?.title || 'Your New Validation Workspace',
          scorePercent: 52,
        });
      }
    } catch (err: any) {
      showToast(err.message || 'Could not save answer', 'risk');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOptionClick = (optId: string) => {
    if (submitting) return;
    setSelectedOptId(optId);
    void submitSelection(optId);
  };

  // Keyboard shortcuts 1-4 for numbered cards
  useEffect(() => {
    if (!node || customOpen || completedProjectInfo || loadingScenarios) return;
    const items = customScenarios || node.options || [];
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const target = items[idx];
        if (!target) return;
        if (customScenarios) {
          setSelectedOptId(target.id);
          void submitSelection(undefined, `${customTopicLabel}: ${target.title}`);
        } else {
          handleOptionClick(target.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    node,
    customOpen,
    customScenarios,
    completedProjectInfo,
    loadingScenarios,
    customTopicLabel,
  ]);

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customInput.trim();
    const check = validateMeaningfulText(clean, {
      minChars: 3,
      label: 'Custom answer',
    });
    if (!check.valid) {
      setCustomError(check.error || 'Please describe your answer clearly.');
      return;
    }
    if (!node) return;
    setCustomError(null);
    setLoadingScenarios(true);
    setCustomTopicLabel(clean);
    setCustomOpen(false);
    try {
      const res = await api.onboarding.generateCustomScenarios(node.id, clean);
      setCustomScenarios(res.scenarios || []);
    } catch {
      await submitSelection(undefined, clean);
    } finally {
      setLoadingScenarios(false);
    }
  };

  const handlePauseAndDock = async () => {
    try {
      const updated = await api.onboarding.toggleMinimize(true);
      setSurveyState(updated);
    } catch {
      // still navigate
    }
    showToast(
      'Assessment paused — resume anytime from the bottom-right dock',
      'brand',
    );
    const target = activeProjectId || activeProjects[0]?._id;
    router.push(target ? `/projects/${target}` : '/dashboard');
  };

  const handleBack = async () => {
    if (!surveyState?.canGoBack || submitting) return;
    setSubmitting(true);
    try {
      const updated = await api.onboarding.stepBack();
      setSurveyState(updated);
    } finally {
      setSubmitting(false);
    }
  };

  // Completion Handoff Screen
  if (completedProjectInfo) {
    const verdict = getVerdict(completedProjectInfo.scorePercent);
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="prism-card animate-in space-y-6 rounded-3xl p-8 text-center">
          <div className="pill-verified mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <Check className="h-7 w-7" />
          </div>
          <div>
            <span
              className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${verdict.pill}`}
            >
              Baseline Readiness: {completedProjectInfo.scorePercent}% ·{' '}
              {verdict.label}
            </span>
            <h1 className="text-2xl font-semibold text-pri">
              {completedProjectInfo.title.split('—')[0].trim()} is Ready
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-sec">
              We named your workspace{' '}
              <strong className="text-pri">
                {completedProjectInfo.title}
              </strong>{' '}
              based on your idea—you can rename it anytime inside the workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(`/projects/${completedProjectInfo.projectId}`)
            }
            className="btn-brand inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold"
          >
            <span>Open Validation Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const pct = surveyState?.completionPercentage || 10;
  const isInitialLoading = (authLoading || loading) && !node;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      {/* Top Bar: Back, Progress %, Pause & Dock */}
      <div className="mb-8 space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={!surveyState?.canGoBack || submitting}
            onClick={handleBack}
            className="btn-ghost flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <span className="tabular-nums text-xs text-mut">
            Step {surveyState?.currentStepIndex || 1} of{' '}
            {surveyState?.estimatedTotalSteps || 11} · {pct}%
          </span>

          <button
            type="button"
            onClick={handlePauseAndDock}
            className="btn-ghost rounded-xl px-3 py-1.5 text-xs font-semibold text-sec"
          >
            Pause &amp; Dock
          </button>
        </div>

        <div className="subtle-bg h-1.5 w-full overflow-hidden rounded-full">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background:
                'var(--brand-solid)',
            }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="prism-card rounded-3xl p-6 sm:p-9">
        {loadingScenarios ? (
          <div className="space-y-4 py-4">
            <div
              className="flex items-center gap-2 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <span
                className="live-dot h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--verified-solid)' }}
              />
              <span>
                Generating tailored scenarios for &ldquo;{customTopicLabel}
                &rdquo;...
              </span>
            </div>
            <div className="skeleton h-7 w-3/4 rounded-xl" />
            <div className="space-y-3 pt-2">
              <div className="skeleton h-16 w-full rounded-2xl" />
              <div className="skeleton h-16 w-full rounded-2xl" />
              <div className="skeleton h-16 w-full rounded-2xl" />
            </div>
          </div>
        ) : customScenarios ? (
          <div className="animate-in space-y-6">
            <div>
              <span className="pill-verified mb-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold">
                Tailored Scenarios
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-pri">
                Which scenario matches &ldquo;{customTopicLabel}&rdquo; best?
              </h1>
              <p className="mt-1.5 text-xs text-sec">
                Choose the closest angle so we can calibrate your baseline risks
              </p>
            </div>

            <div className="space-y-3">
              {customScenarios.map((sc: any) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    if (submitting) return;
                    setSelectedOptId(sc.id);
                    void submitSelection(
                      undefined,
                      `${customTopicLabel}: ${sc.title}`,
                    );
                  }}
                  className={`survey-option flex w-full items-start gap-3.5 rounded-2xl p-4 text-left ${
                    selectedOptId === sc.id ? 'selected' : ''
                  }`}
                >
                  <span className="mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-def text-xs font-semibold text-mut">
                    {sc.number}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-pri">
                      {sc.title}
                    </div>
                    <div className="mt-0.5 text-xs text-sec">
                      {sc.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : node?.type === 'milestone' ? (
          <div className="animate-in space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-pri">
                {node.prompt}
              </h1>
              {node.subtext && (
                <p className="mt-2 text-sm text-sec">{node.subtext}</p>
              )}
            </div>

            <div className="subtle-bg space-y-3.5 rounded-2xl border border-def p-5">
              {(node.milestoneBullets || []).map((b: any, i: number) => (
                <div
                  key={i}
                  className="flex items-start gap-3 border-b border-def pb-3 last:border-none last:pb-0"
                >
                  <span className="btn-brand mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-pri">{b.title}</div>
                    <div className="text-xs text-sec">{b.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitSelection('continue')}
                className="btn-brand inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-xs font-semibold"
              >
                <span>{submitting ? 'Continuing...' : 'Continue'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : node ? (
          <div className="animate-in space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-pri sm:text-3xl">
                {node.prompt}
              </h1>
              {node.subtext && (
                <p className="mt-2 text-sm text-sec">{node.subtext}</p>
              )}
            </div>

            <div className="space-y-3">
              {(node.options || []).map((opt: any) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleOptionClick(opt.id)}
                  className={`survey-option flex w-full items-start gap-3.5 rounded-2xl p-4 text-left ${
                    selectedOptId === opt.id ? 'selected' : ''
                  }`}
                >
                  <span className="mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-def text-xs font-semibold text-mut">
                    {opt.number}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-pri">
                        {opt.title}
                      </span>
                      {opt.tag && (
                        <span className="text-[12.5px] font-medium text-mut">
                          {opt.tag}
                        </span>
                      )}
                    </div>
                    {opt.subtitle && (
                      <div className="mt-0.5 text-xs text-sec">
                        {opt.subtitle}
                      </div>
                    )}
                  </div>
                </button>
              ))}

              {node.allowCustomInput &&
                (!customOpen ? (
                  <button
                    type="button"
                    onClick={() => setCustomOpen(true)}
                    className="btn-ghost flex w-full items-center gap-3.5 rounded-2xl p-4 text-left text-sm font-medium text-sec"
                  >
                    <span className="mono flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-def text-xs font-semibold text-mut">
                      +
                    </span>
                    <span>
                      {node.customInputPlaceholder ||
                        'Something else (describe in your own words)'}
                    </span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleCustomSubmit}
                    noValidate
                    className="subtle-bg space-y-3 rounded-2xl border border-def p-4"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={customInput}
                      onChange={(e) => {
                        setCustomInput(e.target.value);
                        if (customError) setCustomError(null);
                      }}
                      placeholder={
                        node.customInputPlaceholder ||
                        'Describe your exact situation...'
                      }
                      className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    {customError && (
                      <p className="text-xs font-medium" style={{ color: 'var(--risk-fg)' }}>
                        {customError}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCustomOpen(false)}
                        className="btn-ghost rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-brand rounded-xl px-4 py-1.5 text-xs font-semibold"
                      >
                        Generate Scenarios →
                      </button>
                    </div>
                  </form>
                ))}
            </div>

            <div className="flex items-center justify-between border-t border-def pt-4 text-[12.5px] text-mut">
              <span className="hidden sm:inline">Tip: Press keys 1–4 to pick faster</span>
              <span>{submitting ? 'Saving answer…' : 'Tap any option to advance'}</span>
            </div>
          </div>
        ) : isInitialLoading ? (
          <div className="space-y-5 py-2">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-pri sm:text-3xl">
                Step-by-Step Idea Assessment
              </h1>
              <p className="mt-2 text-sm text-sec">
                Preparing your personalized validation questions…
              </p>
            </div>
            <div className="space-y-3 pt-1">
              <div className="skeleton h-16 w-full rounded-2xl" />
              <div className="skeleton h-16 w-full rounded-2xl" />
              <div className="skeleton h-16 w-full rounded-2xl" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function AssessmentPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AssessmentContent />
    </Suspense>
  );
}
