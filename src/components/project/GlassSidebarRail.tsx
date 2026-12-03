'use client';

import {
  CheckCircle2,
  Compass,
  Database,
  FileText,
  FlaskConical,
  Gauge,
  Lightbulb,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../ui/ToastProvider';

interface GlassSidebarRailProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  pinned: boolean;
  onTogglePin: () => void;
  scorePercent: number;
  hypothesesCount: number;
  experimentsCount: number;
  verifiedEvidenceCount: number;
  archivedCount: number;
}

export function GlassSidebarRail({
  activeTab,
  onSelectTab,
  pinned,
  onTogglePin,
  scorePercent,
  hypothesesCount,
  experimentsCount,
  verifiedEvidenceCount,
  archivedCount,
}: GlassSidebarRailProps) {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const phases = [
    {
      label: '1. CLARIFY',
      items: [
        {
          id: 'scorecard',
          name: 'Validation Score',
          icon: Gauge,
          done: scorePercent >= 70,
          badge: `${scorePercent}%`,
        },
        {
          id: 'overview',
          name: 'Idea Brief',
          icon: FileText,
          done: true,
          badge: '',
        },
        {
          id: 'hypotheses',
          name: 'Hypotheses & Risks',
          icon: ShieldAlert,
          done: hypothesesCount > 0,
          badge: String(hypothesesCount),
        },
      ],
    },
    {
      label: '2. TEST',
      items: [
        {
          id: 'plan',
          name: 'Validation Plan',
          icon: Compass,
          done: true,
          badge: '',
        },
        {
          id: 'experiments',
          name: 'Experiments',
          icon: FlaskConical,
          done: experimentsCount > 0,
          badge: String(experimentsCount),
        },
        {
          id: 'evidence',
          name: 'Evidence Vault',
          icon: Database,
          done: verifiedEvidenceCount > 0,
          badge: `${verifiedEvidenceCount}✓`,
        },
      ],
    },
    {
      label: '3. DECIDE',
      items: [
        {
          id: 'insights',
          name: 'Insights',
          icon: Lightbulb,
          done: false,
          badge: '',
        },
        {
          id: 'decision',
          name: 'Decision & Report',
          icon: CheckCircle2,
          done: false,
          badge: '',
        },
      ],
    },
  ];

  const handleThemeSwitch = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'brand');
  };

  return (
    <aside
      className={`apple-glass-rail hidden justify-between p-2.5 lg:flex ${
        pinned ? 'is-pinned' : ''
      }`}
    >
      <div className="space-y-4 overflow-y-auto overflow-x-hidden pr-0.5">
        <div className="border-b border-def pb-2">
          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? 'Collapse sidebar' : 'Pin sidebar open'}
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs text-mut transition hover:bg-white/10 hover:text-pri"
          >
            {pinned ? (
              <PanelLeftClose className="h-4 w-4 shrink-0" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            )}
            <span className="rail-label text-[10px] font-bold uppercase tracking-widest">
              {pinned ? 'Collapse' : 'Pin Sidebar'}
            </span>
          </button>
        </div>

        {phases.map((ph, pIdx) => (
          <div key={ph.label}>
            {pIdx > 0 && <div className="rail-phase-divider" />}
            <div className="rail-phase-title mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
              {ph.label}
            </div>
            <div className="space-y-1">
              {ph.items.map((it) => {
                const Icon = it.icon;
                const active = it.id === activeTab;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onSelectTab(it.id)}
                    title={it.name}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                      active
                        ? 'nav-active-pill font-bold'
                        : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon
                        className="h-4 w-4 shrink-0"
                        style={{
                          color: active
                            ? 'var(--brand-soft-fg)'
                            : 'var(--text-muted)',
                        }}
                      />
                      <span className="rail-label truncate">{it.name}</span>
                    </span>
                    <span className="rail-meta flex shrink-0 items-center gap-1.5">
                      {it.badge && (
                        <span className="mono tabular-nums text-[11px] text-mut">
                          {it.badge}
                        </span>
                      )}
                      {it.done && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--verified-solid)' }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Utility Stack: Light/Dark Toggle + Settings */}
      <div className="space-y-1 border-t border-def pt-2.5">
        <button
          type="button"
          onClick={handleThemeSwitch}
          title="Switch Light / Dark Mode"
          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-sec transition hover:bg-white/5 hover:text-pri"
        >
          <span className="flex min-w-0 items-center gap-3">
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0 text-mut" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-mut" />
            )}
            <span className="rail-label truncate">
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
          </span>
          <span className="rail-meta pill-neutral rounded-md px-1.5 py-0.5 text-[10px]">
            {theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          title="Settings, Profile & Archived"
          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
            activeTab === 'settings'
              ? 'nav-active-pill font-bold'
              : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
          }`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Settings
              className="h-4 w-4 shrink-0"
              style={{
                color:
                  activeTab === 'settings'
                    ? 'var(--brand-soft-fg)'
                    : 'var(--text-muted)',
              }}
            />
            <span className="rail-label truncate">Settings</span>
          </span>
          <span className="rail-meta mono text-[10px] text-mut">
            {archivedCount}
          </span>
        </button>
      </div>
    </aside>
  );
}
