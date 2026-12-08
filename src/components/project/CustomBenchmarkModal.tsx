'use client';

import {
  Download,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { trackEvent } from '../../lib/analytics';
import {
  BenchmarkDims,
  BenchmarkSpec,
  computeBenchmarkTotal,
  createBenchmarkSpec,
  DIMENSION_MAX,
  downloadBenchmarkTemplate,
  extractTextFromUploadedFile,
  parseBenchmarksFromText,
} from '../../lib/benchmarks';
import { useToast } from '../ui/ToastProvider';

interface CustomBenchmarkModalProps {
  open: boolean;
  onClose: () => void;
  onSaveBenchmarks: (items: BenchmarkSpec[]) => Promise<void> | void;
}

const PILLAR_FIELDS: Array<{
  key: keyof BenchmarkDims;
  label: string;
  max: number;
}> = [
  { key: 'problem', label: 'Problem', max: DIMENSION_MAX.problem },
  { key: 'market', label: 'Market', max: DIMENSION_MAX.market },
  { key: 'readiness', label: 'Readiness', max: DIMENSION_MAX.readiness },
  { key: 'monetization', label: 'Monetization', max: DIMENSION_MAX.monetization },
  { key: 'founder', label: 'Founder Fit', max: DIMENSION_MAX.founder },
];

const DEFAULT_DIMS: BenchmarkDims = {
  problem: 18,
  market: 18,
  readiness: 10,
  monetization: 14,
  founder: 11,
};

export function CustomBenchmarkModal({
  open,
  onClose,
  onSaveBenchmarks,
}: CustomBenchmarkModalProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [categoryTag, setCategoryTag] = useState('');
  const [notes, setNotes] = useState('');
  const [dims, setDims] = useState<BenchmarkDims>(DEFAULT_DIMS);
  const [pasteText, setPasteText] = useState('');
  const [extractedBatch, setExtractedBatch] = useState<BenchmarkSpec[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setCategoryTag('');
    setNotes('');
    setDims(DEFAULT_DIMS);
    setPasteText('');
    setExtractedBatch([]);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const applyParsedResults = (parsed: BenchmarkSpec[], sourceLabel: string) => {
    if (parsed.length === 0) {
      showToast(
        'Could not extract competitor scores — fill the fields manually below.',
        'unverified',
      );
      return;
    }
    const first = parsed[0];
    setName(first.name);
    setCategoryTag(first.categoryTag || '');
    setNotes(first.notes || '');
    setDims(first.dims);
    setExtractedBatch(parsed);
    showToast(
      parsed.length > 1
        ? `Extracted ${parsed.length} competitors from ${sourceLabel}`
        : `Extracted "${first.name}" (${first.totalPercent}%) from ${sourceLabel}`,
      'verified',
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const text = await extractTextFromUploadedFile(file);
      const parsed = parseBenchmarksFromText(file.name, text);
      applyParsedResults(parsed, file.name);
      trackEvent('benchmark_uploaded', {
        file_ext: file.name.split('.').pop()?.toLowerCase() || 'unknown',
        count: parsed.length,
      });
    } catch (err: any) {
      showToast(err?.message || 'Could not read the uploaded file', 'risk');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExtractFromPaste = () => {
    if (!pasteText.trim()) return;
    const parsed = parseBenchmarksFromText('Pasted Competitor Notes', pasteText);
    applyParsedResults(parsed, 'pasted text');
  };

  const handleDownload = (format: 'csv' | 'doc' | 'json') => {
    downloadBenchmarkTemplate(format);
    trackEvent('benchmark_template_downloaded', { format });
    showToast(
      format === 'csv'
        ? 'Downloaded Excel/CSV competitor template'
        : format === 'doc'
          ? 'Downloaded Word/PDF worksheet template'
          : 'Downloaded JSON research template',
      'brand',
    );
  };

  const handleSave = async (importAll: boolean) => {
    if (!importAll && !name.trim()) {
      showToast('Enter a competitor or benchmark name.', 'risk');
      return;
    }
    setSaving(true);
    try {
      const itemsToSave =
        importAll && extractedBatch.length > 1
          ? extractedBatch
          : [
              createBenchmarkSpec({
                name: name.trim(),
                group: 'custom',
                categoryTag: categoryTag.trim() || 'Custom Comparison',
                notes: notes.trim(),
                dims,
              }),
            ];
      await onSaveBenchmarks(itemsToSave);
      trackEvent('benchmark_added', {
        count: itemsToSave.length,
        source: extractedBatch.length > 0 ? 'file_or_paste' : 'manual',
      });
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Could not save comparison', 'risk');
    } finally {
      setSaving(false);
    }
  };

  const liveTotal = computeBenchmarkTotal(dims);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add Custom Competitor or Industry Comparison"
        className="prism-card animate-in relative z-10 max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-pri">
              Add Custom Comparison
            </h2>
            <p className="mt-0.5 text-xs text-sec">
              Upload competitor notes (Excel, Word, PDF, JSON), use a fillable
              template, or enter scores manually for IT or non-IT rivals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Step 1: Downloadable Templates */}
          <div className="subtle-bg rounded-2xl border border-def p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-pri">
                1. Download fillable template (optional)
              </span>
              <span className="text-[11px] text-mut">
                Fill &amp; re-upload below
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleDownload('csv')}
                className="btn-ghost flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-mut" />
                <span>Excel (.csv)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('doc')}
                className="btn-ghost flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <FileText className="h-3.5 w-3.5 text-mut" />
                <span>Word / PDF (.doc)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('json')}
                className="btn-ghost flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-mut" />
                <span>AI JSON (.json)</span>
              </button>
            </div>
          </div>

          {/* Step 2: Upload Resource or Paste Notes */}
          <div className="subtle-bg space-y-2.5 rounded-2xl border border-def p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-pri">
                2. Upload competitor file or paste notes
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.json,.doc,.txt,.md,.pdf,.html,.htm"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={parsing}
                onClick={() => fileInputRef.current?.click()}
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{parsing ? 'Extracting...' : 'Upload File'}</span>
              </button>
            </div>
            <p className="text-[11.5px] text-mut">
              Supports <code>.csv</code>, <code>.doc</code>, <code>.pdf</code>,{' '}
              <code>.txt</code>, <code>.md</code>, or <code>.json</code>.
            </p>

            <details className="disclosure rounded-xl border border-def bg-[var(--bg-surface)] px-3 py-2">
              <summary className="text-xs font-medium text-sec">
                <span>Or paste competitor research / AI JSON</span>
              </summary>
              <div className="mt-2.5 space-y-2">
                <textarea
                  rows={3}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste competitor details, PDF text, or JSON from an AI research agent..."
                  className="input-field w-full rounded-xl p-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleExtractFromPaste}
                  disabled={!pasteText.trim()}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Extract Details</span>
                </button>
              </div>
            </details>
          </div>

          {/* Step 3: Review & Adjust */}
          <div className="space-y-3 rounded-2xl border border-def p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-pri">
                3. Review &amp; adjust comparison
              </span>
              <span className="pill-brand tabular-nums rounded-full px-2.5 py-0.5 text-xs font-semibold">
                Total: {liveTotal}%
              </span>
            </div>

            {extractedBatch.length > 1 && (
              <div className="pill-verified rounded-xl px-3 py-2 text-xs font-medium">
                {extractedBatch.length} competitors detected in your upload. You can
                import all {extractedBatch.length} at once or adjust the first one
                below.
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-mut">
                  Competitor / Benchmark Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Local Artisan Bakery"
                  className="input-field w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-mut">
                  Industry / Category
                </label>
                <input
                  type="text"
                  value={categoryTag}
                  onChange={(e) => setCategoryTag(e.target.value)}
                  placeholder="e.g., Retail & F&B"
                  className="input-field w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {PILLAR_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-[11px] font-semibold text-mut">
                    {field.label} (/{field.max})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={field.max}
                    value={dims[field.key]}
                    onChange={(e) => {
                      const raw = Math.max(
                        0,
                        Math.min(field.max, Math.round(Number(e.target.value) || 0)),
                      );
                      setDims((prev) => ({ ...prev, [field.key]: raw }));
                    }}
                    className="input-field tabular-nums w-full rounded-xl px-2.5 py-2 text-xs font-semibold"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-mut">
                Evidence &amp; Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key traction, pricing, or customer proof summary"
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            {extractedBatch.length > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Import All ({extractedBatch.length})
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="btn-brand rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Comparison'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
