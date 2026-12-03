'use client';

import Chart from 'chart.js/auto';
import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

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

export function ScoreComparisonChart({
  dimensions,
  totalPercent,
  verifiedPercent,
  benchmarkId,
  onSelectDimension,
}: ScoreComparisonChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions?.length) return;

    const isLight = theme === 'light';
    const gridColor = isLight
      ? 'rgba(15, 23, 42, 0.08)'
      : 'rgba(255, 255, 255, 0.06)';
    const textColor = isLight ? '#475569' : '#94A3B8';
    const surfaceBg = isLight ? '#FFFFFF' : '#11131B';
    const brandColor = isLight ? '#4F46E5' : '#6366F1';
    const verifiedColor = isLight ? '#059669' : '#10B981';
    const benchColor = isLight ? '#0284C7' : '#38BDF8';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gradient = ctx.createLinearGradient(0, 0, 0, 230);
    gradient.addColorStop(
      0,
      isLight ? 'rgba(79, 70, 229, 0.22)' : 'rgba(99, 102, 241, 0.28)',
    );
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    const datasets: any[] = [
      {
        label: `Your Idea (${totalPercent}%)`,
        data: dimensions.map((d) => Math.round((d.score / d.max) * 100)),
        borderColor: brandColor,
        backgroundColor: gradient,
        borderWidth: 2.5,
        fill: true,
        tension: 0.35,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: brandColor,
        pointBorderColor: surfaceBg,
        pointBorderWidth: 2,
      },
      {
        label: `Verified Proof Only (${verifiedPercent}%)`,
        data: dimensions.map((d) => Math.round((d.verified / d.max) * 100)),
        borderColor: verifiedColor,
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: verifiedColor,
        pointBorderColor: surfaceBg,
        pointBorderWidth: 1.5,
      },
    ];

    if (benchmarkId !== 'none') {
      const bench = SCORE_BENCHMARKS[benchmarkId];
      datasets.push({
        label: `${bench.name} — ${bench.totalPercent}%`,
        data: dimensions.map((d) =>
          Math.round(((bench.dims[d.key] || 0) / d.max) * 100),
        ),
        borderColor: benchColor,
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 4],
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: benchColor,
        pointBorderColor: surfaceBg,
        pointBorderWidth: 1.5,
      });
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dimensions.map((d) => d.short),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        onClick: (_event, elements) => {
          if (elements && elements.length > 0) {
            const idx = elements[0].index;
            if (dimensions[idx]) {
              onSelectDimension(dimensions[idx].key);
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isLight
              ? 'rgba(15, 23, 42, 0.94)'
              : 'rgba(24, 27, 39, 0.96)',
            titleColor: '#F1F5F9',
            bodyColor: '#CBD5E1',
            borderColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
            padding: 10,
            callbacks: {
              label: (context) =>
                `${context.dataset.label?.split(' (')[0]}: ${context.parsed.y}%`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { size: 11, weight: 'bold' },
            },
          },
          y: {
            min: 0,
            max: 100,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              stepSize: 25,
              font: { size: 10 },
              callback: (v) => `${v}%`,
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [dimensions, totalPercent, verifiedPercent, benchmarkId, theme, onSelectDimension]);

  return (
    <div className="relative h-[220px] w-full sm:h-[250px]">
      <canvas ref={canvasRef} />
    </div>
  );
}
