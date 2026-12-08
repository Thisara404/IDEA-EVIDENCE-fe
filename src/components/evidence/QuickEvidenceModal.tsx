'use client';

import { ChevronDown, Mic, MicOff, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { trackEvent } from '../../lib/analytics';
import { api, EvidenceOriginType } from '../../lib/api';
import { validateMeaningfulText } from '../../lib/validation';
import { NumberField } from '../ui/NumberField';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';

const SIGNAL_OPTIONS: Array<{
  value: 'supports' | 'contradicts' | 'neutral';
  label: string;
}> = [
  { value: 'supports', label: 'Supports' },
  { value: 'contradicts', label: 'Contradicts' },
  { value: 'neutral', label: 'Neutral' },
];

const SOURCE_OPTIONS: Array<{
  value: EvidenceOriginType;
  label: string;
  verified: boolean;
}> = [
  {
    value: 'participant_observation',
    label: 'Customer Interview',
    verified: true,
  },
  {
    value: 'quantitative_measurement',
    label: 'Metric / Signup',
    verified: true,
  },
  {
    value: 'external_research',
    label: 'Market Research',
    verified: true,
  },
  {
    value: 'founder_prediction',
    label: 'Founder / AI Guess',
    verified: false,
  },
];

export function QuickEvidenceModal() {
  const {
    quickLogOpen,
    closeQuickLog,
    quickLogPreselectHypId,
    activeProjectId,
    activeProjects,
    refreshProjects,
    notifyWorkspaceChanged,
  } = useAppShell();
  const { showToast } = useToast();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [hypotheses, setHypotheses] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [selectedHypId, setSelectedHypId] = useState<string>('');
  const [selectedExpId, setSelectedExpId] = useState<string>('');
  const [quoteText, setQuoteText] = useState<string>('');
  const [titleText, setTitleText] = useState<string>('');
  const [direction, setDirection] = useState<
    'supports' | 'contradicts' | 'neutral'
  >('supports');
  const [originType, setOriginType] = useState<EvidenceOriginType>(
    'participant_observation',
  );
  const [participantCount, setParticipantCount] = useState<string>('1');
  const [submitting, setSubmitting] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!quickLogOpen) return;
    const target = activeProjectId || activeProjects[0]?._id || '';
    setSelectedProjectId(target);
    setQuoteText('');
    setQuoteError(null);
    setTitleText('');
    setDirection('supports');
    setOriginType('participant_observation');
    setParticipantCount('1');
  }, [quickLogOpen, activeProjectId, activeProjects]);

  useEffect(() => {
    if (!quickLogOpen || !selectedProjectId) return;
    let active = true;
    Promise.all([
      api.hypotheses.list(selectedProjectId).catch(() => []),
      api.experiments.list(selectedProjectId).catch(() => []),
    ]).then(([hyps, exps]) => {
      if (!active) return;
      const list = Array.isArray(hyps) ? hyps : [];
      setHypotheses(list);
      setExperiments(Array.isArray(exps) ? exps : []);
      if (
        quickLogPreselectHypId &&
        list.some((h: any) => h._id === quickLogPreselectHypId)
      ) {
        setSelectedHypId(quickLogPreselectHypId);
      } else {
        setSelectedHypId(list[0]?._id || '');
      }
      setSelectedExpId('');
    });
    return () => {
      active = false;
    };
  }, [quickLogOpen, selectedProjectId, quickLogPreselectHypId]);

  useEffect(() => {
    if (!quickLogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickLog();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickLogOpen, closeQuickLog]);

  const isVerifiedSource = useMemo(
    () =>
      SOURCE_OPTIONS.find((s) => s.value === originType)?.verified ?? false,
    [originType],
  );

  if (!quickLogOpen) return null;

  const handleToggleDictate = () => {
    if (dictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictating(false);
      return;
    }

    const SpeechRec =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition
        : null;

    if (!SpeechRec) {
      showToast(
        'Voice dictation is unavailable in this browser — type or paste your quote below.',
        'unverified',
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuoteText((prev) =>
          prev.trim() ? `${prev.trim()} ${transcript}` : transcript,
        );
      }
      setDictating(false);
    };
    recognition.onerror = () => {
      setDictating(false);
      showToast('Microphone access was canceled or unavailable.', 'unverified');
    };
    recognition.onend = () => setDictating(false);

    recognitionRef.current = recognition;
    setDictating(true);
    recognition.start();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      showToast('Create or select a workspace first.', 'risk');
      return;
    }
    const cleanQuote = quoteText.trim();
    const quoteCheck = validateMeaningfulText(cleanQuote, {
      minChars: 8,
      label: 'Quote or observation',
    });
    if (!quoteCheck.valid) {
      setQuoteError(quoteCheck.error || 'Enter a real-world quote or metric.');
      return;
    }
    setQuoteError(null);

    setSubmitting(true);
    try {
      let targetHypId = selectedHypId;
      if (!targetHypId) {
        const createdHyp = await api.hypotheses.create(selectedProjectId, {
          statement:
            titleText.trim() ||
            (cleanQuote.length > 90
              ? cleanQuote.slice(0, 87) + '...'
              : cleanQuote),
          dimension: 'desirability',
          impact: 'high',
          uncertainty: 'high',
          recommendedTestMethod: '5 customer interviews or landing smoke test',
          successCriterion: 'Consistent willingness to commit or pay',
        });
        targetHypId = createdHyp._id;
      }

      const derivedTitle =
        titleText.trim() ||
        (cleanQuote.length > 64
          ? `${cleanQuote.slice(0, 61)}...`
          : cleanQuote);

      await api.evidence.create(selectedProjectId, {
        hypothesisIds: [targetHypId],
        experimentId: selectedExpId || undefined,
        originType,
        direction,
        title: derivedTitle,
        findings: cleanQuote,
        directQuotesOrMetrics: cleanQuote,
        participantCount: Math.max(0, Number(participantCount) || 1),
      });

      await Promise.all([refreshProjects(), notifyWorkspaceChanged()]);
      trackEvent('log_evidence', {
        direction,
        origin_type: originType,
        verified: isVerifiedSource,
      });
      showToast(
        isVerifiedSource
          ? 'Verified proof logged & scorecard boosted'
          : 'Saved as unverified prediction (excluded from score)',
        isVerifiedSource ? 'verified' : 'unverified',
      );
      closeQuickLog();
    } catch (err: any) {
      showToast(err.message || 'Could not log evidence', 'risk');
    } finally {
      setSubmitting(false);
    }
  };

  const projectOptions = activeProjects.map((p) => ({
    value: p._id,
    label: `${p.title} (${p.metrics?.scorePercent ?? 0}%)`,
  }));

  const hypOptions = [
    ...(hypotheses.length === 0
      ? [{ value: '', label: 'Auto-create linked hypothesis from quote' }]
      : []),
    ...hypotheses.map((h) => ({
      value: h._id,
      label: `${h.statement.slice(0, 56)}${h.statement.length > 56 ? '...' : ''}`,
    })),
  ];

  const expOptions = [
    { value: '', label: 'None (direct field observation)' },
    ...experiments.map((ex) => ({
      value: ex._id,
      label: ex.title,
    })),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={closeQuickLog}
      />

      <div
        className="prism-card animate-in relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="30-Second Quick Evidence Capture"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-pri">
              Quick Evidence Capture
            </h2>
            <p className="text-xs text-sec">
              Log a customer quote, test metric, or field signal in 30 seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={closeQuickLog}
            className="rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-sec">
                Quote, Observation, or Metric *
              </label>
              <button
                type="button"
                onClick={handleToggleDictate}
                className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold"
              >
                {dictating ? (
                  <>
                    <MicOff className="h-3 w-3 text-rose-400" />
                    <span>Listening...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3 w-3" />
                    <span>Dictate quote</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={3}
              autoFocus
              value={quoteText}
              onChange={(e) => {
                setQuoteText(e.target.value);
                if (quoteError) setQuoteError(null);
              }}
              placeholder='e.g., "12 of 15 neighborhood shoppers asked when we open and 4 pre-ordered pastry boxes."'
              className="input-field w-full rounded-2xl p-3.5 text-sm"
            />
            {quoteError && (
              <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--risk-fg)' }}>
                {quoteError}
              </p>
            )}
          </div>

          {/* 3 Signal Buttons */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Signal Direction
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SIGNAL_OPTIONS.map((sig) => {
                const active = direction === sig.value;
                return (
                  <button
                    key={sig.value}
                    type="button"
                    onClick={() => setDirection(sig.value)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active ? 'btn-brand border-transparent' : 'btn-ghost'
                    }`}
                  >
                    {sig.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Origin Source Buttons + Live Verified Pill */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-sec">
                Evidence Origin
              </label>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  isVerifiedSource ? 'pill-verified' : 'pill-unverified'
                }`}
              >
                {isVerifiedSource ? (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    <span>Verified Real-World Proof</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3 w-3" />
                    <span>Unverified · Excluded from Confidence</span>
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SOURCE_OPTIONS.map((src) => {
                const active = originType === src.value;
                return (
                  <button
                    key={src.value}
                    type="button"
                    onClick={() => setOriginType(src.value)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-[var(--brand-solid)] bg-[var(--brand-soft)] text-pri'
                        : 'border-def subtle-bg text-sec hover:text-pri'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span>{src.label}</span>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: src.verified
                            ? 'var(--verified-solid)'
                            : 'var(--unverified-solid)',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Progressive Disclosure Details */}
          <details className="disclosure subtle-bg rounded-xl border border-def px-3.5 py-3">
            <summary className="text-[13.5px] font-medium text-pri">
              <span>
                Link to a hypothesis or experiment{' '}
                <span className="font-normal text-mut">(optional)</span>
              </span>
              <ChevronDown className="disclosure-chevron h-4 w-4 shrink-0 text-mut" />
            </summary>
            <div className="mt-3 space-y-3">
              {projectOptions.length > 0 && (
                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-mut">
                    Workspace
                  </label>
                  <PrismSelect
                    value={selectedProjectId}
                    onChange={setSelectedProjectId}
                    options={projectOptions}
                    direction="up"
                    ariaLabel="Select workspace"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-mut">
                  Linked Hypothesis
                </label>
                <PrismSelect
                  value={selectedHypId}
                  onChange={setSelectedHypId}
                  options={hypOptions}
                  direction="up"
                  ariaLabel="Select linked hypothesis"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-mut">
                  Linked Experiment
                </label>
                <PrismSelect
                  value={selectedExpId}
                  onChange={setSelectedExpId}
                  options={expOptions}
                  direction="up"
                  ariaLabel="Select linked experiment"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-[12.5px] font-semibold text-mut">
                    Short Headline
                  </label>
                  <input
                    type="text"
                    value={titleText}
                    onChange={(e) => setTitleText(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="input-field w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-mut">
                    Participants
                  </label>
                  <NumberField
                    min={0}
                    value={participantCount}
                    onChange={setParticipantCount}
                    ariaLabel="Participants"
                  />
                </div>
              </div>
            </div>
          </details>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeQuickLog}
              className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedProjectId}
              className="btn-brand rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Saving Proof...' : 'Save Evidence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
