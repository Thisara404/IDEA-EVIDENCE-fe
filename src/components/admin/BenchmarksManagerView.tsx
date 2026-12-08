'use client';

import {
  CheckCircle2,
  Download,
  RotateCcw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { BenchmarkSpec } from '../../lib/benchmarks';
import { useConfirm } from '../ui/ConfirmModal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useToast } from '../ui/ToastProvider';

export function BenchmarksManagerView() {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [benchmarks, setBenchmarks] = useState<BenchmarkSpec[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupFilter, setGroupFilter] = useState<'all' | 'non_it' | 'it'>('all');

  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const loadBenchmarks = async () => {
    setLoading(true);
    try {
      const list = await api.methodology.listBenchmarks();
      setBenchmarks(Array.isArray(list) ? list : []);
    } catch (err: any) {
      showToast(err?.message || 'Could not load benchmarks', 'risk');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBenchmarks();
  }, []);

  const filtered = useMemo(() => {
    if (groupFilter === 'all') return benchmarks;
    return benchmarks.filter((b) => b.group === groupFilter);
  }, [benchmarks, groupFilter]);

  const handleExport = async () => {
    try {
      const data = await api.methodology.exportBenchmarks();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ideaevidence-benchmarks.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported ${data?.count ?? benchmarks.length} benchmarks`, 'verified');
    } catch (err: any) {
      showToast(err?.message || 'Could not export benchmarks', 'risk');
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      setImportText(txt);
      setImportOpen(true);
      showToast(`Loaded "${file.name}" — review mode and click Import`, 'brand');
    } catch {
      showToast('Could not read file', 'risk');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = importText.trim();
    if (!raw) return;

    let list: any[];
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.benchmarks)
          ? parsed.benchmarks
          : [];
    } catch {
      showToast('Invalid JSON format — paste a JSON array or { "benchmarks": [...] }.', 'risk');
      return;
    }

    if (list.length === 0) {
      showToast('No benchmark entries found in JSON.', 'risk');
      return;
    }

    if (importMode === 'replace') {
      const ok = await confirm({
        title: 'Replace all default benchmarks?',
        message: `This will replace the current ${benchmarks.length} platform benchmarks with ${list.length} imported entries.`,
        confirmLabel: 'Replace All',
        tone: 'risk',
      });
      if (!ok) return;
    }

    setImporting(true);
    try {
      const res = await api.methodology.importBenchmarks({
        benchmarks: list,
        mode: importMode,
      });
      if (Array.isArray(res?.benchmarks)) {
        setBenchmarks(res.benchmarks);
      } else {
        await loadBenchmarks();
      }
      setImportText('');
      setImportOpen(false);
      showToast(
        `Imported ${res?.importedCount ?? list.length} benchmark(s) (${importMode})`,
        'verified',
      );
    } catch (err: any) {
      showToast(err?.message || 'Import failed', 'risk');
    } finally {
      setImporting(false);
    }
  };

  const handleSetDefault = async (item: BenchmarkSpec) => {
    const slug = item.slug || item.id;
    setBusySlug(slug);
    try {
      await api.methodology.setDefaultBenchmark(slug);
      await loadBenchmarks();
      showToast(
        `"${item.name}" is now the default ${item.group === 'it' ? 'IT' : 'Non-IT'} comparison`,
        'verified',
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not set default benchmark', 'risk');
    } finally {
      setBusySlug(null);
    }
  };

  const handleDelete = async (item: BenchmarkSpec) => {
    const slug = item.slug || item.id;
    const ok = await confirm({
      title: 'Delete benchmark preset?',
      message: `Remove "${item.name}" from platform comparison presets?`,
      confirmLabel: 'Delete',
      tone: 'risk',
    });
    if (!ok) return;

    setBusySlug(slug);
    try {
      await api.methodology.deleteBenchmark(slug);
      await loadBenchmarks();
      showToast(`Deleted "${item.name}"`, 'brand');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete benchmark', 'risk');
    } finally {
      setBusySlug(null);
    }
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset default benchmarks?',
      message:
        'Restore the built-in 3 IT and 3 Non-IT benchmarks? Custom admin presets will be removed.',
      confirmLabel: 'Reset Defaults',
      tone: 'risk',
    });
    if (!ok) return;

    try {
      const res = await api.methodology.resetBenchmarks();
      if (Array.isArray(res?.benchmarks)) {
        setBenchmarks(res.benchmarks);
      } else {
        await loadBenchmarks();
      }
      showToast('Reset benchmarks to built-in defaults', 'verified');
    } catch (err: any) {
      showToast(err?.message || 'Could not reset benchmarks', 'risk');
    }
  };

  const itCount = benchmarks.filter((b) => b.group === 'it').length;
  const nonItCount = benchmarks.filter((b) => b.group === 'non_it').length;

  return (
    <div className="space-y-5">
      <div className="prism-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-pri">
              Default Comparison Benchmarks ({benchmarks.length})
            </h2>
            <p className="text-xs text-sec">
              Manage the IT ({itCount}) and Non-IT ({nonItCount}) comparison
              presets shown on founder Scorecards, or import JSON from your AI
              research agent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExport}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen((prev) => !prev)}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        {importOpen && (
          <form
            onSubmit={handleImportSubmit}
            className="subtle-bg space-y-3 rounded-2xl border border-def p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-pri">
                  Import Mode:
                </span>
                <SegmentedControl
                  value={importMode}
                  onChange={(v) => setImportMode(v as 'merge' | 'replace')}
                  options={[
                    { value: 'merge', label: 'Merge (Add / Update)' },
                    { value: 'replace', label: 'Replace All' },
                  ]}
                />
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Choose .json file</span>
              </button>
            </div>

            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Paste JSON array from AI research agent: [{"name": "...", "group": "non_it", "dims": {"problem": 22, "market": 22, "readiness": 13, "monetization": 18, "founder": 13}, "notes": "..."}]'
              className="input-field mono w-full rounded-xl p-3 text-xs"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={importing || !importText.trim()}
                className="btn-brand rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
              >
                {importing ? 'Importing...' : 'Apply Import'}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-3">
          <SegmentedControl
            value={groupFilter}
            onChange={(v) => setGroupFilter(v as 'all' | 'non_it' | 'it')}
            options={[
              { value: 'all', label: `All (${benchmarks.length})` },
              { value: 'non_it', label: `Non-IT / Local (${nonItCount})` },
              { value: 'it', label: `IT / Tech (${itCount})` },
            ]}
          />
          <span className="text-[11.5px] text-mut">
            The preset marked <strong>Default</strong> is pre-selected on new
            workspaces for that group.
          </span>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="skeleton h-20 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-mut">
            No benchmarks in this group.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((item) => {
              const slug = item.slug || item.id;
              const isBusy = busySlug === slug;
              return (
                <div
                  key={slug}
                  className={`rounded-2xl border p-4 transition ${
                    item.isDefault
                      ? 'border-[var(--brand-solid)] bg-[var(--brand-soft-bg)]'
                      : 'border-def subtle-bg'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase ${
                            item.group === 'it' ? 'pill-neutral' : 'pill-verified'
                          }`}
                        >
                          {item.group === 'it' ? 'IT / Tech' : 'Non-IT'}
                        </span>
                        {item.categoryTag && (
                          <span className="pill-neutral rounded-full px-2 py-0.5 text-[10.5px]">
                            {item.categoryTag}
                          </span>
                        )}
                        {item.isDefault && (
                          <span className="pill-brand inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Default</span>
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 truncate text-sm font-semibold text-pri">
                        {item.name}
                      </h3>
                    </div>

                    <span className="pill-brand tabular-nums shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold">
                      {item.totalPercent}%
                    </span>
                  </div>

                  <div className="tabular-nums mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-sec">
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                      Problem {item.dims.problem}/25
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                      Market {item.dims.market}/25
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                      Ready {item.dims.readiness}/15
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                      Money {item.dims.monetization}/20
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5">
                      Founder {item.dims.founder}/15
                    </span>
                  </div>

                  {item.notes && (
                    <p className="mt-2 line-clamp-2 text-xs text-sec">
                      {item.notes}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-def/60 pt-2.5">
                    {!item.isDefault && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSetDefault(item)}
                        className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold"
                      >
                        <Star className="h-3 w-3" />
                        <span>Set as Default</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.name}`}
                      className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold hover:bg-rose-500/10 hover:text-[var(--risk-fg)]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
