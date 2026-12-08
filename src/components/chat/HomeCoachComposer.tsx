'use client';

import {
  ArrowUp,
  ClipboardList,
  FlaskConical,
  Gauge,
  Lock,
  MessageSquareText,
  Plus,
  ShieldAlert,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { trackEvent } from '../../lib/analytics';
import { getProjectShortName } from '../../lib/score-utils';
import {
  autoResizeTextarea,
  CHAT_QUICK_COMMANDS,
  ChatQuickCommand,
  CoachMode,
  ComposerTriggerState,
  detectComposerTrigger,
  getChatValidationError,
  isSendableMessage,
} from './chatCommands';
import { CoachModeDropdown, ComposerFeaturesMenu } from './ComposerMenus';

interface HomeCoachComposerProps {
  isAuthenticated: boolean;
  activeProjects: any[];
  starting: boolean;
  onStartChat: (payload: {
    text: string;
    mode: CoachMode;
    mentionProjectId: string | null;
  }) => void;
  onRequestAuth?: (reason: string) => void;
}

const SIGNED_IN_QUICK_CHIPS: Array<{
  commandId: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { commandId: 'audit', label: 'Audit score', icon: Gauge },
  { commandId: 'outreach', label: 'Write outreach DM', icon: MessageSquareText },
  { commandId: 'risk', label: 'Challenge risk', icon: ShieldAlert },
  { commandId: 'experiment', label: 'Design 48h test', icon: FlaskConical },
  { commandId: 'interview', label: 'Interview script', icon: ClipboardList },
];

const STARTER_IDEA_EXAMPLES = [
  {
    label: 'I want to start a bakery shop',
    seed: 'I want to start a bakery shop in my neighborhood — how should I test if locals will buy daily before renting a shop?',
  },
  {
    label: 'I want to open a small café',
    seed: 'I want to open a small specialty coffee & snack café near offices — what should I prove first?',
  },
  {
    label: 'I have an idea, how do I execute?',
    seed: 'I have a business idea but I do not know how to start or execute it step-by-step. Help me test it safely.',
  },
  {
    label: 'Start my own local business',
    seed: 'I want to start my own local service business for busy families or small shops — help me pick and validate a profitable niche.',
  },
];

export function HomeCoachComposer({
  isAuthenticated,
  activeProjects,
  starting,
  onStartChat,
  onRequestAuth,
}: HomeCoachComposerProps) {
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState<CoachMode>('Challenge');
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<null | '@' | '/'>(null);
  const [inlineTrigger, setInlineTrigger] = useState<ComposerTriggerState>({
    type: null,
    query: '',
    start: 0,
    end: 0,
  });
  const [menuHighlight, setMenuHighlight] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    autoResizeTextarea(textareaRef.current, 64, 220);
  }, [inputText]);

  useEffect(() => {
    if (!activeMenu && !toolsMenuOpen && !modeMenuOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (
        composerBoxRef.current &&
        !composerBoxRef.current.contains(e.target as Node)
      ) {
        setActiveMenu(null);
        setToolsMenuOpen(false);
        setModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [activeMenu, toolsMenuOpen, modeMenuOpen]);

  // Clear attached workspace if user logs out or workspace disappears.
  useEffect(() => {
    if (!isAuthenticated) {
      setSelectedWorkspaceId(null);
    } else if (
      selectedWorkspaceId &&
      !activeProjects.some((p) => p._id === selectedWorkspaceId)
    ) {
      setSelectedWorkspaceId(null);
    }
  }, [isAuthenticated, activeProjects, selectedWorkspaceId]);

  const selectedProject = selectedWorkspaceId
    ? activeProjects.find((p) => p._id === selectedWorkspaceId)
    : undefined;
  const selectedShortName = selectedProject
    ? getProjectShortName(selectedProject.title)
    : null;

  const commandFilter =
    activeMenu === '@' && inlineTrigger.type === '@'
      ? inlineTrigger.query.toLowerCase()
      : '';
  const workspaceFilter =
    activeMenu === '/' && inlineTrigger.type === '/'
      ? inlineTrigger.query.toLowerCase()
      : '';

  const filteredCommands = useMemo(
    () =>
      CHAT_QUICK_COMMANDS.filter(
        (cmd) =>
          !commandFilter ||
          cmd.command.includes(commandFilter) ||
          cmd.label.toLowerCase().includes(commandFilter) ||
          cmd.description.toLowerCase().includes(commandFilter),
      ),
    [commandFilter],
  );

  const allWorkspaceOptions = useMemo(
    () => [
      { id: null as string | null, label: 'New idea discovery', meta: 'no workspace' },
      ...(isAuthenticated
        ? activeProjects.map((p) => ({
            id: p._id as string,
            label: getProjectShortName(p.title),
            meta: `${p.metrics?.scorePercent ?? 45}%`,
          }))
        : []),
    ],
    [isAuthenticated, activeProjects],
  );

  const workspaceMenuOptions = useMemo(() => {
    return allWorkspaceOptions.filter(
      (item) =>
        !workspaceFilter ||
        item.label.toLowerCase().includes(workspaceFilter) ||
        item.meta.toLowerCase().includes(workspaceFilter),
    );
  }, [allWorkspaceOptions, workspaceFilter]);

  const submitCurrent = () => {
    const clean = inputText.trim();
    const err = getChatValidationError(clean);
    if (err) {
      setValidationError(err);
      return;
    }
    if (starting) return;
    setValidationError(null);
    setActiveMenu(null);
    trackEvent('start_coach_chat', {
      mode,
      has_workspace: Boolean(selectedWorkspaceId),
      authenticated: isAuthenticated,
    });
    onStartChat({
      text: clean,
      mode,
      mentionProjectId: selectedWorkspaceId,
    });
  };

  const handleSelectWorkspace = (projId: string | null) => {
    setSelectedWorkspaceId(projId);
    setActiveMenu(null);
    if (inlineTrigger.type === '/') {
      const cleaned = (
        inputText.slice(0, inlineTrigger.start) + inputText.slice(inlineTrigger.end)
      )
        .replace(/\s{2,}/g, ' ')
        .trimStart();
      setInputText(cleaned);
    }
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    textareaRef.current?.focus();
  };

  const handleSelectQuickCommand = (cmd: ChatQuickCommand) => {
    const prompt = cmd.buildPrompt(selectedShortName);
    let nextText = prompt;
    if (inlineTrigger.type === '@') {
      nextText = (
        inputText.slice(0, inlineTrigger.start) +
        prompt +
        inputText.slice(inlineTrigger.end)
      ).trimStart();
    } else if (inputText.trim()) {
      nextText = `${inputText.trim()}\n${prompt}`;
    }

    setMode(cmd.mode);
    setInputText(nextText);
    setActiveMenu(null);
    setInlineTrigger({ type: null, query: '', start: 0, end: 0 });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextText.length, nextText.length);
      }
    });
  };

  const handleChipFill = (text: string, nextMode?: CoachMode) => {
    if (nextMode) setMode(nextMode);
    setInputText(text);
    setActiveMenu(null);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(text.length, text.length);
      }
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const caret = e.target.selectionStart ?? val.length;
    setInputText(val);
    if (validationError) setValidationError(null);
    const trig = detectComposerTrigger(val, caret);
    setInlineTrigger(trig);
    if (trig.type) {
      setActiveMenu(trig.type);
      setMenuHighlight(0);
    } else if (inlineTrigger.type) {
      setActiveMenu(null);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (activeMenu) {
      const count =
        activeMenu === '@' ? filteredCommands.length : workspaceMenuOptions.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (count > 0) setMenuHighlight((i) => (i + 1) % count);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (count > 0) setMenuHighlight((i) => (i - 1 + count) % count);
        return;
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && count > 0) {
        e.preventDefault();
        const idx = Math.min(menuHighlight, count - 1);
        if (activeMenu === '@') {
          handleSelectQuickCommand(filteredCommands[idx]);
        } else {
          handleSelectWorkspace(workspaceMenuOptions[idx].id);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveMenu(null);
        return;
      }
    }

    if (e.key === 'Enter') {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart ?? inputText.length;
        const end = el.selectionEnd ?? inputText.length;
        const nextVal = `${inputText.slice(0, start)}\n${inputText.slice(end)}`;
        setInputText(nextVal);
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(start + 1, start + 1);
        });
        return;
      }
      if (!e.shiftKey) {
        e.preventDefault();
        submitCurrent();
      }
    }
  };

  return (
    <div ref={composerBoxRef} className="relative">
      <div className="relative">
        {activeMenu === '/' && (
          <div className="prism-select-menu animate-in absolute left-0 top-full z-50 mt-2 max-h-72 w-full space-y-1 overflow-y-auto rounded-2xl p-2 text-left sm:w-80">
            <div className="px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wider text-mut">
              Attach Workspace (/)
            </div>
            {workspaceMenuOptions.map((item, idx) => {
              const isSel = item.id === selectedWorkspaceId;
              const isActiveRow = idx === menuHighlight;
              return (
                <button
                  key={item.id ?? '__none__'}
                  type="button"
                  onMouseEnter={() => setMenuHighlight(idx)}
                  onClick={() => handleSelectWorkspace(item.id)}
                  className={`prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs ${
                    isSel ? 'is-selected' : ''
                  } ${isActiveRow ? 'is-active' : ''}`}
                >
                  <span className="truncate font-semibold">
                    {item.id ? `/ ${item.label}` : item.label}
                  </span>
                  <span className="tabular-nums text-[12px] text-mut">
                    {item.meta}
                  </span>
                </button>
              );
            })}
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  onRequestAuth?.('Sign in to attach an existing workspace to your chat.');
                }}
                className="prism-select-option mt-1 flex w-full items-center gap-2 rounded-xl border-t border-def px-2.5 py-2 text-xs font-semibold"
                style={{ color: 'var(--brand-soft-fg)' }}
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Sign in to attach your workspaces</span>
              </button>
            )}
          </div>
        )}

        {activeMenu === '@' && (
          <div className="prism-select-menu animate-in absolute left-0 top-full z-50 mt-2 max-h-72 w-full space-y-0.5 overflow-y-auto rounded-2xl p-2 text-left sm:w-96">
            <div className="px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wider text-mut">
              Quick Commands (@)
            </div>
            {filteredCommands.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-mut">
                No matching commands
              </div>
            ) : (
              filteredCommands.map((cmd, idx) => {
                const isActiveRow = idx === menuHighlight;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onMouseEnter={() => setMenuHighlight(idx)}
                    onClick={() => handleSelectQuickCommand(cmd)}
                    className={`prism-select-option flex w-full flex-col items-start gap-0.5 rounded-xl px-2.5 py-1.5 text-left text-xs ${
                      isActiveRow ? 'is-active' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-semibold text-pri">
                        @{cmd.command} · {cmd.label}
                      </span>
                      <span className="pill-neutral shrink-0 rounded px-1.5 py-0.5 text-[10.5px]">
                        {cmd.mode}
                      </span>
                    </div>
                    <span className="text-[11.5px] text-mut">
                      {cmd.description}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCurrent();
          }}
          noValidate
          className="chat-composer-glass rounded-3xl p-3 sm:p-3.5"
        >
          <textarea
            id="idea-prompt"
            ref={textareaRef}
            rows={1}
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            placeholder={
              selectedShortName
                ? `Ask about ${selectedShortName}...`
                : 'Describe your business idea...'
            }
            className="min-h-[64px] max-h-[220px] w-full resize-none bg-transparent px-2.5 pt-1.5 pb-1 text-[16px] leading-snug text-pri placeholder:text-mut focus:outline-none md:text-[15.5px]"
          />

          {/* Live / Submit Validation Error */}
          {(validationError ||
            (inputText.trim().length >= 3 &&
              !/^[@/]/.test(inputText.trim()) &&
              getChatValidationError(inputText))) && (
            <p
              role="alert"
              className="px-2.5 pb-1 text-xs font-medium"
              style={{ color: 'var(--risk-fg)' }}
            >
              {validationError || getChatValidationError(inputText)}
            </p>
          )}

          {/* Bottom Control Row */}
          <div className="mt-2 flex items-center justify-between gap-2 px-1 pt-1">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setModeMenuOpen(false);
                  setActiveMenu(null);
                  setToolsMenuOpen((prev) => !prev);
                }}
                title="Workspaces, prompts & tools"
                aria-label="Open coach tools"
                aria-expanded={toolsMenuOpen}
                className={`btn-ghost flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${
                  toolsMenuOpen ? 'ring-1 ring-[var(--brand-solid)]' : ''
                }`}
              >
                <Plus className="h-4 w-4" />
              </button>

              <CoachModeDropdown
                value={mode}
                onChange={(val) => setMode(val)}
                open={modeMenuOpen}
                onToggle={() => {
                  setToolsMenuOpen(false);
                  setActiveMenu(null);
                  setModeMenuOpen((prev) => !prev);
                }}
                onClose={() => setModeMenuOpen(false)}
                direction="down"
              />

              {selectedWorkspaceId && (
                <div className="pill-brand inline-flex h-9 max-w-[140px] items-center gap-1 rounded-full pl-3 pr-1.5 text-xs font-semibold sm:max-w-[190px]">
                  <button
                    type="button"
                    onClick={() => {
                      setModeMenuOpen(false);
                      setActiveMenu(null);
                      setToolsMenuOpen(true);
                    }}
                    className="truncate hover:underline"
                    title="Switch workspace"
                  >
                    {selectedShortName}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectWorkspace(null)}
                    aria-label="Detach workspace"
                    title="Detach workspace"
                    className="rounded-full p-0.5 opacity-75 transition hover:bg-black/10 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={starting || !isSendableMessage(inputText)}
              aria-label={isAuthenticated ? 'Start coach chat' : 'Score my idea'}
              title={isAuthenticated ? 'Start coach chat' : 'Score my idea'}
              className="btn-brand ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              {starting ? (
                <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-current" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>

        <ComposerFeaturesMenu
          open={toolsMenuOpen}
          onClose={() => setToolsMenuOpen(false)}
          direction="down"
          workspaces={allWorkspaceOptions}
          selectedWorkspaceId={selectedWorkspaceId}
          onSelectWorkspace={handleSelectWorkspace}
          commands={CHAT_QUICK_COMMANDS}
          onSelectCommand={handleSelectQuickCommand}
          isAuthenticated={isAuthenticated}
          onRequestAuth={onRequestAuth}
        />
      </div>

      {/* Gemini-Style Horizontal Quick-Action & Starter Chips */}
      <div className="scroll-none mt-3 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        {isAuthenticated ? (
          <>
            {SIGNED_IN_QUICK_CHIPS.map((chip) => {
              const Icon = chip.icon;
              const cmd = CHAT_QUICK_COMMANDS.find((c) => c.id === chip.commandId);
              if (!cmd) return null;
              return (
                <button
                  key={chip.commandId}
                  type="button"
                  onClick={() =>
                    handleChipFill(cmd.buildPrompt(selectedShortName), cmd.mode)
                  }
                  className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-sec hover:text-pri"
                >
                  <Icon className="h-3.5 w-3.5 text-mut" />
                  <span>{chip.label}</span>
                </button>
              );
            })}
            {activeProjects.length === 0 &&
              STARTER_IDEA_EXAMPLES.slice(0, 2).map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleChipFill(chip.seed, 'Challenge')}
                  className="btn-ghost shrink-0 rounded-full px-3.5 py-1.5 text-[13px] text-sec hover:text-pri"
                >
                  {chip.label}
                </button>
              ))}
          </>
        ) : (
          <>
            {STARTER_IDEA_EXAMPLES.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleChipFill(chip.seed, 'Challenge')}
                className="btn-ghost shrink-0 rounded-full px-3.5 py-1.5 text-[13px] text-sec hover:text-pri"
              >
                {chip.label}
              </button>
            ))}
            {CHAT_QUICK_COMMANDS.slice(1, 4).map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => handleChipFill(cmd.buildPrompt(null), cmd.mode)}
                className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] text-sec hover:text-pri"
              >
                <span>{cmd.label}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
