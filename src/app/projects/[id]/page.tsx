'use client';

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileText,
  Flag,
  FlaskConical,
  Lightbulb,
  Scale,
  Sparkles,
  Target,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { DecisionTab } from '../../../components/project/DecisionTab';
import { DiscoveryCoachTab } from '../../../components/project/DiscoveryCoachTab';
import { EvidenceVaultTab } from '../../../components/project/EvidenceVaultTab';
import { ExperimentsTab } from '../../../components/project/ExperimentsTab';
import { HypothesesRisksTab } from '../../../components/project/HypothesesRisksTab';
import { InsightsTab } from '../../../components/project/InsightsTab';
import { OverviewTab } from '../../../components/project/OverviewTab';
import { ValidationPlanTab } from '../../../components/project/ValidationPlanTab';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';

const PROJECT_TABS = [
  {
    id: 'overview',
    step: 1,
    label: 'Idea Overview',
    shortDesc: 'Description & business context',
    icon: Lightbulb,
  },
  {
    id: 'discovery',
    step: 2,
    label: 'AI Discovery',
    shortDesc: 'Guided clarification',
    icon: Sparkles,
  },
  {
    id: 'hypotheses',
    step: 3,
    label: 'Hypotheses & Risks',
    shortDesc: 'Assumption management',
    icon: Target,
  },
  {
    id: 'plan',
    step: 4,
    label: 'Validation Plan',
    shortDesc: 'Recommended frameworks',
    icon: BookOpen,
  },
  {
    id: 'experiments',
    step: 5,
    label: 'Experiments',
    shortDesc: 'Execution plans & status',
    icon: FlaskConical,
  },
  {
    id: 'evidence',
    step: 6,
    label: 'Evidence Vault',
    shortDesc: 'Observations & results',
    icon: ClipboardList,
  },
  {
    id: 'insights',
    step: 7,
    label: 'Insights',
    shortDesc: 'Progress & interpretation',
    icon: Scale,
  },
  {
    id: 'decision',
    step: 8,
    label: 'Decision',
    shortDesc: 'Review & next actions',
    icon: Flag,
  },
];

export default function ProjectWorkspacePage() {
  const params = useParams();
  const projectId = params?.id as string;
  const { user, experienceMode, loading: authLoading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [dashboard, setDashboard] = useState<any | null>(null);
  const [hypotheses, setHypotheses] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [evidence, setEvidence] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    } catch (err: any) {
      setError(err.message || 'Failed to load validation project');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        loadWorkspaceData();
      }
    }
  }, [authLoading, user, loadWorkspaceData]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
        Loading validation project workspace...
      </div>
    );
  }

  if (error || !dashboard?.project) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-bold text-rose-800">
            {error || 'Project not found'}
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Workspace
          </Link>
        </div>
      </div>
    );
  }

  const { project, brief } = dashboard;
  const activeTabIndex = PROJECT_TABS.findIndex((t) => t.id === activeTab);
  const prevTab = activeTabIndex > 0 ? PROJECT_TABS[activeTabIndex - 1] : null;
  const nextTab =
    activeTabIndex < PROJECT_TABS.length - 1
      ? PROJECT_TABS[activeTabIndex + 1]
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Project Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Projects
            </Link>
            <span>/</span>
            <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
              {project.category.replace('_', ' ')}
            </span>
            <span>·</span>
            <span>Stage: {project.stage.replace(/_/g, ' ')}</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {project.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700">
            Hypotheses Supported:{' '}
            <strong className="text-emerald-700">
              {dashboard.progressSummary?.statusCounts?.supported || 0}/
              {dashboard.progressSummary?.totalHypotheses || 0}
            </strong>
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700">
            Verified Evidence:{' '}
            <strong className="text-indigo-700">
              {dashboard.progressSummary?.verifiedEvidenceCount || 0}
            </strong>
          </span>
        </div>
      </div>

      {/* Section 10 Progressive Disclosure Navigation:
          - Beginner Mode: Guided 8-Step Sequence Stepper Bar
          - Advanced Mode: Full Left Sidebar + Direct Workspace Panel */}
      {experienceMode === 'beginner' && (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-indigo-100 bg-white p-3 shadow-sm">
          <div className="flex min-w-max items-center gap-2">
            {PROJECT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-left transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive
                        ? 'bg-white text-indigo-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.step}
                  </span>
                  <div>
                    <div className="text-xs font-bold">{tab.label}</div>
                    <div
                      className={`text-[10px] ${
                        isActive ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {tab.shortDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        {/* Advanced Mode Full Sidebar (Section 10) */}
        {experienceMode === 'advanced' && (
          <aside className="w-full shrink-0 lg:w-64">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Validation Workspace (8 Views)
              </div>
              <nav className="mt-1 space-y-1">
                {PROJECT_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 font-bold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <div className="text-xs">{tab.label}</div>
                        <div className="text-[10px] font-normal text-slate-400">
                          {tab.shortDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        )}

        {/* Active Screen Content */}
        <div className="min-w-0 flex-1">
          {activeTab === 'overview' && (
            <OverviewTab
              project={project}
              brief={brief}
              dashboard={dashboard}
              experienceMode={experienceMode}
              onSelectTab={setActiveTab}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeTab === 'discovery' && (
            <DiscoveryCoachTab
              project={project}
              brief={brief}
              experienceMode={experienceMode}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'hypotheses' && (
            <HypothesesRisksTab
              project={project}
              hypotheses={hypotheses}
              experienceMode={experienceMode}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'plan' && (
            <ValidationPlanTab
              project={project}
              recommendations={recommendations}
              experienceMode={experienceMode}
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
              experienceMode={experienceMode}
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
              experienceMode={experienceMode}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsTab
              project={project}
              hypotheses={hypotheses}
              evidence={evidence}
              experienceMode={experienceMode}
              onRefresh={loadWorkspaceData}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'decision' && (
            <DecisionTab
              project={project}
              dashboard={dashboard}
              experienceMode={experienceMode}
              onRefresh={loadWorkspaceData}
            />
          )}

          {/* Guided Step-by-Step Footer Navigation for Beginners */}
          <div className="mt-8 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
            {prevTab ? (
              <button
                type="button"
                onClick={() => setActiveTab(prevTab.id)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>
                  Previous: Step {prevTab.step} ({prevTab.label})
                </span>
              </button>
            ) : (
              <div />
            )}

            {nextTab && (
              <button
                type="button"
                onClick={() => setActiveTab(nextTab.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <span>
                  Next: Step {nextTab.step} ({nextTab.label})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
