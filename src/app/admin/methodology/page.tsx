'use client';

import { Lock, Mail, Send, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { WorkspaceSkeleton } from '../../../components/ui/Skeleton';
import { useToast } from '../../../components/ui/ToastProvider';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';

export default function MethodologyAdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [frameworks, setFrameworks] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [trackerData, setTrackerData] = useState<any>({
    trackedUsers: [],
    emailLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [researchJsonInput, setResearchJsonInput] = useState('');
  const [triggeringEmails, setTriggeringEmails] = useState(false);
  // The server enforces this too (AdminGuard); the check here only avoids doomed requests.
  const isAdmin = user?.role === 'admin';

  const loadData = async () => {
    setLoading(true);
    try {
      const [fws, tmpls, tracker] = await Promise.all([
        api.methodology.listFrameworks(),
        api.methodology.listTemplates(),
        api.notifications.getDropoffTracker(),
      ]);
      setFrameworks(fws);
      setTemplates(tmpls);
      setTrackerData(tracker);
    } catch (err: any) {
      showToast(err.message || 'Could not load admin data', 'risk');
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
    try {
      const parsed = JSON.parse(researchJsonInput);
      const nodes = Array.isArray(parsed) ? parsed : parsed.nodes;
      const res = await api.onboarding.importQuestions(nodes);
      showToast(
        `Imported ${res.importedCount} custom branching question node(s).`,
        'verified',
      );
      setResearchJsonInput('');
    } catch (err: any) {
      showToast(`Error importing JSON: ${err.message}`, 'risk');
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
        <p className="mt-1.5 text-xs text-sec">
          This page shows every founder&apos;s journey and can email users, so it is
          limited to admin accounts.
        </p>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="btn-brand mt-5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="border-b border-def pb-5">
        <h1 className="text-2xl font-semibold text-pri">
          User Journey Tracker, Drop-Off Email Engine &amp; Methodology Library
        </h1>
        <p className="mt-1 text-xs text-sec">
          Monitor every founder&apos;s onboarding step, push reminder emails to
          users who stopped mid-process, and import branching questions.
        </p>
      </div>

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
        className="prism-card space-y-3 rounded-2xl p-6"
      >
        <div className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-pri" />
          <h2 className="text-base font-semibold text-pri">
            Import Adaptive Branching Questions JSON
          </h2>
        </div>
        <p className="text-xs text-sec">
          Paste JSON output generated by your research agents to dynamically add
          or override branching assessment nodes.
        </p>
        <textarea
          rows={4}
          value={researchJsonInput}
          onChange={(e) => setResearchJsonInput(e.target.value)}
          placeholder='{"nodes": [{"id": "custom_node", "type": "question", "phase": "idea_branch", "prompt": "...", "options": [...]}]}'
          className="input-field mono w-full rounded-xl p-3 text-xs"
        />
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
  );
}
