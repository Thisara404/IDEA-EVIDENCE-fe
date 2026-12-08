'use client';

import {
  Activity,
  BarChart3,
  GitBranch,
  Layers,
  Lock,
  Mail,
  Search,
  Send,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { UserAvatar } from '../profile/UserAvatar';
import { useConfirm } from '../ui/ConfirmModal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { WorkspaceSkeleton } from '../ui/Skeleton';
import { useToast } from '../ui/ToastProvider';

const QuestionsMapView = dynamic(
  () => import('./QuestionsMapView').then((m) => m.QuestionsMapView),
  { loading: () => <WorkspaceSkeleton /> },
);

const BenchmarksManagerView = dynamic(
  () => import('./BenchmarksManagerView').then((m) => m.BenchmarksManagerView),
  { loading: () => <WorkspaceSkeleton /> },
);

export type AdminTab =
  | 'overview'
  | 'questions'
  | 'benchmarks'
  | 'users'
  | 'journeys';

export function AdminPortalView({
  initialTab = 'overview',
}: {
  initialTab?: AdminTab;
}) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const [frameworks, setFrameworks] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [trackerData, setTrackerData] = useState<any>({
    trackedUsers: [],
    emailLogs: [],
  });
  const [researchJsonInput, setResearchJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [triggeringEmails, setTriggeringEmails] = useState(false);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ov, usr, fws, tmpls, tracker] = await Promise.all([
        api.admin.getOverview(),
        api.admin.listUsers(),
        api.methodology.listFrameworks(),
        api.methodology.listTemplates(),
        api.notifications.getDropoffTracker(),
      ]);
      setOverview(ov);
      setUsersList(Array.isArray(usr) ? usr : []);
      setFrameworks(Array.isArray(fws) ? fws : []);
      setTemplates(Array.isArray(tmpls) ? tmpls : []);
      setTrackerData(tracker || { trackedUsers: [], emailLogs: [] });
    } catch (err: any) {
      showToast(err.message || 'Could not load admin portal data', 'risk');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else if (isAdmin) {
        loadData();
      } else {
        setLoading(false);
      }
    }
  }, [authLoading, user, isAdmin]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q),
    );
  }, [usersList, userSearch]);

  const handleToggleUserRole = async (targetUser: any) => {
    const nextRole: 'founder' | 'admin' =
      targetUser.role === 'admin' ? 'founder' : 'admin';

    const ok = await confirm({
      title:
        nextRole === 'admin'
          ? 'Promote user to Admin?'
          : 'Change role back to Founder?',
      message:
        nextRole === 'admin'
          ? `Grant full Admin Portal access to ${targetUser.name} (${targetUser.email})? They will need to sign in again for new role claims.`
          : `Remove Admin access from ${targetUser.name} (${targetUser.email})?`,
      confirmLabel: nextRole === 'admin' ? 'Make Admin' : 'Set Founder',
      tone: nextRole === 'admin' ? 'brand' : 'risk',
    });
    if (!ok) return;

    setUpdatingRoleId(targetUser.id);
    try {
      const updated = await api.admin.updateUserRole(targetUser.id, nextRole);
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: updated.role } : u)),
      );
      showToast(
        `${targetUser.name} is now ${updated.role}. They should sign in again to refresh session.`,
        'verified',
      );
    } catch (err: any) {
      showToast(err.message || 'Could not update role', 'risk');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleTriggerDropoffEmails = async () => {
    setTriggeringEmails(true);
    try {
      const res = await api.notifications.triggerDropoffCheck();
      showToast(
        `Scanned ${res.scannedCount} in-progress founder(s); dispatched ${res.dispatchedCount} email(s).`,
        'verified',
      );
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Could not run the drop-off check', 'risk');
    } finally {
      setTriggeringEmails(false);
    }
  };

  const handleImportResearchJson = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = researchJsonInput.trim();
    if (!clean) {
      setJsonError('Paste JSON array or {"nodes": [...]} before importing.');
      return;
    }
    try {
      const parsed = JSON.parse(clean);
      const nodes = Array.isArray(parsed) ? parsed : parsed?.nodes;
      if (!Array.isArray(nodes) || nodes.length === 0) {
        setJsonError('JSON must contain a non-empty array of question nodes.');
        return;
      }
      setJsonError(null);
      const res = await api.onboarding.importQuestions(nodes);
      showToast(
        `Imported ${res.importedCount} custom branching question node(s).`,
        'verified',
      );
      setResearchJsonInput('');
    } catch (err: any) {
      setJsonError(`Invalid JSON: ${err.message}`);
    }
  };

  if (authLoading || loading) {
    return <WorkspaceSkeleton />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <span className="subtle-bg inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-def">
          <Lock className="h-5 w-5 text-mut" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-pri">Admin access required</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-sec">
          This area is protected by role-based access control and is restricted to
          administrator accounts. Sign in with an admin account or configure
          <code className="mono mx-1 rounded px-1 py-0.5 text-[11px]">ADMIN_EMAILS</code>.
        </p>
        <Link
          href="/dashboard"
          className="btn-brand mt-5 inline-block rounded-xl px-4 py-2 text-xs font-semibold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const categoryMap: Record<string, string> = {
    physical_product: 'Shop, Bakery & Physical Product',
    service: 'Local Service & Studio',
    software: 'Software, Website & App',
    marketplace: 'Marketplace & Platform',
  };

  return (
    <div
      className={`mx-auto space-y-6 px-4 py-8 sm:px-6 ${
        activeTab === 'questions' ? 'max-w-[1440px]' : 'max-w-6xl'
      }`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-def pb-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5"
              style={{ color: 'var(--brand-soft-fg)' }}
            />
            <span className="pill-brand rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold">
              RBAC Admin Portal
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-pri">
            Platform Control, Question Flow Map &amp; Users
          </h1>
          <p className="mt-1 text-xs text-sec">
            Same login RBAC session ({user?.email}) · Manage branching assessment
            questions, founder accounts, and drop-off emails.
          </p>
        </div>

        <SegmentedControl
          value={activeTab}
          onChange={(v) => setActiveTab(v as AdminTab)}
          className="scroll-none max-w-full flex-nowrap overflow-x-auto"
          options={[
            {
              value: 'overview',
              label: 'Overview',
              icon: <Activity className="h-3.5 w-3.5" />,
            },
            {
              value: 'questions',
              label: 'Questions Map',
              icon: <GitBranch className="h-3.5 w-3.5" />,
            },
            {
              value: 'benchmarks',
              label: 'Benchmarks',
              icon: <BarChart3 className="h-3.5 w-3.5" />,
            },
            {
              value: 'users',
              label: 'Users & RBAC',
              icon: <Users className="h-3.5 w-3.5" />,
            },
            {
              value: 'journeys',
              label: 'Journeys & Emails',
              icon: <Layers className="h-3.5 w-3.5" />,
            },
          ]}
        />
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: 'Total Accounts',
                value: overview.totalUsers,
                sub: `${overview.adminCount} admin · ${overview.founderCount} founder`,
              },
              {
                label: 'Active Workspaces',
                value: overview.activeWorkspaces,
                sub: `${overview.archivedWorkspaces} archived`,
              },
              {
                label: 'Evidence Records',
                value: overview.totalEvidence,
                sub: `${overview.verifiedEvidence} verified real-world proof`,
              },
              {
                label: 'AI Chats & Surveys',
                value: overview.totalThreads,
                sub: `${overview.surveysInProgress} active · ${overview.surveysCompleted} finished`,
              },
            ].map((card) => (
              <div key={card.label} className="prism-card rounded-2xl p-5">
                <p className="text-xs font-medium text-mut">{card.label}</p>
                <p className="tabular-nums mt-2 text-3xl font-bold text-pri">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-sec">{card.sub}</p>
              </div>
            ))}
          </div>

          <div className="prism-card space-y-4 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-pri">
                  Ventures by Business Type
                </h2>
                <p className="text-xs text-sec">
                  Supports physical shops, bakeries, cafés, local services, and digital tools.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('questions')}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Open Questions Map</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(categoryMap).map(([key, label]) => {
                const count = overview.categories?.[key] || 0;
                return (
                  <div
                    key={key}
                    className="subtle-bg rounded-xl border border-def p-4"
                  >
                    <p className="text-xs font-medium text-sec">{label}</p>
                    <p className="tabular-nums mt-1.5 text-2xl font-bold text-pri">
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE QUESTIONS MAP */}
      {activeTab === 'questions' && <QuestionsMapView />}

      {/* TAB 2B: BENCHMARKS IMPORT / EXPORT & DEFAULTS */}
      {activeTab === 'benchmarks' && <BenchmarksManagerView />}

      {/* TAB 3: USERS & RBAC */}
      {activeTab === 'users' && (
        <div className="prism-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-pri">
                Registered Accounts &amp; Role Access ({filteredUsers.length})
              </h2>
              <p className="text-xs text-sec">
                Promote trusted teammates to Admin or manage founder roles using the same login.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mut" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, role..."
                className="input-field w-full rounded-xl py-2 pl-9 pr-3 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-def text-mut">
                  <th className="py-2.5 pr-4">Account</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Provider</th>
                  <th className="py-2.5 pr-4">Workspaces</th>
                  <th className="py-2.5 pr-4">Stage</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === user?.id;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar user={u} size="xs" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-pri">
                              {u.name} {isSelf ? '(You)' : ''}
                            </p>
                            <p className="truncate text-[11.5px] text-mut">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${
                            u.role === 'admin' ? 'pill-brand' : 'pill-neutral'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-4 capitalize text-sec">
                        {u.authProvider}
                      </td>
                      <td className="tabular-nums py-3 pr-4 font-semibold text-pri">
                        {u.workspaceCount}
                      </td>
                      <td className="mono py-3 pr-4 text-[11.5px] text-sec">
                        {u.currentProcessStage}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf || updatingRoleId === u.id}
                          onClick={() => handleToggleUserRole(u)}
                          className="btn-ghost rounded-xl px-3 py-1.5 text-[11.5px] font-semibold disabled:opacity-45"
                        >
                          {updatingRoleId === u.id
                            ? 'Updating...'
                            : u.role === 'admin'
                              ? 'Revoke Admin'
                              : 'Make Admin'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: JOURNEYS, EMAIL ENGINE & METHODOLOGY */}
      {activeTab === 'journeys' && (
        <div className="space-y-6">
          <div className="prism-card space-y-5 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-pri">
                  Live User Process Tracker &amp; Mid-Process Drop-Off Emails
                </h2>
                <p className="text-xs text-sec">
                  Tracks which exact step each founder is on and whether the
                  assessment is docked in the corner.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTriggerDropoffEmails}
                disabled={triggeringEmails}
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {triggeringEmails
                    ? 'Sending Reminders...'
                    : 'Push Reminder Emails Now'}
                </span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-def text-mut">
                    <th className="py-2 pr-4">Founder</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Current Step</th>
                    <th className="py-2 pr-4">Progress</th>
                    <th className="py-2 pr-4">Corner Docked?</th>
                    <th className="py-2 pr-4">Email Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {(trackerData.trackedUsers || []).map((u: any) => (
                    <tr key={u.surveyId}>
                      <td className="py-2.5 pr-4 font-medium text-pri">
                        {u.name} ({u.email})
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[12.5px] font-semibold ${
                            u.status === 'completed'
                              ? 'pill-verified'
                              : 'pill-unverified'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="mono py-2.5 pr-4 text-[12.5px] text-sec">
                        {u.currentQuestionId}
                      </td>
                      <td className="tabular-nums py-2.5 pr-4 font-semibold text-pri">
                        {u.completionPercentage}%
                      </td>
                      <td className="py-2.5 pr-4 text-sec">
                        {u.isMinimizedToCorner ? 'Yes (Bottom-Right)' : 'No'}
                      </td>
                      <td className="py-2.5 pr-4 text-sec">
                        {u.dropOffEmailStatus}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(trackerData.emailLogs || []).length > 0 && (
              <div className="border-t border-def pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-pri">
                  <Mail className="h-3.5 w-3.5" />
                  <span>
                    Sent Re-Engagement Emails ({trackerData.emailLogs.length})
                  </span>
                </h3>
                <div className="mt-2 space-y-2">
                  {trackerData.emailLogs.slice(0, 5).map((log: any) => (
                    <div
                      key={log._id}
                      className="subtle-bg flex flex-wrap items-center justify-between gap-2 rounded-xl border border-def px-3.5 py-2 text-xs"
                    >
                      <div className="text-sec">
                        <strong className="text-pri">{log.recipientEmail}</strong> —{' '}
                        {log.subject} (Stopped at:{' '}
                        <code className="mono rounded bg-black/20 px-1 text-pri">
                          {log.stoppedAtStep}
                        </code>
                        )
                      </div>
                      <span className="text-[12.5px] text-mut">
                        Provider: {log.provider} · {log.deliveryStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleImportResearchJson}
            noValidate
            className="prism-card space-y-3 rounded-2xl p-6"
          >
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-pri" />
              <h2 className="text-base font-semibold text-pri">
                Bulk Import Adaptive Branching Questions JSON
              </h2>
            </div>
            <p className="text-xs text-sec">
              Paste JSON output to dynamically add or override assessment nodes (persisted across restarts).
            </p>
            <textarea
              rows={4}
              value={researchJsonInput}
              onChange={(e) => {
                setResearchJsonInput(e.target.value);
                if (jsonError) setJsonError(null);
              }}
              placeholder='{"nodes": [{"id": "custom_node", "type": "question", "phase": "idea_branch", "prompt": "...", "options": [...]}]}'
              className="input-field mono w-full rounded-xl p-3 text-xs"
            />
            {jsonError && (
              <p className="text-xs font-medium" style={{ color: 'var(--risk-fg)' }}>
                {jsonError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!researchJsonInput.trim()}
                className="btn-brand rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Import Question Nodes
              </button>
            </div>
          </form>

          <div className="prism-card space-y-4 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-pri">
              Curated Validation Frameworks ({frameworks.length}) &amp; Experiment
              Templates ({templates.length})
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              {frameworks.map((fw) => (
                <div
                  key={fw.slug}
                  className="subtle-bg rounded-xl border border-def p-4 text-xs"
                >
                  <span className="pill-brand rounded px-2 py-0.5 font-semibold">
                    v{fw.version} · {fw.targetDimensions?.join(', ')}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-pri">{fw.name}</h3>
                  <p className="mt-1 text-sec">{fw.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
