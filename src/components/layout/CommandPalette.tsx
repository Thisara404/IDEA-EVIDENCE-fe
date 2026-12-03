'use client';

import {
  Compass,
  FlaskConical,
  Gauge,
  LayoutGrid,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useTheme } from '../../context/ThemeContext';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const {
    cmdKOpen,
    closeCmdK,
    activeProjects,
    activeProjectId,
    setActiveProjectId,
    openQuickLog,
    openCoachDrawer,
  } = useAppShell();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (cmdKOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [cmdKOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      {
        id: 'quick-log',
        group: 'Actions',
        label: 'Log Quick Evidence (30s Capture)',
        hint: 'Evidence Vault',
        icon: <Plus className="h-4 w-4" />,
        run: () => {
          closeCmdK();
          openQuickLog();
        },
      },
      {
        id: 'coach',
        group: 'Actions',
        label: 'Open AI Coach Drawer',
        hint: '@workspace',
        icon: <MessageSquare className="h-4 w-4" />,
        run: () => {
          closeCmdK();
          openCoachDrawer();
        },
      },
      {
        id: 'new-chat',
        group: 'Actions',
        label: 'Go to Full AI Discovery Chat',
        hint: '/chat',
        icon: <MessageSquare className="h-4 w-4" />,
        run: () => {
          closeCmdK();
          router.push('/chat');
        },
      },
      {
        id: 'dashboard',
        group: 'Navigation',
        label: 'Open Dashboard',
        hint: '/dashboard',
        icon: <LayoutGrid className="h-4 w-4" />,
        run: () => {
          closeCmdK();
          router.push('/dashboard');
        },
      },
      {
        id: 'assessment',
        group: 'Navigation',
        label: 'Start or Resume Idea Assessment',
        hint: '/assessment',
        icon: <Compass className="h-4 w-4" />,
        run: () => {
          closeCmdK();
          router.push('/assessment');
        },
      },
      {
        id: 'theme',
        group: 'Preferences',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        hint: 'Obsidian Prism',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          ),
        run: () => {
          toggleTheme();
          closeCmdK();
        },
      },
    ];

    if (activeProjectId) {
      const views = [
        { tab: 'scorecard', label: '100% Validation Scorecard', icon: <Gauge className="h-4 w-4" /> },
        { tab: 'hypotheses', label: '3×3 Risk Matrix & Hypotheses', icon: <ShieldAlert className="h-4 w-4" /> },
        { tab: 'experiments', label: 'Validation Experiments', icon: <FlaskConical className="h-4 w-4" /> },
        { tab: 'settings', label: 'Workspace & Profile Settings', icon: <Settings className="h-4 w-4" /> },
      ];
      for (const v of views) {
        list.push({
          id: `tab-${v.tab}`,
          group: 'Active Workspace',
          label: v.label,
          hint: 'Current workspace',
          icon: v.icon,
          run: () => {
            closeCmdK();
            router.push(`/projects/${activeProjectId}?tab=${v.tab}`);
          },
        });
      }
    }

    for (const p of activeProjects) {
      const score = p.metrics?.scorePercent ?? 0;
      list.push({
        id: `ws-${p._id}`,
        group: 'Switch Workspace',
        label: p.title,
        hint: `${score}%`,
        icon: <Gauge className="h-4 w-4" />,
        run: () => {
          setActiveProjectId(p._id);
          closeCmdK();
          router.push(`/projects/${p._id}`);
        },
      });
    }

    return list;
  }, [
    activeProjects,
    activeProjectId,
    closeCmdK,
    openCoachDrawer,
    openQuickLog,
    router,
    setActiveProjectId,
    theme,
    toggleTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        (i.hint && i.hint.toLowerCase().includes(q)),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!cmdKOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCmdK();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0
            ? (prev - 1 + filtered.length) % filtered.length
            : 0,
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cmdKOpen, closeCmdK, filtered, selectedIndex]);

  if (!cmdKOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-16 sm:pt-24">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closeCmdK}
      />
      <div
        className="prism-card animate-in relative z-10 w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
      >
        <div className="flex items-center gap-2.5 border-b border-def px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-mut" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, scorecard, risk matrix, or quick log..."
            className="w-full bg-transparent text-sm text-pri placeholder-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={closeCmdK}
            className="rounded-lg p-1 text-mut transition hover:text-pri"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-mut">
              No matching commands found.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.run}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--brand-soft)',
                          color: 'var(--brand-soft-fg)',
                        }
                      : undefined
                  }
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={active ? '' : 'text-mut'}>
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-pri">
                        {item.label}
                      </p>
                      <p className="text-[10px] text-mut">{item.group}</p>
                    </div>
                  </div>
                  {item.hint && (
                    <span className="pill-neutral tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                      {item.hint}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-def px-4 py-2 text-[10px] text-mut">
          <span>Use ↑ ↓ to navigate, Enter to run</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
