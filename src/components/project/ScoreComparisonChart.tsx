'use client';

import React, { useMemo, useState } from 'react';

export interface BenchmarkSpec {
  id: 'none' | 'airbnb' | 'uber' | 'canva';
  name: string;
  totalPercent: number;
  dims: Record<string, number>;
}

export const SCORE_BENCHMARKS: Record<
  'airbnb' | 'uber' | 'canva',
  BenchmarkSpec
> = {
  airbnb: {
    id: 'airbnb',
    name: 'Airbnb (2008)',
    totalPercent: 94,
    dims: { problem: 24, market: 24, readiness: 14, monetization: 18, founder: 14 },
  },
  uber: {
    id: 'uber',
    name: 'Uber (2009)',
    totalPercent: 99,
    dims: { problem: 24, market: 25, readiness: 15, monetization: 20, founder: 15 },
  },
  canva: {
    id: 'canva',
    name: 'Canva (2012)',
    totalPercent: 100,
    dims: { problem: 25, market: 25, readiness: 15, monetization: 20, founder: 15 },
  },
};

interface ScoreComparisonChartProps {
  dimensions: any[];
  totalPercent: number;
  verifiedPercent: number;
  benchmarkId: 'none' | 'airbnb' | 'uber' | 'canva';
  onSelectDimension: (dimKey: string) => void;
}

const VB_W = 560;
const VB_H = 220;
const PAD_L = 40;
const PAD_R = 24;
const PAD_T = 18;
const PAD_B = 34;
const PLOT_W = VB_W - PAD_L - PAD_R;
const PLOT_H = VB_H - PAD_T - PAD_B;

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.max(PAD_T, Math.min(PAD_T + PLOT_H, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.max(PAD_T, Math.min(PAD_T + PLOT_H, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function ScoreComparisonChart({
  dimensions,
  totalPercent,
  verifiedPercent,
  benchmarkId,
  onSelectDimension,
}: ScoreComparisonChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const safeDims = Array.isArray(dimensions) ? dimensions : [];
    const count = Math.max(1, safeDims.length);
    const stepX = count > 1 ? PLOT_W / (count - 1) : 0;

    const toY = (pct: number) =>
      PAD_T + ((100 - Math.max(0, Math.min(100, pct))) / 100) * PLOT_H;

    const ideaPts = safeDims.map((d, i) => {
      const pct = d.max ? Math.round((d.score / d.max) * 100) : 0;
      return { x: PAD_L + i * stepX, y: toY(pct), pct, short: d.short, key: d.key };
    });

    const verPts = safeDims.map((d, i) => {
      const pct = d.max ? Math.round((d.verified / d.max) * 100) : 0;
      return { x: PAD_L + i * stepX, y: toY(pct), pct };
    });

    const benchSpec = benchmarkId !== 'none' ? SCORE_BENCHMARKS[benchmarkId] : null;
    const benchPts = benchSpec
      ? safeDims.map((d, i) => {
          const pct = d.max
            ? Math.round(((benchSpec.dims[d.key] || 0) / d.max) * 100)
            : 0;
          return { x: PAD_L + i * stepX, y: toY(pct), pct };
        })
      : null;

    const ideaLine = buildSmoothPath(ideaPts);
    const bottomY = PAD_T + PLOT_H;
    const ideaArea =
      ideaPts.length > 1
        ? `${ideaLine} L ${ideaPts[ideaPts.length - 1].x.toFixed(1)} ${bottomY} L ${ideaPts[0].x.toFixed(1)} ${bottomY} Z`
        : '';

    return {
      ideaPts,
      verPts,
      benchPts,
      benchSpec,
      ideaLine,
      ideaArea,
      verLine: buildSmoothPath(verPts),
      benchLine: benchPts ? buildSmoothPath(benchPts) : '',
      colWidth: count > 1 ? stepX : PLOT_W,
    };
  }, [dimensions, benchmarkId]);

  if (!chartData.ideaPts.length) {
    return <div className="skeleton h-[220px] w-full rounded-2xl sm:h-[250px]" />;
  }

  const activeIdea =
    activeIdx !== null && chartData.ideaPts[activeIdx]
      ? chartData.ideaPts[activeIdx]
      : null;
  const activeVer =
    activeIdx !== null && chartData.verPts[activeIdx]
      ? chartData.verPts[activeIdx]
      : null;
  const activeBench =
    activeIdx !== null && chartData.benchPts?.[activeIdx]
      ? chartData.benchPts[activeIdx]
      : null;

  return (
    <div
      className="relative h-[220px] w-full select-none sm:h-[250px]"
      onMouseLeave={() => setActiveIdx(null)}
    >
      {activeIdea && (
        <div className="pointer-events-none absolute right-2 top-1 z-10 flex flex-wrap items-center gap-2.5 rounded-xl border border-def px-3 py-1.5 text-[11.5px] font-semibold shadow-md"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <span className="text-pri">{activeIdea.short}:</span>
          <span style={{ color: 'var(--brand-soft-fg)' }}>
            Idea {activeIdea.pct}%
          </span>
          {activeVer && (
            <span style={{ color: 'var(--verified-fg)' }}>
              Verified {activeVer.pct}%
            </span>
          )}
          {activeBench && chartData.benchSpec && (
            <span className="text-mut">
              {chartData.benchSpec.name.split(' ')[0]} {activeBench.pct}%
            </span>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`Validation score comparison chart, total ${totalPercent}%, verified ${verifiedPercent}%`}
      >
        <defs>
          <linearGradient id="scoreChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              style={{ stopColor: 'var(--brand-solid)', stopOpacity: 0.18 }}
            />
            <stop
              offset="100%"
              style={{ stopColor: 'var(--brand-solid)', stopOpacity: 0.0 }}
            />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((pct) => {
          const y = PAD_T + ((100 - pct) / 100) * PLOT_H;
          return (
            <g key={pct}>
              <line
                x1={PAD_L}
                y1={y}
                x2={VB_W - PAD_R}
                y2={y}
                stroke="var(--border-default)"
                strokeWidth="1"
              />
              <text
                x={PAD_L - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10"
              >
                {pct}%
              </text>
            </g>
          );
        })}

        {activeIdea && (
          <line
            x1={activeIdea.x}
            y1={PAD_T}
            x2={activeIdea.x}
            y2={PAD_T + PLOT_H}
            stroke="var(--border-specular)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {chartData.ideaArea && (
          <path d={chartData.ideaArea} fill="url(#scoreChartFill)" />
        )}

        {chartData.benchLine && (
          <path
            d={chartData.benchLine}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        )}

        <path
          d={chartData.verLine}
          fill="none"
          stroke="var(--verified-solid)"
          strokeWidth="2"
        />

        <path
          d={chartData.ideaLine}
          fill="none"
          stroke="var(--brand-solid)"
          strokeWidth="2.5"
        />

        {chartData.ideaPts.map((pt, i) => {
          const verPt = chartData.verPts[i];
          const benchPt = chartData.benchPts?.[i];
          const isActive = activeIdx === i;
          return (
            <g key={pt.key}>
              {benchPt && (
                <circle
                  cx={benchPt.x}
                  cy={benchPt.y}
                  r={isActive ? 5 : 3.5}
                  fill="var(--text-muted)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                />
              )}
              {verPt && (
                <circle
                  cx={verPt.x}
                  cy={verPt.y}
                  r={isActive ? 5.5 : 4}
                  fill="var(--verified-solid)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 6.5 : 5}
                fill="var(--brand-solid)"
                stroke="var(--bg-surface)"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={VB_H - 9}
                textAnchor="middle"
                fill={isActive ? 'var(--text-primary)' : 'var(--text-secondary)'}
                fontSize="11"
                fontWeight="700"
              >
                {pt.short}
              </text>
              <rect
                x={pt.x - chartData.colWidth / 2}
                y={PAD_T - 6}
                width={chartData.colWidth}
                height={PLOT_H + 32}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => {
                  setActiveIdx(i);
                  onSelectDimension(pt.key);
                }}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
