'use client';

import {
  Archive,
  ChevronDown,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../context/AppShellContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getProjectShortName, getVerdict } from '../lib/score-utils';
import { UserAvatar } from './profile/UserAvatar';
import { PrismLogo } from './ui/PrismLogo';
import { PrismSelect } from './ui/PrismSelect';
import { SegmentedControl } from './ui/SegmentedControl';
import { useToast } from './ui/ToastProvider';

export function Navbar() {
  const { user, profile, logout } = useAuth();
  const { theme, setTheme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const {
    activeProjects,
    archivedProjects,
    activeProjectId,
    setActiveProjectId,
    openQuickLog,
    openCmdK,
    openProfileCompletion,
    openAuthModal,
  } = useAppShell();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [profileMenuOpen]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    logout();
    showToast('Signed out', 'brand');
    router.push('/dashboard');
  };

  const handleThemeSelect = (next: 'dark' | 'light') => {
    setTheme(next);
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'brand');
  };

  const completionPct = profile?.profileCompletionPercent ?? 0;

  const workspaceOptions = [
    ...activeProjects.map((p) => {
      const score = p.metrics?.scorePercent ?? 45;
      const verdict = getVerdict(score);
      return {
        value: p._id,
        label: getProjectShortName(p.title),
        meta: `${score}%`,
        dot: verdict.color,
      };
    }),
    { value: '__new__', label: '+ Start New Workspace', meta: 'New' },
  ];

  const handleWorkspaceSwitch = (val: string) => {
    if (val === '__new__') {
      router.push('/assessment?new=1');
      return;
    }
    setActiveProjectId(val);
    const chosen = activeProjects.find((p) => p._id === val);
    router.push(`/projects/${val}`);
    if (chosen) {
      showToast(`Switched to ${getProjectShortName(chosen.title)}`, 'brand');
    }
  };

  const navigateSettings = (
    section: 'profile' | 'archived' | 'appearance' = 'profile',
  ) => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    const targetId = activeProjectId || activeProjects[0]?._id;
    if (pathname?.startsWith('/projects/') && targetId) {
      router.push(`/projects/${targetId}?tab=settings&section=${section}`);
    } else {
      router.push(`/settings?section=${section}`);
    }
  };

  return (
    <>
      <header className="prism-glass sticky top-0 z-30 border-b px-3 py-2.5 sm:px-5 sm:py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {user && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-xl md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}

            <Link
              href={user ? '/dashboard' : '/'}
              className="flex shrink-0 items-center gap-2"
            >
              <span className="btn-brand flex h-8 w-8 items-center justify-center rounded-xl sm:h-9 sm:w-9">
                <PrismLogo size={17} />
              </span>
              <span className="text-sm font-bold tracking-tight text-pri">
                IdeaEvidence
              </span>
            </Link>

            {user ? (
              <nav className="ml-2 hidden items-center gap-1.5 md:flex">
                <Link
                  href="/dashboard"
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    pathname === '/dashboard' || pathname === '/'
                      ? 'nav-active-pill'
                      : 'text-sec hover:text-pri'
                  }`}
                >
                  Dashboard
                </Link>

                <div className="min-w-[152px]">
                  <PrismSelect
                    value={activeProjectId || ''}
                    onChange={handleWorkspaceSwitch}
                    placeholder="Workspaces"
                    options={workspaceOptions}
                    triggerClassName={
                      pathname?.startsWith('/projects/')
                        ? 'nav-active-pill py-1.5'
                        : 'btn-ghost py-1.5'
                    }
                    ariaLabel="Switch active workspace"
                  />
                </div>

                <Link
                  href="/chat"
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    pathname?.startsWith('/chat')
                      ? 'nav-active-pill'
                      : 'text-sec hover:text-pri'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 text-mut" />
                  <span>Chat</span>
                </Link>

                <Link
                  href="/assessment"
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    pathname === '/assessment'
                      ? 'nav-active-pill'
                      : 'text-sec hover:text-pri'
                  }`}
                >
                  <ListChecks className="h-3.5 w-3.5 text-mut" />
                  <span>Idea Assessment</span>
                </Link>
              </nav>
            ) : (
              <nav className="ml-2 hidden items-center gap-1.5 md:flex">
                <Link
                  href="/dashboard"
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    pathname === '/dashboard' || pathname === '/'
                      ? 'nav-active-pill'
                      : 'text-sec hover:text-pri'
                  }`}
                >
                  Dashboard
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'login',
                      'Sign in to chat with the AI Discovery Coach.',
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-sec transition hover:text-pri"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-mut" />
                  <span>Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'signup',
                      'Sign up or sign in to run the Idea Assessment.',
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-sec transition hover:text-pri"
                >
                  <ListChecks className="h-3.5 w-3.5 text-mut" />
                  <span>Idea Assessment</span>
                </button>
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={openCmdK}
                  className="btn-ghost hidden items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-mut lg:inline-flex"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Jump...</span>
                  <kbd className="mono rounded border border-def px-1 py-0.5 text-[10px]">
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    showToast(
                      `Switched to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
                      'brand',
                    );
                  }}
                  aria-label="Toggle theme"
                  className="btn-ghost flex h-9 w-9 items-center justify-center rounded-xl md:hidden"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-sec" />
                  ) : (
                    <Moon className="h-4 w-4 text-sec" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openQuickLog()}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Log Evidence</span>
                </button>

                <div className="relative" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((p) => !p)}
                    title="Account, Settings & Sign Out"
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    className="btn-ghost flex items-center gap-1.5 rounded-full p-0.5 pr-2 transition hover:border-[var(--brand-solid)]"
                  >
                    <UserAvatar user={user} size="sm" />
                    <ChevronDown className="hidden h-3.5 w-3.5 text-mut sm:block" />
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      className="prism-select-menu animate-in absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl p-2 shadow-2xl"
                    >
                      {/* Profile Summary Header */}
                      <div className="border-b border-def px-2.5 pb-3 pt-2">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar user={user} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-pri">
                              {user.name}
                            </p>
                            <p className="truncate text-[11px] text-mut">
                              {user.email}
                            </p>
                            {(profile?.careerRole || profile?.company) && (
                              <p className="mt-0.5 truncate text-[10px] font-medium text-sec">
                                {[profile?.careerRole, profile?.company]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold">
                            <span className="text-mut">
                              Profile Completion
                            </span>
                            <span className="tabular-nums text-pri">
                              {completionPct}%
                            </span>
                          </div>
                          <div className="subtle-bg h-1.5 w-full overflow-hidden rounded-full">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${completionPct}%`,
                                background:
                                  completionPct >= 80
                                    ? 'var(--verified-solid)'
                                    : 'linear-gradient(90deg, var(--brand-start), var(--brand-end))',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Quick Navigation Actions */}
                      <div className="space-y-0.5 py-1.5">
                        {completionPct < 100 && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              openProfileCompletion();
                            }}
                            className="prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                            style={{ color: 'var(--brand-soft-fg)' }}
                          >
                            <span className="flex items-center gap-2.5">
                              <UserIcon className="h-3.5 w-3.5" />
                              <span>Complete Founder Profile</span>
                            </span>
                            <span className="pill-brand tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                              {completionPct}%
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => navigateSettings('profile')}
                          className="prism-select-option flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs"
                        >
                          <UserIcon className="h-3.5 w-3.5 text-mut" />
                          <span>Profile &amp; Background</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => navigateSettings('appearance')}
                          className="prism-select-option flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs"
                        >
                          <Settings className="h-3.5 w-3.5 text-mut" />
                          <span>Settings &amp; Appearance</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => navigateSettings('archived')}
                          className="prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs"
                        >
                          <span className="flex items-center gap-2.5">
                            <Archive className="h-3.5 w-3.5 text-mut" />
                            <span>Archived Workspaces</span>
                          </span>
                          <span className="pill-neutral tabular-nums rounded-full px-1.5 py-0.5 text-[10px]">
                            {archivedProjects.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            const next = theme === 'dark' ? 'light' : 'dark';
                            handleThemeSelect(next);
                          }}
                          className="prism-select-option flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs"
                        >
                          <span className="flex items-center gap-2.5">
                            {theme === 'dark' ? (
                              <Sun className="h-3.5 w-3.5 text-mut" />
                            ) : (
                              <Moon className="h-3.5 w-3.5 text-mut" />
                            )}
                            <span>
                              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                            </span>
                          </span>
                          <span className="pill-neutral rounded-full px-1.5 py-0.5 text-[10px]">
                            {theme === 'dark' ? 'Dark' : 'Light'}
                          </span>
                        </button>
                      </div>

                      {/* Quick Logout */}
                      <div className="border-t border-def pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition hover:bg-rose-500/10"
                          style={{ color: 'var(--risk-fg)' }}
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'login',
                      'Sign in to jump across workspaces and evidence.',
                    )
                  }
                  className="btn-ghost hidden items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-mut lg:inline-flex"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Jump...</span>
                  <kbd className="mono rounded border border-def px-1 py-0.5 text-[10px]">
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'login',
                      'Sign in to log real-world customer evidence.',
                    )
                  }
                  className="btn-ghost hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold sm:inline-flex"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log Evidence</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleThemeSelect(theme === 'dark' ? 'light' : 'dark')
                  }
                  aria-label="Toggle theme"
                  className="btn-ghost flex h-8 w-8 items-center justify-center rounded-xl"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-sec" />
                  ) : (
                    <Moon className="h-4 w-4 text-sec" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-sec transition hover:text-pri"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="btn-brand rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu (< md) */}
      {mobileMenuOpen && user && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="prism-card animate-in flex h-full w-72 flex-col justify-between p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-def pb-3.5">
                <div className="flex items-center gap-2.5">
                  <UserAvatar user={user} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-pri">
                      {user.name}
                    </div>
                    <div className="text-[10px] text-mut">
                      {profile?.careerRole || 'Founder'} · {completionPct}% profile
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-mut hover:text-pri"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push('/dashboard');
                  }}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <LayoutDashboard className="h-4 w-4 text-mut" />
                  <span>Dashboard</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    const targetId = activeProjectId || activeProjects[0]?._id;
                    router.push(
                      targetId ? `/projects/${targetId}` : '/dashboard',
                    );
                  }}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <Layers className="h-4 w-4 text-mut" />
                  <span>Active Workspace</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push('/chat');
                  }}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <MessageSquare className="h-4 w-4 text-mut" />
                  <span>Full-Screen Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push('/assessment');
                  }}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <ListChecks className="h-4 w-4 text-mut" />
                  <span>Idea Assessment</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateSettings('profile')}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <Settings className="h-4 w-4 text-mut" />
                  <span>Profile &amp; Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateSettings('archived')}
                  className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                >
                  <Archive className="h-4 w-4 text-mut" />
                  <span>Archived Workspaces</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-def pt-3">
              <SegmentedControl
                value={theme}
                onChange={handleThemeSelect}
                className="grid w-full grid-cols-2"
                options={[
                  {
                    value: 'dark',
                    label: 'Dark',
                    icon: <Moon className="h-3.5 w-3.5" />,
                  },
                  {
                    value: 'light',
                    label: 'Light',
                    icon: <Sun className="h-3.5 w-3.5" />,
                  },
                ]}
              />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-sec transition hover:text-pri"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
