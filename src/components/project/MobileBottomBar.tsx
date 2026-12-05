'use client';

import {
  FlaskConical,
  Gauge,
  Plus,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import React from 'react';
import { useAppShell } from '../../context/AppShellContext';

interface MobileBottomBarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export function MobileBottomBar({
  activeTab,
  onSelectTab,
}: MobileBottomBarProps) {
  const { openQuickLog } = useAppShell();

  const items: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    isAction?: boolean;
  }> = [
    { id: 'scorecard', label: 'Score', icon: <Gauge className="h-4 w-4" /> },
    {
      id: 'hypotheses',
      label: 'Risks',
      icon: <ShieldAlert className="h-4 w-4" />,
    },
    {
      id: 'quick_log',
      label: 'Log',
      icon: <Plus className="h-5 w-5" />,
      isAction: true,
    },
    {
      id: 'experiments',
      label: 'Tests',
      icon: <FlaskConical className="h-4 w-4" />,
    },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <nav
      aria-label="Workspace mobile navigation"
      className="prism-glass fixed inset-x-0 bottom-0 z-30 border-t border-def px-2 py-1.5 lg:hidden"
    >
      <div className="mx-auto grid w-full max-w-md grid-cols-5 items-center">
        {items.map((item) => {
          if (item.isAction) {
            return (
              <div key={item.id} className="flex justify-center">
                <button
                  type="button"
                  onClick={() => openQuickLog()}
                  aria-label="Quick Log Evidence"
                  className="btn-brand flex h-10 w-10 items-center justify-center rounded-full shadow-lg"
                >
                  {item.icon}
                </button>
              </div>
            );
          }

          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition"
              style={{
                color: active ? 'var(--brand-soft-fg)' : 'var(--text-muted)',
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
