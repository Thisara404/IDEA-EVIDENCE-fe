'use client';

import {
  Archive,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { GamifiedSurveyModal } from '../../components/onboarding/GamifiedSurveyModal';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

interface ChatMessage {
  role: 'assistant' | 'user';
  text: string;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [projects, setProjects] = useState<any[]>([]);
  const [surveyState, setSurveyState] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  // Lovable-style AI Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: "Hi! Tell me what idea or customer problem you want to validate today. I'll open a quick adaptive survey to tailor your validation phases.",
    },
  ]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [projList, onboarding] = await Promise.all([
        api.projects.list(true),
        api.onboarding.getState(),
      ]);
      setProjects(projList);
      setSurveyState(onboarding);

      // If user typed a prompt on the landing page before logging in, trigger it automatically
      if (typeof window !== 'undefined') {
        const pendingPrompt = sessionStorage.getItem('pending_idea_prompt');
        if (pendingPrompt) {
          sessionStorage.removeItem('pending_idea_prompt');
          const updated = await api.onboarding.startFromChat(pendingPrompt);
          setChatMessages((prev) => [
            ...prev,
            { role: 'user', text: pendingPrompt },
            {
              role: 'assistant',
              text: `Got it — let's clarify "${pendingPrompt}" with a few quick questions so we can build your evidence roadmap.`,
            },
          ]);
          setSurveyState(updated);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else {
        loadAll();
      }
    }
  }, [authLoading, user]);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    setChatSending(true);
    setChatMessages((prev) => [...prev, { role: 'user', text }]);

    try {
      const updated = await api.onboarding.startFromChat(text);
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Great! I've opened your quick adaptive survey for "${text}". Answer a few quick questions (or dock it in the bottom-right corner anytime) to generate your hypotheses and experiments.`,
        },
      ]);
      setSurveyState(updated);
    } finally {
      setChatSending(false);
    }
  };

  const handleToggleArchive = async (project: any) => {
    const nextStatus = project.status === 'archived' ? 'active' : 'archived';
    await api.projects.update(project._id, { status: nextStatus });
    const projList = await api.projects.list(true);
    setProjects(projList);
  };

  const handleDeleteProject = async (project: any) => {
    if (
      !window.confirm(
        `Delete "${project.title}" and all its hypotheses, experiments, and evidence permanently?`,
      )
    ) {
      return;
    }
    await api.projects.delete(project._id);
    const projList = await api.projects.list(true);
    setProjects(projList);
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-xs text-slate-400">
        Loading your workspace...
      </div>
    );
  }

  const visibleProjects = projects.filter((p) =>
    showArchived ? true : p.status !== 'archived',
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* 1. Lovable-Style Minimalist AI Chat Interface First */}
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                What idea do you want to validate?
              </h1>
              <p className="text-xs text-slate-500">
                Start chatting below or resume your quick adaptive survey
              </p>
            </div>
          </div>

          {surveyState && surveyState.status === 'in_progress' && (
            <button
              type="button"
              onClick={() =>
                setSurveyState({ ...surveyState, isMinimizedToCorner: false })
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              Open Survey ({surveyState.completionPercentage}%)
            </button>
          )}
        </div>

        {/* Conversational Thread */}
        <div className="mt-5 max-h-56 space-y-3 overflow-y-auto pr-1">
          {chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xl rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Lovable-Style Prompt Input Composer */}
        <form onSubmit={handleChatSubmit} className="mt-4">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-3.5 py-2 focus-within:border-slate-900">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Describe your idea (e.g., An AI tool that helps freelancers find and pitch clients)..."
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatSending || !chatInput.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
            >
              <span>Validate</span>
              <Send className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Try:</span>
            {[
              'App that saves freelancers time on invoicing',
              'Same-day healthy lunch delivery for offices',
              'B2B service automating restaurant inventory',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setChatInput(chip)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100"
              >
                {chip}
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* 2. Active Validation Projects List */}
      <div className="mt-10">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Your Validation Roadmaps ({visibleProjects.length})
            </h2>
            <p className="text-xs text-slate-500">
              Structured hypotheses, experiments, and verified real-world evidence
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-slate-300"
            />
            Show archived
          </label>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No completed validation roadmaps yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Type your idea in the AI prompt above or complete the quick survey popup
              to generate your first validation project.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => {
              const m = project.metrics || {};
              return (
                <div
                  key={project._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {project.category.replace('_', ' ')}
                      </span>
                      <span>Stage: {project.stage.replace(/_/g, ' ')}</span>
                    </div>

                    <Link
                      href={`/projects/${project._id}`}
                      className="mt-3 block text-base font-bold text-slate-900 hover:underline"
                    >
                      {project.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {project.shortSummary}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                      <div>
                        <span className="text-slate-400">Hypotheses</span>
                        <p className="font-bold text-slate-900">
                          {m.supportedHypotheses || 0} / {m.totalHypotheses || 0}{' '}
                          supported
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Verified Evidence</span>
                        <p className="font-bold text-slate-900">
                          {m.verifiedEvidence || 0} record(s)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(project)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Archive / Restore"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <Link
                      href={`/projects/${project._id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <span>Open Phases</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Gamified Adaptive Survey Popup Modal + Fixed Bottom-Right Corner Dock */}
      {surveyState && (
        <GamifiedSurveyModal
          surveyState={surveyState}
          onStateChange={setSurveyState}
          onCompletedProjectCreated={(newProjectId) => {
            router.push(`/projects/${newProjectId}`);
          }}
        />
      )}
    </div>
  );
}
