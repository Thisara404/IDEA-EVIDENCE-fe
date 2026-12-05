'use client';

import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { DecisionTab } from '../../../components/project/DecisionTab';
import { DiscoveryCoachTab } from '../../../components/project/DiscoveryCoachTab';
import { EvidenceVaultTab } from '../../../components/project/EvidenceVaultTab';
import { ExperimentsTab } from '../../../components/project/ExperimentsTab';
import { GlassSidebarRail } from '../../../components/project/GlassSidebarRail';
import { HypothesesRisksTab } from '../../../components/project/HypothesesRisksTab';
import { InsightsTab } from '../../../components/project/InsightsTab';
import { MobileBottomBar } from '../../../components/project/MobileBottomBar';
import { OverviewTab } from '../../../components/project/OverviewTab';
import { ScorecardTab } from '../../../components/project/ScorecardTab';
import { SettingsTab } from '../../../components/project/SettingsTab';
import { ValidationPlanTab } from '../../../components/project/ValidationPlanTab';
import { PrismSelect } from '../../../components/ui/PrismSelect';
import { WorkspaceSkeleton } from '../../../components/ui/Skeleton';
import { useToast } from '../../../components/ui/ToastProvider';
import { useAppShell } from '../../../context/AppShellContext';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';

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

function WorkspaceContent() {
  const params = useParams();
  const projectId = params?.id as string;
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const {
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

  const loadWorkspaceData = useCallback(async () => {
    if (!projectId) return;
    try {
      const [dash, hyps, recs, tmpls, exps, evids] = await Promise.all([
        api.projects.getDashboard(projectId),
        api.hypotheses.list(projectId),
        api.methodology.getRecommendations(projectId),
        api.methodology.listTemplates(),
        api.experiments.list(projectId),
        api.evidence.list(projectId),
      ]);
      setDashboard(dash);
      setHypotheses(hyps);
      setRecommendations(recs);
      setTemplates(tmpls);
      setExperiments(exps);
      setEvidence(evids);
      setNameDraft(dash?.project?.title || '');
      setActiveProjectId(projectId);
    } catch (err: any) {
      setError(err.message || 'Failed to load validation workspace');
    } finally {
      setLoading(false);
    }
  }, [projectId, setActiveProjectId]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        loadWorkspaceData();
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

  if (authLoading || loading) {
    return <WorkspaceSkeleton />;
  }

  if (error || !dashboard?.project) {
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
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { project, brief, progressSummary, scorecard } = dashboard;
  const verifiedCount = progressSummary?.verifiedEvidenceCount || 0;
  const criticalCount = progressSummary?.unresolvedCriticalRisksCount || 0;
  const scorePercent: number = scorecard?.totalPercent ?? project?.metrics?.scorePercent ?? 0;

  const settingsSectionParam = searchParams.get('section');
  const initialSettingsSection: 'profile' | 'archived' | 'appearance' =
    settingsSectionParam === 'archived'
      ? 'archived'
      : settingsSectionParam === 'appearance'
        ? 'appearance'
        : 'profile';

  const padClass = sidebarPinned ? 'lg:pl-[256px]' : 'lg:pl-[82px]';

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-8">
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
        {/* Slim 1-Row Workspace Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-def pb-4">
          <div className="min-w-0">
            <div className="mb-0.5 flex items-center gap-2 text-xs text-mut">
              <Link href="/dashboard" className="transition hover:text-pri">
                Workspaces
              </Link>
              <span>/</span>
              <span className="font-medium capitalize text-sec">
                {activeTab === 'settings'
                  ? 'Account & Settings'
                  : `Stage · ${project.stage.replace(/_/g, ' ')}`}
              </span>
            </div>

            {activeTab === 'settings' ? (
              <h1 className="truncate text-base font-semibold tracking-tight text-pri sm:text-xl">
                Profile, Archived Workspaces &amp; Settings
              </h1>
            ) : editingName ? (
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
                    setNameDraft(project.title);
                  }}
                  className="btn-ghost rounded-xl px-2.5 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight text-pri sm:text-xl">
                  {project.title}
                </h1>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  title="Rename workspace"
                  className="shrink-0 rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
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

        <div className="animate-in min-w-0">
          {activeTab === 'scorecard' && (
            <ScorecardTab
              project={project}
              scorecard={scorecard}
              hypotheses={hypotheses}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'overview' && (
            <OverviewTab
              project={project}
              brief={brief}
              dashboard={dashboard}
              onSelectTab={setActiveTab}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeTab === 'discovery' && (
            <DiscoveryCoachTab
              project={project}
              brief={brief}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'hypotheses' && (
            <HypothesesRisksTab
              project={project}
              hypotheses={hypotheses}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'plan' && (
            <ValidationPlanTab
              project={project}
              recommendations={recommendations}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'experiments' && (
            <ExperimentsTab
              project={project}
              hypotheses={hypotheses}
              templates={templates}
              experiments={experiments}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'evidence' && (
            <EvidenceVaultTab
              project={project}
              hypotheses={hypotheses}
              experiments={experiments}
              evidence={evidence}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsTab
              project={project}
              hypotheses={hypotheses}
              evidence={evidence}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'decision' && (
            <DecisionTab
              project={project}
              dashboard={dashboard}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab initialSection={initialSettingsSection} />
          )}
        </div>
      </div>

      <MobileBottomBar activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default function ProjectWorkspacePage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <WorkspaceContent />
    </Suspense>
  );
}
