'use client';

import { Pencil } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { MobileBottomBar } from '../../../components/project/MobileBottomBar';
import { ScorecardTab } from '../../../components/project/ScorecardTab';
import { PrismSelect } from '../../../components/ui/PrismSelect';
import { useToast } from '../../../components/ui/ToastProvider';
import { useAppShell } from '../../../context/AppShellContext';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';

function TabLoadingFallback() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="skeleton h-32 rounded-2xl border border-def" />
        <div className="skeleton h-32 rounded-2xl border border-def" />
        <div className="skeleton h-32 rounded-2xl border border-def" />
      </div>
      <div className="skeleton h-64 rounded-3xl border border-def" />
    </div>
  );
}

const GlassSidebarRail = dynamic(
  () =>
    import('../../../components/project/GlassSidebarRail').then(
      (m) => m.GlassSidebarRail,
    ),
  { ssr: false },
);

const OverviewTab = dynamic(
  () =>
    import('../../../components/project/OverviewTab').then((m) => m.OverviewTab),
  { loading: () => <TabLoadingFallback /> },
);

const DiscoveryCoachTab = dynamic(
  () =>
    import('../../../components/project/DiscoveryCoachTab').then(
      (m) => m.DiscoveryCoachTab,
    ),
  { loading: () => <TabLoadingFallback /> },
);

const HypothesesRisksTab = dynamic(
  () =>
    import('../../../components/project/HypothesesRisksTab').then(
      (m) => m.HypothesesRisksTab,
    ),
  { loading: () => <TabLoadingFallback /> },
);

const ValidationPlanTab = dynamic(
  () =>
    import('../../../components/project/ValidationPlanTab').then(
      (m) => m.ValidationPlanTab,
    ),
  { loading: () => <TabLoadingFallback /> },
);

const ExperimentsTab = dynamic(
  () =>
    import('../../../components/project/ExperimentsTab').then(
      (m) => m.ExperimentsTab,
    ),
  { loading: () => <TabLoadingFallback /> },
);

const EvidenceVaultTab = dynamic(
  () =>
    import('../../../components/project/EvidenceVaultTab').then(
      (m) => m.EvidenceVaultTab,
    ),
  { loading: () => <TabLoadingFallback /> },
);

const InsightsTab = dynamic(
  () =>
    import('../../../components/project/InsightsTab').then((m) => m.InsightsTab),
  { loading: () => <TabLoadingFallback /> },
);

const DecisionTab = dynamic(
  () =>
    import('../../../components/project/DecisionTab').then((m) => m.DecisionTab),
  { loading: () => <TabLoadingFallback /> },
);

const SettingsTab = dynamic(
  () =>
    import('../../../components/project/SettingsTab').then((m) => m.SettingsTab),
  { loading: () => <TabLoadingFallback /> },
);

const ALL_VIEW_OPTIONS = [
  { value: 'scorecard', label: 'Clarify · Validation Score' },
  { value: 'overview', label: 'Clarify · Idea Brief' },
  { value: 'discovery', label: 'Clarify · AI Discovery' },
  { value: 'hypotheses', label: 'Clarify · Hypotheses & Risks' },
  { value: 'plan', label: 'Test · Validation Plan' },
  { value: 'experiments', label: 'Test · Experiments' },
  { value: 'evidence', label: 'Test · Evidence Vault' },
  { value: 'insights', label: 'Decide · Insights' },
  { value: 'decision', label: 'Decide · Decision & Report' },
  { value: 'settings', label: 'Account · Profile, Archived & Settings' },
];

function WorkspaceShellHeaderFallback() {
  return (
    <div className="w-full px-3.5 py-4 pb-24 sm:px-5 lg:px-4 lg:py-4 lg:pb-8">
      <div className="lg:pl-[70px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-def pb-4">
          <div>
            <div className="mb-0.5 flex items-center gap-2 text-xs text-mut">
              <span>Workspaces</span>
              <span>/</span>
              <span className="font-medium text-sec">Validation Workspace</span>
            </div>
            <h1 className="text-base font-semibold tracking-tight text-pri sm:text-xl">
              Validation Workspace
            </h1>
          </div>
        </div>
        <TabLoadingFallback />
      </div>
    </div>
  );
}

function WorkspaceContent() {
  const params = useParams();
  const projectId = params?.id as string;
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const {
    projects,
    archivedProjects,
    refreshProjects,
    setActiveProjectId,
    workspaceRefreshNonce,
  } = useAppShell();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<string>('scorecard');
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(false);
  const [editingName, setEditingName] = useState<boolean>(false);
  const [nameDraft, setNameDraft] = useState<string>('');
  const [dashboard, setDashboard] = useState<any | null>(null);
  const [hypotheses, setHypotheses] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [evidence, setEvidence] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab && ALL_VIEW_OPTIONS.some((o) => o.value === qTab)) {
      setActiveTab(qTab);
    }
  }, [searchParams]);

  // Hydrate cached workspace dashboard immediately on repeat opens
  useEffect(() => {
    if (!projectId || typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(`idea_evidence_ws_cache_${projectId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.dashboard?.project?._id === projectId) {
          setDashboard(parsed.dashboard);
          if (Array.isArray(parsed.hypotheses)) setHypotheses(parsed.hypotheses);
          setNameDraft(parsed.dashboard.project.title || '');
          setLoading(false);
        }
      }
    } catch {
      // ignore cache parse errors
    }
  }, [projectId]);

  const loadWorkspaceData = useCallback(async () => {
    if (!projectId) return;
    setError('');
    try {
      // Stage 1: Fetch core dashboard + hypotheses first so Scorecard renders fast on mobile
      const [dash, hyps] = await Promise.all([
        api.projects.getDashboard(projectId),
        api.hypotheses.list(projectId),
      ]);
      setDashboard(dash);
      setHypotheses(hyps || []);
      setNameDraft(dash?.project?.title || '');
      setActiveProjectId(projectId);
      setLoading(false);

      if (typeof window !== 'undefined' && dash?.project) {
        try {
          localStorage.setItem(
            `idea_evidence_ws_cache_${projectId}`,
            JSON.stringify({ dashboard: dash, hypotheses: hyps || [] }),
          );
        } catch {
          // ignore storage quota errors
        }
      }

      // Stage 2: Load secondary tab collections in background without blocking Scorecard paint
      void Promise.all([
        api.methodology.getRecommendations(projectId).catch(() => []),
        api.methodology.listTemplates().catch(() => []),
        api.experiments.list(projectId).catch(() => []),
        api.evidence.list(projectId).catch(() => []),
      ]).then(([recs, tmpls, exps, evids]) => {
        setRecommendations(recs || []);
        setTemplates(tmpls || []);
        setExperiments(exps || []);
        setEvidence(evids || []);
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load validation workspace');
      setLoading(false);
    }
  }, [projectId, setActiveProjectId]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        void loadWorkspaceData();
      }
    }
  }, [authLoading, user, loadWorkspaceData, router, workspaceRefreshNonce]);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameDraft.trim();
    if (!clean || !dashboard?.project) return;
    try {
      await api.projects.update(dashboard.project._id, { title: clean });
      setEditingName(false);
      await Promise.all([loadWorkspaceData(), refreshProjects()]);
      showToast('Workspace renamed', 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not rename workspace', 'risk');
    }
  };

  const cachedListProject = projects.find((p) => p._id === projectId);

  if (!authLoading && !loading && (error || !dashboard?.project)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="prism-card rounded-3xl p-8 text-center">
          <p
            className="text-sm font-semibold"
            style={{ color: 'var(--risk-fg)' }}
          >
            {error || 'Workspace not found'}
          </p>
          <Link
            href="/dashboard"
            className="btn-brand mt-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const project = dashboard?.project || cachedListProject || null;
  const brief = dashboard?.brief || null;
  const progressSummary = dashboard?.progressSummary || null;
  const scorecard = dashboard?.scorecard || null;

  const verifiedCount =
    progressSummary?.verifiedEvidenceCount ??
    project?.metrics?.verifiedEvidence ??
    0;
  const criticalCount = progressSummary?.unresolvedCriticalRisksCount ?? 0;
  const scorePercent: number =
    scorecard?.totalPercent ?? project?.metrics?.scorePercent ?? 0;
  const stageLabel = project?.stage
    ? `Stage · ${String(project.stage).replace(/_/g, ' ')}`
    : 'Validation Workspace';
  const headerTitle = project?.title || 'Validation Workspace';

  const settingsSectionParam = searchParams.get('section');
  const initialSettingsSection: 'profile' | 'archived' | 'appearance' =
    settingsSectionParam === 'archived'
      ? 'archived'
      : settingsSectionParam === 'appearance'
        ? 'appearance'
        : 'profile';

  const padClass = sidebarPinned ? 'lg:pl-[248px]' : 'lg:pl-[70px]';
  const showBodySkeleton = !dashboard?.project;

  return (
    <div className="w-full px-3.5 py-4 pb-24 sm:px-5 lg:px-4 lg:py-4 lg:pb-8">
      <GlassSidebarRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pinned={sidebarPinned}
        onTogglePin={() => setSidebarPinned((p) => !p)}
        scorePercent={scorePercent}
        hypothesesCount={hypotheses.length}
        experimentsCount={experiments.length}
        verifiedEvidenceCount={verifiedCount}
        archivedCount={archivedProjects.length}
      />

      <div className={`${padClass} transition-all duration-200`}>
        {/* Slim 1-Row Workspace Header (SSR-visible immediately for instant LCP) */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-def pb-4">
          <div className="min-w-0">
            <div className="mb-0.5 flex items-center gap-2 text-xs text-mut">
              <Link href="/dashboard" className="transition hover:text-pri">
                Workspaces
              </Link>
              <span>/</span>
              <span className="font-medium capitalize text-sec">
                {activeTab === 'settings' ? 'Account & Settings' : stageLabel}
              </span>
            </div>

            {activeTab === 'settings' ? (
              <h1 className="truncate text-base font-semibold tracking-tight text-pri sm:text-xl">
                Profile, Archived Workspaces &amp; Settings
              </h1>
            ) : editingName && dashboard?.project ? (
              <form
                onSubmit={handleRenameSubmit}
                className="mt-0.5 flex items-center gap-2"
              >
                <input
                  type="text"
                  required
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="input-field w-64 rounded-xl px-3 py-1.5 text-sm font-semibold sm:w-80"
                />
                <button
                  type="submit"
                  className="btn-brand rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameDraft(dashboard.project.title);
                  }}
                  className="btn-ghost rounded-xl px-2.5 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight text-pri sm:text-xl">
                  {headerTitle}
                </h1>
                {dashboard?.project && (
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    title="Rename workspace"
                    aria-label="Rename workspace"
                    className="shrink-0 rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {activeTab !== 'settings' && (
            <div className="tabular-nums flex flex-wrap items-center gap-2 text-[13px]">
              <span
                className={`${criticalCount > 0 ? 'pill-risk' : 'pill-neutral'} rounded-full px-2.5 py-1 font-medium`}
              >
                {criticalCount} critical {criticalCount === 1 ? 'risk' : 'risks'}
              </span>
              <span
                className={`${verifiedCount > 0 ? 'pill-verified' : 'pill-neutral'} rounded-full px-2.5 py-1 font-medium`}
              >
                {verifiedCount} verified evidence
              </span>
            </div>
          )}
        </div>

        {/* Mobile View Switcher */}
        <div className="mb-4 lg:hidden">
          <PrismSelect
            value={activeTab}
            onChange={setActiveTab}
            options={ALL_VIEW_OPTIONS}
            ariaLabel="Switch workspace view"
          />
        </div>

        <div className="min-w-0">
          {showBodySkeleton && activeTab !== 'settings' ? (
            <TabLoadingFallback />
          ) : (
            <>
              {activeTab === 'scorecard' && (
                <ScorecardTab
                  project={dashboard.project}
                  brief={brief}
                  scorecard={scorecard}
                  hypotheses={hypotheses}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'overview' && (
                <OverviewTab
                  project={dashboard.project}
                  brief={brief}
                  dashboard={dashboard}
                  onSelectTab={setActiveTab}
                  onRefresh={loadWorkspaceData}
                />
              )}

              {activeTab === 'discovery' && (
                <DiscoveryCoachTab
                  project={dashboard.project}
                  brief={brief}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'hypotheses' && (
                <HypothesesRisksTab
                  project={dashboard.project}
                  hypotheses={hypotheses}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'plan' && (
                <ValidationPlanTab
                  project={dashboard.project}
                  recommendations={recommendations}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'experiments' && (
                <ExperimentsTab
                  project={dashboard.project}
                  hypotheses={hypotheses}
                  templates={templates}
                  experiments={experiments}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'evidence' && (
                <EvidenceVaultTab
                  project={dashboard.project}
                  hypotheses={hypotheses}
                  experiments={experiments}
                  evidence={evidence}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'insights' && (
                <InsightsTab
                  project={dashboard.project}
                  hypotheses={hypotheses}
                  evidence={evidence}
                  onRefresh={loadWorkspaceData}
                  onSelectTab={setActiveTab}
                />
              )}

              {activeTab === 'decision' && (
                <DecisionTab
                  project={dashboard.project}
                  dashboard={dashboard}
                  onRefresh={loadWorkspaceData}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsTab initialSection={initialSettingsSection} />
              )}
            </>
          )}
        </div>
      </div>

      <MobileBottomBar activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default function ProjectWorkspacePage() {
  return (
    <Suspense fallback={<WorkspaceShellHeaderFallback />}>
      <WorkspaceContent />
    </Suspense>
  );
}
