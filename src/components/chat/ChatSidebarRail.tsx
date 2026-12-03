'use client';

import {
  Archive,
  ArchiveRestore,
  MessageSquare,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useToast } from '../ui/ToastProvider';

interface ChatSidebarRailProps {
  threads: any[];
  currentThreadId?: string;
  pinned: boolean;
  onTogglePinRail: () => void;
  onNewChat: () => void;
  onSelectThread: (threadId: string) => void;
  onTogglePinThread: (thread: any) => void;
  onToggleArchiveThread: (thread: any) => void;
  onDeleteThread: (thread: any) => void;
  onMinimizeToCorner: () => void;
}

export function ChatSidebarRail({
  threads,
  currentThreadId,
  pinned,
  onTogglePinRail,
  onNewChat,
  onSelectThread,
  onTogglePinThread,
  onToggleArchiveThread,
  onDeleteThread,
  onMinimizeToCorner,
}: ChatSidebarRailProps) {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [filterView, setFilterView] = useState<'active' | 'archived'>('active');

  const activeThreads = threads.filter((t) => !t.isArchived);
  const archivedThreads = threads.filter((t) => Boolean(t.isArchived));
  const pinnedThreads = activeThreads.filter((t) => Boolean(t.isPinned));
  const recentThreads = activeThreads.filter((t) => !t.isPinned);

  const handleThemeSwitch = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'brand');
  };

  const renderThreadRow = (t: any) => {
    const isActive = t._id === currentThreadId;
    return (
      <div
        key={t._id}
        className={`group relative flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
          isActive
            ? 'nav-active-pill font-bold'
            : 'font-medium text-sec hover:bg-white/5 hover:text-pri'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectThread(t._id)}
          title={t.title}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="relative shrink-0">
            <MessageSquare
              className="h-4 w-4"
              style={{
                color: isActive ? 'var(--brand-soft-fg)' : 'var(--text-muted)',
              }}
            />
            {t.isPinned && (
              <span
                className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--brand-solid)' }}
              />
            )}
          </span>
          <div className="rail-label min-w-0 flex-1">
            <p className="truncate text-xs text-pri">{t.title}</p>
            <p className="truncate text-[10px] font-normal text-mut">
              {t.messages?.length || 0} msgs ·{' '}
              {t.updatedAt
                ? new Date(t.updatedAt).toLocaleDateString()
                : 'Now'}
            </p>
          </div>
        </button>

        {/* Thread Pin / Archive / Delete quick actions */}
        <div className="rail-meta shrink-0">
          <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
            {!t.isArchived && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePinThread(t);
                }}
                title={t.isPinned ? 'Unpin chat' : 'Pin chat'}
                aria-label={t.isPinned ? 'Unpin chat' : 'Pin chat'}
                className="rounded-lg p-1 text-mut transition hover:bg-white/10 hover:text-pri"
              >
                {t.isPinned ? (
                  <PinOff className="h-3 w-3" />
                ) : (
                  <Pin className="h-3 w-3" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleArchiveThread(t);
              }}
              title={t.isArchived ? 'Restore chat' : 'Archive chat'}
              aria-label={t.isArchived ? 'Restore chat' : 'Archive chat'}
              className="rounded-lg p-1 text-mut transition hover:bg-white/10 hover:text-pri"
            >
              {t.isArchived ? (
                <ArchiveRestore className="h-3 w-3" />
              ) : (
                <Archive className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteThread(t);
              }}
              title="Delete conversation"
              aria-label="Delete conversation"
              className="rounded-lg p-1 text-mut transition hover:bg-rose-500/15 hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <aside
      className={`apple-glass-rail hidden justify-between p-2.5 lg:flex ${
        pinned ? 'is-pinned' : ''
      }`}
    >
      <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-hidden">
        {/* Collapse / Pin Rail */}
        <div className="border-b border-def pb-2">
          <button
            type="button"
            onClick={onTogglePinRail}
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

        {/* + New Chat CTA */}
        <button
          type="button"
          onClick={onNewChat}
          title="Start a new chat"
          className="btn-brand flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-2.5 py-2.5 text-xs font-semibold"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span className="rail-label truncate">New Chat</span>
        </button>

        {/* Active / Archived Segmented Filter */}
        <div className="rail-label shrink-0">
          <SegmentedControl
            value={filterView}
            onChange={(v) => setFilterView(v as 'active' | 'archived')}
            className="w-full justify-between"
            options={[
              { value: 'active', label: `Active (${activeThreads.length})` },
              {
                value: 'archived',
                label: `Archived (${archivedThreads.length})`,
              },
            ]}
          />
        </div>

        {/* Conversation List */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden pr-0.5">
          {filterView === 'active' ? (
            <>
              {pinnedThreads.length > 0 && (
                <div>
                  <div className="rail-phase-title mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
                    Pinned
                  </div>
                  <div className="space-y-1">
                    {pinnedThreads.map(renderThreadRow)}
                  </div>
                  <div className="rail-phase-divider" />
                </div>
              )}

              <div>
                <div className="rail-phase-title mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
                  Recent
                </div>
                {recentThreads.length === 0 && pinnedThreads.length === 0 ? (
                  <p className="rail-label px-2.5 py-3 text-[11px] text-mut">
                    No active chats yet.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {recentThreads.map(renderThreadRow)}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div>
              <div className="rail-phase-title mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-mut">
                Archived
              </div>
              {archivedThreads.length === 0 ? (
                <p className="rail-label px-2.5 py-4 text-[11px] text-mut">
                  No archived conversations.
                </p>
              ) : (
                <div className="space-y-1">
                  {archivedThreads.map(renderThreadRow)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Utility Stack: Light/Dark Mode + Minimize */}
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
          onClick={onMinimizeToCorner}
          title="Minimize to bottom-right drawer"
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-sec transition hover:bg-white/5 hover:text-pri"
        >
          <Minimize2 className="h-4 w-4 shrink-0 text-mut" />
          <span className="rail-label truncate">Minimize to Corner</span>
        </button>
      </div>
    </aside>
  );
}
