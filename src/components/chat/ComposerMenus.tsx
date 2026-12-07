'use client';

import { Check, ChevronDown, Folder, Lock, Sparkles, X } from 'lucide-react';
import React, { useEffect } from 'react';
import {
  CHAT_QUICK_COMMANDS,
  ChatQuickCommand,
  COACH_MODE_OPTIONS,
  CoachMode,
} from './chatCommands';

export interface ComposerWorkspaceOption {
  id: string | null;
  label: string;
  meta: string;
}

const MODE_DESCRIPTIONS: Record<CoachMode, string> = {
  Challenge: 'Stress-test risks & weak spots',
  Script: 'Outreach & interview questions',
  Synthesize: 'Organize proof & pick next step',
};

interface ComposerFeaturesMenuProps {
  open: boolean;
  onClose: () => void;
  direction: 'up' | 'down';
  workspaces: ComposerWorkspaceOption[];
  selectedWorkspaceId: string | null;
  onSelectWorkspace: (id: string | null) => void;
  commands?: ChatQuickCommand[];
  onSelectCommand: (cmd: ChatQuickCommand) => void;
  isAuthenticated?: boolean;
  onRequestAuth?: (reason: string) => void;
}

export function ComposerFeaturesMenu({
  open,
  onClose,
  direction,
  workspaces,
  selectedWorkspaceId,
  onSelectWorkspace,
  commands = CHAT_QUICK_COMMANDS,
  onSelectCommand,
  isAuthenticated = true,
  onRequestAuth,
}: ComposerFeaturesMenuProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const featuresBody = (
    <div className="space-y-4">
      {/* Workspace context */}
      <section className="space-y-2">
        <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-mut">
          Workspace context
        </h3>
        <div className="space-y-1.5">
          {workspaces.map((item) => {
            const isSelected = item.id === selectedWorkspaceId;
            return (
              <button
                key={item.id ?? '__none__'}
                type="button"
                onClick={() => {
                  onSelectWorkspace(item.id);
                  onClose();
                }}
                className={`flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? 'border-[var(--brand-solid)] bg-[var(--brand-soft-bg)] text-pri'
                    : 'border-def subtle-bg text-sec hover:border-[var(--border-specular)] hover:text-pri'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Folder className="h-4 w-4 shrink-0 text-mut" />
                  <span className="truncate font-semibold">
                    {item.id ? item.label : 'No workspace (new idea)'}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="pill-neutral tabular-nums rounded-full px-2 py-0.5 text-[11px]">
                    {item.meta}
                  </span>
                  {isSelected && (
                    <Check
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--brand-solid)' }}
                    />
                  )}
                </span>
              </button>
            );
          })}

          {!isAuthenticated && onRequestAuth && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestAuth(
                  'Sign in to attach an existing workspace to your chat.',
                );
              }}
              className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl border border-def subtle-bg px-3 py-2 text-left text-xs font-semibold transition hover:border-[var(--border-specular)]"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Sign in to attach your workspaces</span>
            </button>
          )}
        </div>
      </section>

      {/* Quick prompts */}
      <section className="space-y-2">
        <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-mut">
          Quick prompts
        </h3>
        <div className="space-y-1.5">
          {commands.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => {
                onSelectCommand(cmd);
                onClose();
              }}
              className="flex min-h-[44px] w-full items-start justify-between gap-3 rounded-xl border border-def subtle-bg px-3 py-2 text-left transition hover:border-[var(--border-specular)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-mut" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-pri">{cmd.label}</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-mut">
                    {cmd.description}
                  </p>
                </div>
              </div>
              <span className="pill-neutral shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium">
                {cmd.mode}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );

  const desktopPosClass =
    direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <>
      {/* Mobile Bottom Sheet */}
      <div
        className="fixed inset-0 z-[80] flex items-end bg-black/55 md:hidden"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Coach tools"
      >
        <div
          className="prism-card animate-in max-h-[82dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl p-4 shadow-2xl"
          style={{
            paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-specular)]" />
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-pri">Coach tools</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close coach tools"
              className="btn-ghost flex h-10 w-10 items-center justify-center rounded-full text-mut hover:text-pri"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {featuresBody}
        </div>
      </div>

      {/* Desktop / Web Floating Glass Popover */}
      <div
        role="dialog"
        aria-label="Coach tools"
        className={`prism-select-menu animate-in absolute left-0 z-50 hidden max-h-[min(calc(100dvh-260px),420px)] w-[min(360px,100%)] overflow-y-auto overscroll-contain rounded-2xl p-3.5 shadow-2xl md:block ${desktopPosClass}`}
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-def pb-2">
          <span className="text-xs font-semibold text-pri">Coach tools</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coach tools"
            className="rounded-lg p-1 text-mut transition hover:bg-[var(--bg-hover)] hover:text-pri"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {featuresBody}
      </div>
    </>
  );
}

interface CoachModeDropdownProps {
  value: CoachMode;
  onChange: (mode: CoachMode) => void;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  direction: 'up' | 'down';
}

export function CoachModeDropdown({
  value,
  onChange,
  open,
  onToggle,
  onClose,
  direction,
}: CoachModeDropdownProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const panelPosClass =
    direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Coaching mode: ${value}`}
        className={`pill-neutral inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition hover:opacity-90 ${
          open ? 'ring-1 ring-[var(--brand-solid)]' : ''
        }`}
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select coaching mode"
          className={`prism-select-menu select-pop absolute left-0 z-50 w-64 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5 shadow-2xl ${panelPosClass}`}
        >
          {COACH_MODE_OPTIONS.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  onClose();
                }}
                className={`prism-select-option flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)] ${
                  isSelected ? 'is-selected bg-[var(--brand-soft-bg)]' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-pri">{opt.label}</p>
                  <p className="text-[11px] leading-snug text-mut">
                    {MODE_DESCRIPTIONS[opt.value]}
                  </p>
                </div>
                {isSelected && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: 'var(--brand-solid)' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
