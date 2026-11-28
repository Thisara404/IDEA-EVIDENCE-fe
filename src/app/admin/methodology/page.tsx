'use client';

import {
  BookOpen,
  Clock,
  FlaskConical,
  Mail,
  Plus,
  Save,
  Send,
  Upload,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';

export default function MethodologyAdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [frameworks, setFrameworks] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [trackerData, setTrackerData] = useState<any>({
    trackedUsers: [],
    emailLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [editingFramework, setEditingFramework] = useState<any | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<any | null>(null);
  const [researchJsonInput, setResearchJsonInput] = useState('');
  const [triggeringEmails, setTriggeringEmails] = useState(false);
  const [message, setMessage] = useState('');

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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        loadData();
      }
    }
  }, [authLoading, user]);

  const handleTriggerDropoffEmails = async () => {
    setTriggeringEmails(true);
    setMessage('');
    try {
      const res = await api.notifications.triggerDropoffCheck();
      setMessage(
        `Scanned ${res.scannedCount} in-progress user(s) and dispatched ${res.dispatchedCount} re-engagement reminder email(s).`,
      );
      await loadData();
    } finally {
      setTriggeringEmails(false);
    }
  };

  const handleImportResearchJson = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    try {
      const parsed = JSON.parse(researchJsonInput);
      const nodes = Array.isArray(parsed) ? parsed : parsed.nodes;
      const res = await api.onboarding.importQuestions(nodes);
      setMessage(
        `Imported ${res.importedCount} custom branching question node(s) into the live survey engine.`,
      );
      setResearchJsonInput('');
    } catch (err: any) {
      setMessage(`Error importing JSON: ${err.message}`);
    }
  };

  const handleSaveFramework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFramework) return;
    await api.methodology.upsertFramework(editingFramework);
    setMessage(`Saved framework "${editingFramework.name}"`);
    setEditingFramework(null);
    loadData();
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;
    await api.methodology.upsertTemplate(editingTemplate);
    setMessage(`Saved experiment template "${editingTemplate.name}"`);
    setEditingTemplate(null);
    loadData();
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-xs text-slate-400">
        Loading Journey Tracker & Methodology Admin...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900">
          User Journey Tracker, Drop-Off Email Engine & Methodology Library
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Monitor every user&apos;s exact onboarding/validation step, push reminder
          emails to users who stopped mid-process, and import branching questions from
          your external research agents.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs font-semibold text-slate-900">
          {message}
        </div>
      )}

      {/* 1. User Process Step Tracker & Drop-Off Re-Engagement Email Push */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live User Process Tracker & Mid-Process Drop-Off Emails
            </h2>
            <p className="text-xs text-slate-500">
              Tracks which exact step or question each founder is on (including
              whether they minimized the survey to the bottom-right corner).
            </p>
          </div>
          <button
            type="button"
            onClick={handleTriggerDropoffEmails}
            disabled={triggeringEmails}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              {triggeringEmails
                ? 'Sending Reminders...'
                : 'Push Reminder Emails to Paused Users Now'}
            </span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Founder</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Current Step / Question</th>
                <th className="py-2 pr-4">Progress</th>
                <th className="py-2 pr-4">Corner Docked?</th>
                <th className="py-2 pr-4">Email Reminder Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(trackerData.trackedUsers || []).map((u: any) => (
                <tr key={u.surveyId}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">
                    {u.name} ({u.email})
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-700">
                    {u.currentQuestionId}
                  </td>
                  <td className="py-2.5 pr-4 font-bold text-slate-900">
                    {u.completionPercentage}%
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {u.isMinimizedToCorner ? 'Yes (Bottom-Right)' : 'No'}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {u.dropOffEmailStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dispatched Email Outbox Log */}
        {(trackerData.emailLogs || []).length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Mail className="h-3.5 w-3.5" />
              <span>Sent Re-Engagement Emails ({trackerData.emailLogs.length})</span>
            </h3>
            <div className="mt-2 space-y-2">
              {trackerData.emailLogs.slice(0, 5).map((log: any) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
                >
                  <div>
                    <strong className="text-slate-900">{log.recipientEmail}</strong>{' '}
                    — {log.subject} (Stopped at:{' '}
                    <code className="rounded bg-white px-1">{log.stoppedAtStep}</code>)
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Provider: {log.provider} · {log.deliveryStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Import External Research Agent Branching Questions JSON */}
      <form
        onSubmit={handleImportResearchJson}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3"
      >
        <div className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-slate-900" />
          <h2 className="text-base font-bold text-slate-900">
            Import Adaptive Branching Questions JSON (From Your Research Agents)
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Paste the JSON output generated by your external research agent prompt to
          dynamically add or override branching survey nodes.
        </p>
        <textarea
          rows={4}
          value={researchJsonInput}
          onChange={(e) => setResearchJsonInput(e.target.value)}
          placeholder='{"nodes": [{"id": "custom_node", "type": "question", "phase": "idea_branch", "prompt": "...", "options": [...]}]}'
          className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!researchJsonInput.trim()}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            Import Question Nodes
          </button>
        </div>
      </form>

      {/* 3. Curated Frameworks & Experiment Templates */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Curated Validation Frameworks ({frameworks.length}) & Experiment
            Templates ({templates.length})
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {frameworks.map((fw) => (
            <div
              key={fw.slug}
              className="rounded-xl border border-slate-200 p-4 text-xs"
            >
              <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                v{fw.version} · {fw.targetDimensions?.join(', ')}
              </span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{fw.name}</h3>
              <p className="mt-1 text-slate-600">{fw.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
