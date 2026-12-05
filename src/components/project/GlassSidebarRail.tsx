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

interface RailItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  done: boolean;
  meta: string;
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

  const phases: { label: string; items: RailItem[] }[] = [
    {
      label: 'Clarify',
      items: [
        {
          id: 'scorecard',
          name: 'Validation score',
          icon: Gauge,
          done: scorePercent >= 70,
          meta: `${scorePercent}%`,
        },
        { id: 'overview', name: 'Idea brief', icon: FileText, done: false, meta: '' },
        {
          id: 'hypotheses',
          name: 'Hypotheses & risks',
          icon: ShieldAlert,
          done: false,
          meta: hypothesesCount ? String(hypothesesCount) : '',
        },
      ],
    },
    {
      label: 'Test',
      items: [
        { id: 'plan', name: 'Validation plan', icon: Compass, done: false, meta: '' },
        {
          id: 'experiments',
          name: 'Experiments',
          icon: FlaskConical,
          done: false,
          meta: experimentsCount ? String(experimentsCount) : '',
        },
        {
          id: 'evidence',
          name: 'Evidence',
          icon: Database,
          done: verifiedEvidenceCount > 0,
          meta: verifiedEvidenceCount ? `${verifiedEvidenceCount} verified` : '',
        },
      ],
    },
    {
      label: 'Decide',
      items: [
        { id: 'insights', name: 'Insights', icon: Lightbulb, done: false, meta: '' },
        {
          id: 'decision',
          name: 'Decision & report',
          icon: CheckCircle2,
          done: false,
          meta: '',
        },
      ],
    },
  ];

  const renderItem = (it: RailItem) => {
    const Icon = it.icon;
    const active = it.id === activeTab;
    return (
      <button
        key={it.id}
        type="button"
        onClick={() => onSelectTab(it.id)}
        aria-label={it.name}
        aria-current={active ? 'page' : undefined}
        className={`rail-item ${active ? 'is-active' : ''}`}
      >
        <Icon className="rail-icon" />
        {it.done && <span className="rail-done" aria-hidden />}
        <span className="rail-label min-w-0 flex-1 truncate">{it.name}</span>
        {it.meta && (
          <span className="rail-meta tabular-nums text-[12.5px] font-medium text-mut">
            {it.meta}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside
      aria-label="Workspace sections"
      className={`apple-glass-rail h-[calc(100vh-92px)] justify-between ${pinned ? 'is-pinned' : ''}`}
    >
      <button
        type="button"
        onClick={onTogglePin}
        aria-label={pinned ? 'Collapse sidebar' : 'Keep sidebar open'}
        className="rail-item"
      >
        {pinned ? (
          <PanelLeftClose className="rail-icon" />
        ) : (
          <PanelLeftOpen className="rail-icon" />
        )}
        <span className="rail-label">{pinned ? 'Collapse' : 'Keep open'}</span>
      </button>

      <nav className="scroll-none min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {phases.map((ph) => (
          <div key={ph.label}>
            <div className="rail-phase-head">
              <span className="rail-phase-line" aria-hidden />
              <span className="rail-phase-title text-[12px] font-semibold text-mut">
                {ph.label}
              </span>
            </div>
            <div className="space-y-0.5">{ph.items.map(renderItem)}</div>
          </div>
        ))}
      </nav>

      <div className="mt-2 space-y-0.5 border-t border-def pt-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rail-item"
        >
          {theme === 'dark' ? (
            <Sun className="rail-icon" />
          ) : (
            <Moon className="rail-icon" />
          )}
          <span className="rail-label">
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          aria-label="Settings"
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          className={`rail-item ${activeTab === 'settings' ? 'is-active' : ''}`}
        >
          <Settings className="rail-icon" />
          <span className="rail-label min-w-0 flex-1 truncate">Settings</span>
          {archivedCount > 0 && (
            <span className="rail-meta tabular-nums text-[12.5px] text-mut">
              {archivedCount} archived
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
