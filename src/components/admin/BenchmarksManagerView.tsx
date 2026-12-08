'use client';

import {
  CheckCircle2,
  Download,
  History,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import {
  BenchmarkSpec,
  BenchmarkVersionSummary,
} from '../../lib/benchmarks';
import { useConfirm } from '../ui/ConfirmModal';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
import { useToast } from '../ui/ToastProvider';

const CHANGE_TYPE_META: Record<
  BenchmarkVersionSummary['changeType'],
  { label: string; badge: string }
> = {
  seed: { label: 'Initial Seed', badge: 'pill-neutral' },
  json_import: { label: 'JSON Import', badge: 'pill-brand' },
  set_default: { label: 'Default Changed', badge: 'pill-unverified' },
  benchmark_delete: { label: 'Deleted Preset', badge: 'pill-risk' },
  reset_defaults: { label: 'Reset Defaults', badge: 'pill-neutral' },
  version_restore: { label: 'Restored Snapshot', badge: 'pill-verified' },
};

const SCOPE_LABELS: Record<BenchmarkVersionSummary['scope'], string> = {
  all: 'All Benchmarks',
  it: 'IT Only',
  non_it: 'Non-IT Only',
};

export function BenchmarksManagerView() {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [benchmarks, setBenchmarks] = useState<BenchmarkSpec[]>([]);
  const [versions, setVersions] = useState<BenchmarkVersionSummary[]>([]);
  const [activeVersion, setActiveVersion] = useState<{
    versionNumber: number;
    versionTag: string;
    summary?: string;
  }>({
    versionNumber: 1,
    versionTag: 'v1',
    summary: 'Initial benchmark baseline',
  });
  const [totalVersions, setTotalVersions] = useState(1);

  const [loading, setLoading] = useState(true);
  const [groupFilter, setGroupFilter] = useState<'all' | 'non_it' | 'it'>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [importOpen, setImportOpen] = useState(false);
  const [targetGroup, setTargetGroup] = useState<'it' | 'non_it' | 'auto'>('it');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importSummary, setImportSummary] = useState('');
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [restoringVer, setRestoringVer] = useState<number | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [list, verRes] = await Promise.all([
        api.methodology.listBenchmarks(),
        api.methodology.listBenchmarkVersions().catch(() => null),
      ]);
      setBenchmarks(Array.isArray(list) ? list : []);
      if (verRes) {
        if (verRes.activeVersion) setActiveVersion(verRes.activeVersion);
        if (typeof verRes.totalVersions === 'number') {
          setTotalVersions(verRes.totalVersions);
        }
        if (Array.isArray(verRes.versions)) setVersions(verRes.versions);
      }
    } catch (err: any) {
      showToast(err?.message || 'Could not load benchmarks', 'risk');
    } finally {
      setLoading(false);
    }
  };

  const refreshVersionsOnly = async () => {
    try {
      const verRes = await api.methodology.listBenchmarkVersions();
      if (verRes?.activeVersion) setActiveVersion(verRes.activeVersion);
      if (typeof verRes?.totalVersions === 'number') {
        setTotalVersions(verRes.totalVersions);
      }
      if (Array.isArray(verRes?.versions)) setVersions(verRes.versions);
    } catch {
      // ignore background refresh error
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const itCount = benchmarks.filter((b) => b.group === 'it').length;
  const nonItCount = benchmarks.filter((b) => b.group === 'non_it').length;

  const availableSectors = useMemo(() => {
    const base =
      groupFilter === 'all'
        ? benchmarks
        : benchmarks.filter((b) => b.group === groupFilter);
    const set = new Set<string>();
    for (const b of base) {
      if (b.categoryTag) set.add(b.categoryTag);
    }
    return Array.from(set).sort();
  }, [benchmarks, groupFilter]);

  useEffect(() => {
    if (sectorFilter !== 'all' && !availableSectors.includes(sectorFilter)) {
      setSectorFilter('all');
    }
  }, [availableSectors, sectorFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return benchmarks.filter((b) => {
      if (groupFilter !== 'all' && b.group !== groupFilter) return false;
      if (sectorFilter !== 'all' && (b.categoryTag || '') !== sectorFilter) {
        return false;
      }
      if (q) {
        const hay = `${b.name} ${b.categoryTag || ''} ${b.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [benchmarks, groupFilter, sectorFilter, searchQuery]);

  const previewCount = useMemo(() => {
    const trimmed = importText.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.benchmarks)
          ? parsed.benchmarks
          : null;
      return Array.isArray(list) ? list.length : null;
    } catch {
      return null;
    }
  }, [importText]);

  const openImportForGroup = (grp: 'it' | 'non_it') => {
    if (importOpen && targetGroup === grp) {
      setImportOpen(false);
      return;
    }
    setTargetGroup(grp);
    setImportMode('merge');
    setImportOpen(true);
  };

  const handleExport = async () => {
    try {
      const exportGroup = groupFilter === 'all' ? undefined : groupFilter;
      const data = await api.methodology.exportBenchmarks(exportGroup);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportGroup
        ? `ideaevidence-benchmarks-${exportGroup}-${activeVersion.versionTag}.json`
        : `ideaevidence-benchmarks-${activeVersion.versionTag}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(
        `Exported ${data?.count ?? filtered.length} ${exportGroup ? (exportGroup === 'it' ? 'IT ' : 'Non-IT ') : ''}benchmarks (${activeVersion.versionTag})`,
        'verified',
      );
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
      showToast(`Loaded "${file.name}" — verify target group & click Apply Import`, 'brand');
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
      const scopeDesc =
        targetGroup === 'it'
          ? `ONLY your ${itCount} IT benchmarks (your ${nonItCount} Non-IT benchmarks stay untouched)`
          : targetGroup === 'non_it'
            ? `ONLY your ${nonItCount} Non-IT benchmarks (your ${itCount} IT benchmarks stay untouched)`
            : `ALL ${benchmarks.length} platform benchmarks (IT & Non-IT)`;

      const ok = await confirm({
        title:
          targetGroup === 'it'
            ? 'Replace IT benchmarks?'
            : targetGroup === 'non_it'
              ? 'Replace Non-IT benchmarks?'
              : 'Replace all benchmarks?',
        message: `This will replace ${scopeDesc} with ${list.length} imported entries and save a new version snapshot.`,
        confirmLabel:
          targetGroup === 'it'
            ? 'Replace IT Only'
            : targetGroup === 'non_it'
              ? 'Replace Non-IT Only'
              : 'Replace All',
        tone: 'risk',
      });
      if (!ok) return;
    }

    setImporting(true);
    try {
      const res = await api.methodology.importBenchmarks({
        benchmarks: list,
        mode: importMode,
        targetGroup,
        summary: importSummary.trim() || undefined,
      });
      if (Array.isArray(res?.benchmarks)) {
        setBenchmarks(res.benchmarks);
      } else {
        await loadData();
      }
      if (res?.version) {
        setActiveVersion(res.version);
      }
      await refreshVersionsOnly();
      setImportText('');
      setImportSummary('');
      setImportOpen(false);
      showToast(
        `Saved ${res?.version?.versionTag || 'new version'} — imported ${res?.importedCount ?? list.length} benchmark(s)`,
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
      await loadData();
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
      message: `Remove "${item.name}" from platform comparison presets? A new version snapshot will be saved.`,
      confirmLabel: 'Delete',
      tone: 'risk',
    });
    if (!ok) return;

    setBusySlug(slug);
    try {
      await api.methodology.deleteBenchmark(slug);
      await loadData();
      showToast(`Deleted "${item.name}"`, 'brand');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete benchmark', 'risk');
    } finally {
      setBusySlug(null);
    }
  };

  const handleReset = async () => {
    const resetScope = groupFilter;
    const scopeLabel =
      resetScope === 'it'
        ? `IT benchmarks (${itCount} → 3 built-in IT presets; Non-IT stays untouched)`
        : resetScope === 'non_it'
          ? `Non-IT benchmarks (${nonItCount} → 3 built-in Non-IT presets; IT stays untouched)`
          : 'ALL benchmarks back to the built-in 3 IT and 3 Non-IT presets';

    const ok = await confirm({
      title: 'Reset benchmarks to defaults?',
      message: `Restore ${scopeLabel}? Previous versions remain available in Version History.`,
      confirmLabel: 'Reset Defaults',
      tone: 'risk',
    });
    if (!ok) return;

    try {
      const res = await api.methodology.resetBenchmarks(resetScope);
      if (Array.isArray(res?.benchmarks)) {
        setBenchmarks(res.benchmarks);
      }
      await refreshVersionsOnly();
      showToast(
        `Reset ${resetScope === 'all' ? 'all' : resetScope === 'it' ? 'IT' : 'Non-IT'} benchmarks (${res?.version?.versionTag || 'new version'})`,
        'verified',
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not reset benchmarks', 'risk');
    }
  };

  const handleRestoreVersion = async (v: BenchmarkVersionSummary) => {
    const ok = await confirm({
      title: `Restore ${v.versionTag}?`,
      message: `Restore the benchmark library back to ${v.versionTag} (${v.itCount} IT, ${v.nonItCount} Non-IT)? A new version snapshot will be created on top so nothing is lost.`,
      confirmLabel: `Restore ${v.versionTag}`,
      tone: 'brand',
    });
    if (!ok) return;

    setRestoringVer(v.versionNumber);
    try {
      const res = await api.methodology.restoreBenchmarkVersion(v.versionNumber);
      if (Array.isArray(res?.benchmarks)) {
        setBenchmarks(res.benchmarks);
      }
      await refreshVersionsOnly();
      setHistoryOpen(false);
      showToast(
        `Restored snapshot from ${v.versionTag} as ${res?.version?.versionTag || 'latest version'}`,
        'verified',
      );
    } catch (err: any) {
      showToast(err?.message || 'Restore failed', 'risk');
    } finally {
      setRestoringVer(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="prism-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-pri">
                Comparison Benchmarks ({benchmarks.length})
              </h2>
              <span
                className="pill-brand inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                title={activeVersion.summary || ''}
              >
                <span>{activeVersion.versionTag}</span>
                <span className="opacity-70">
                  · {totalVersions} {totalVersions === 1 ? 'version' : 'versions'}
                </span>
              </span>
            </div>
            <p className="mt-1 text-xs text-sec">
              IT ({itCount}) &amp; Non-IT ({nonItCount}) comparison pool. User
              workspaces automatically match the closest benchmarks to each
              founder&apos;s idea.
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
              onClick={() => setHistoryOpen(true)}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <History className="h-3.5 w-3.5" />
              <span>Version History</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              title={
                groupFilter === 'all'
                  ? 'Export all IT + Non-IT benchmarks'
                  : `Export ${groupFilter === 'it' ? 'IT' : 'Non-IT'} benchmarks only`
              }
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {groupFilter === 'all'
                  ? 'Export All'
                  : groupFilter === 'it'
                    ? 'Export IT'
                    : 'Export Non-IT'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openImportForGroup('it')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                importOpen && targetGroup === 'it' ? 'btn-brand' : 'btn-ghost border border-def'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import IT JSON</span>
            </button>
            <button
              type="button"
              onClick={() => openImportForGroup('non_it')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                importOpen && targetGroup === 'non_it' ? 'btn-brand' : 'btn-ghost border border-def'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Non-IT JSON</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>
                {groupFilter === 'all'
                  ? 'Reset All'
                  : groupFilter === 'it'
                    ? 'Reset IT'
                    : 'Reset Non-IT'}
              </span>
            </button>
          </div>
        </div>

        {importOpen && (
          <form
            onSubmit={handleImportSubmit}
            className="subtle-bg space-y-3 rounded-2xl border border-def p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-pri">
                    Target Group:
                  </span>
                  <SegmentedControl
                    value={targetGroup}
                    onChange={(v) =>
                      setTargetGroup(v as 'it' | 'non_it' | 'auto')
                    }
                    options={[
                      { value: 'it', label: 'IT / Tech Only' },
                      { value: 'non_it', label: 'Non-IT Only' },
                      { value: 'auto', label: 'Mixed (From JSON)' },
                    ]}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-pri">Mode:</span>
                  <SegmentedControl
                    value={importMode}
                    onChange={(v) => setImportMode(v as 'merge' | 'replace')}
                    options={[
                      { value: 'merge', label: 'Merge (Add / Update)' },
                      {
                        value: 'replace',
                        label:
                          targetGroup === 'it'
                            ? 'Replace IT Only'
                            : targetGroup === 'non_it'
                              ? 'Replace Non-IT Only'
                              : 'Replace All',
                      },
                    ]}
                  />
                </div>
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

            {targetGroup === 'it' && (
              <div className="pill-verified flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Safe IT import: Your existing <strong>{nonItCount} Non-IT</strong>{' '}
                  benchmarks will NOT be touched or deleted, even in Replace mode.
                </span>
              </div>
            )}
            {targetGroup === 'non_it' && (
              <div className="pill-verified flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Safe Non-IT import: Your existing <strong>{itCount} IT</strong>{' '}
                  benchmarks will NOT be touched or deleted, even in Replace mode.
                </span>
              </div>
            )}

            <input
              type="text"
              value={importSummary}
              onChange={(e) => setImportSummary(e.target.value)}
              placeholder={`Optional version note (e.g., "Added 30 ${targetGroup === 'it' ? 'IT / SaaS' : 'Non-IT'} benchmarks from deep research")`}
              className="input-field w-full rounded-xl px-3 py-2 text-xs"
            />

            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={
                targetGroup === 'it'
                  ? 'Paste IT JSON array: [{"name": "Linear (2019)", "group": "it", "categoryTag": "B2B SaaS & Productivity", "dims": {"problem": 23, "market": 21, "readiness": 13, "monetization": 17, "founder": 15}, "notes": "..."}]'
                  : 'Paste Non-IT JSON array: [{"name": "...", "group": "non_it", "dims": {"problem": 22, "market": 22, "readiness": 13, "monetization": 18, "founder": 13}, "notes": "..."}]'
              }
              className="input-field mono w-full rounded-xl p-3 text-xs"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-mut">
                {previewCount !== null ? (
                  <strong className="text-sec">
                    {previewCount} benchmark{previewCount === 1 ? '' : 's'} detected in JSON
                  </strong>
                ) : importText.trim() ? (
                  <span className="text-[var(--risk-fg)]">
                    Invalid JSON syntax — check brackets/quotes
                  </span>
                ) : (
                  'Saves a new benchmark version automatically.'
                )}
              </span>

              <div className="flex gap-2">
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
                  {importing
                    ? 'Importing...'
                    : `Save & Apply (${targetGroup === 'it' ? 'IT' : targetGroup === 'non_it' ? 'Non-IT' : 'Mixed'})`}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-def pt-3">
          <SegmentedControl
            value={groupFilter}
            onChange={(v) => setGroupFilter(v as 'all' | 'non_it' | 'it')}
            options={[
              { value: 'all', label: `All (${benchmarks.length})` },
              { value: 'non_it', label: `Non-IT / Local (${nonItCount})` },
              { value: 'it', label: `IT / Tech (${itCount})` },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            {availableSectors.length > 0 && (
              <div className="w-48">
                <PrismSelect
                  value={sectorFilter}
                  onChange={setSectorFilter}
                  options={[
                    { value: 'all', label: 'All Sectors' },
                    ...availableSectors.map((sec) => ({
                      value: sec,
                      label: sec,
                    })),
                  ]}
                  ariaLabel="Filter by sector"
                />
              </div>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mut" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search benchmarks..."
                className="input-field w-48 rounded-xl py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="skeleton h-20 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-mut">
            No benchmarks match the selected filters.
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
                            <span>Fallback Default</span>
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
                        <span>Set Fallback Default</span>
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

      {/* Benchmark Version History Drawer */}
      <SlideOverDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Benchmark Version History"
        subtitle="Every import, default switch, delete, or reset saves a restorable snapshot."
      >
        {versions.length === 0 ? (
          <p className="py-8 text-center text-xs text-mut">
            No benchmark version history recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {versions.map((v) => {
              const meta =
                CHANGE_TYPE_META[v.changeType] || CHANGE_TYPE_META.seed;
              const isBusy = restoringVer === v.versionNumber;
              return (
                <div
                  key={v.versionNumber}
                  className={`rounded-2xl border p-4 ${
                    v.isActive
                      ? 'border-[var(--brand-solid)] bg-[var(--brand-soft-bg)]'
                      : 'border-def subtle-bg'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="pill-brand rounded-full px-2.5 py-0.5 text-xs font-bold">
                        {v.versionTag}
                      </span>
                      <span
                        className={`${meta.badge} rounded-full px-2 py-0.5 text-[10.5px] font-semibold`}
                      >
                        {meta.label}
                      </span>
                      <span className="pill-neutral rounded-full px-2 py-0.5 text-[10.5px]">
                        {SCOPE_LABELS[v.scope] || v.scope}
                      </span>
                      {v.isActive && (
                        <span className="pill-verified rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
                          Active
                        </span>
                      )}
                    </div>

                    {!v.isActive && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRestoreVersion(v)}
                        className="btn-ghost shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        {isBusy ? 'Restoring...' : 'Restore'}
                      </button>
                    )}
                  </div>

                  {v.summary && (
                    <p className="mt-2 text-xs font-medium text-pri">
                      {v.summary}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-sec">
                    <span>
                      Pool: <strong>{v.itCount} IT</strong> ·{' '}
                      <strong>{v.nonItCount} Non-IT</strong> ({v.totalCount}{' '}
                      total)
                    </span>
                    {v.diff && (
                      <span className="tabular-nums">
                        +{v.diff.added?.length || 0} / ~
                        {v.diff.modified?.length || 0} / -
                        {v.diff.removed?.length || 0}
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-[11px] text-mut">
                    {v.createdByName || v.createdByEmail || 'Admin'}
                    {v.createdAt
                      ? ` · ${new Date(v.createdAt).toLocaleString()}`
                      : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
