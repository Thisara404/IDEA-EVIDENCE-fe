'use client';

import { CheckCircle2, Search, Sparkles, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { BenchmarkSpec } from '../../lib/benchmarks';
import { SegmentedControl } from '../ui/SegmentedControl';

interface BenchmarkPickerModalProps {
  open: boolean;
  onClose: () => void;
  allBenchmarks: BenchmarkSpec[];
  recommendedIds: string[];
  selectedId: string;
  defaultGroup: 'it' | 'non_it';
  inferredSectors?: string[];
  onSelect: (bench: BenchmarkSpec) => void;
}

export function BenchmarkPickerModal({
  open,
  onClose,
  allBenchmarks,
  recommendedIds,
  selectedId,
  defaultGroup,
  inferredSectors = [],
  onSelect,
}: BenchmarkPickerModalProps) {
  const [tab, setTab] = useState<'best' | 'all' | 'non_it' | 'it'>('best');
  const [sector, setSector] = useState<string>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab('best');
    setSector('all');
    setQuery('');
  }, [open, defaultGroup]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const recommendedSet = useMemo(
    () => new Set(recommendedIds),
    [recommendedIds],
  );

  const itCount = useMemo(
    () => allBenchmarks.filter((b) => b.group === 'it').length,
    [allBenchmarks],
  );
  const nonItCount = useMemo(
    () => allBenchmarks.filter((b) => b.group === 'non_it').length,
    [allBenchmarks],
  );

  const tabPool = useMemo(() => {
    if (tab === 'best') {
      const top = allBenchmarks.filter((b) => recommendedSet.has(b.id));
      return top.length > 0 ? top : allBenchmarks.slice(0, 8);
    }
    if (tab === 'it') return allBenchmarks.filter((b) => b.group === 'it');
    if (tab === 'non_it') {
      return allBenchmarks.filter((b) => b.group === 'non_it');
    }
    return allBenchmarks;
  }, [allBenchmarks, tab, recommendedSet]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    for (const b of tabPool) {
      if (b.categoryTag) s.add(b.categoryTag);
    }
    return Array.from(s).sort();
  }, [tabPool]);

  useEffect(() => {
    if (sector !== 'all' && !sectors.includes(sector)) {
      setSector('all');
    }
  }, [sectors, sector]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tabPool.filter((b) => {
      if (sector !== 'all' && (b.categoryTag || '') !== sector) return false;
      if (q) {
        const hay = `${b.name} ${b.categoryTag || ''} ${b.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tabPool, sector, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Browse Comparison Benchmarks"
        className="prism-card animate-in relative z-10 flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-def px-5 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-pri">
                Choose Comparison Benchmark ({allBenchmarks.length})
              </h2>
              {inferredSectors.length > 0 && (
                <span className="pill-brand inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" />
                  <span>Idea fit: {inferredSectors[0]}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-sec">
              Benchmarks are automatically ranked by how closely their sector,
              venture model, and stage match your idea.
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

        {/* Filters */}
        <div className="shrink-0 space-y-3 border-b border-def px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl
              value={tab}
              onChange={(v) => setTab(v as 'best' | 'all' | 'non_it' | 'it')}
              options={[
                { value: 'best', label: 'Best Matches' },
                { value: 'all', label: `All (${allBenchmarks.length})` },
                { value: 'non_it', label: `Non-IT (${nonItCount})` },
                { value: 'it', label: `IT / Tech (${itCount})` },
              ]}
            />

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mut" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search company or keyword..."
                className="input-field w-full rounded-xl py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {sectors.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSector('all')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  sector === 'all' ? 'pill-brand' : 'pill-neutral hover:text-pri'
                }`}
              >
                All Sectors
              </button>
              {sectors.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSector(s)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    sector === s ? 'pill-brand' : 'pill-neutral hover:text-pri'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Benchmark Cards */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-xs text-mut">
              No benchmarks match your search.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {visible.map((item) => {
                const isSelected = item.id === selectedId;
                const isTopRec = recommendedIds[0] === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[var(--brand-solid)] bg-[var(--brand-soft-bg)]'
                        : 'border-def subtle-bg hover:border-[var(--border-specular)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            item.group === 'it' ? 'pill-neutral' : 'pill-verified'
                          }`}
                        >
                          {item.group === 'it' ? 'IT / Tech' : 'Non-IT'}
                        </span>
                        {item.categoryTag && (
                          <span className="pill-neutral rounded-full px-2 py-0.5 text-[10px]">
                            {item.categoryTag}
                          </span>
                        )}
                        {isTopRec && (
                          <span className="pill-brand inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>Top Fit</span>
                          </span>
                        )}
                        {isSelected && (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            style={{ color: 'var(--brand-solid)' }}
                          />
                        )}
                      </div>

                      <span className="pill-brand tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold">
                        {item.totalPercent}%
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-pri">
                      {item.name}
                    </h3>

                    {typeof item.matchScore === 'number' && (
                      <p className="mt-1 text-[11px] font-medium text-[var(--verified-fg)]">
                        {item.matchScore}% idea match
                        {item.matchReasons?.[0]
                          ? ` · ${item.matchReasons[0]}`
                          : ''}
                      </p>
                    )}

                    {item.notes && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-sec">
                        {item.notes}
                      </p>
                    )}

                    <div className="tabular-nums mt-2.5 flex flex-wrap gap-1 text-[10.5px] text-mut">
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                        P {item.dims.problem}/25
                      </span>
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                        M {item.dims.market}/25
                      </span>
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                        R {item.dims.readiness}/15
                      </span>
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                        $ {item.dims.monetization}/20
                      </span>
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                        F {item.dims.founder}/15
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
