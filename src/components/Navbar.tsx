'use client';

import {
  Archive,
  ChevronDown,
  Home,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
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
import { BrandLogo } from './BrandLogo';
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
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const workspaceMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen && !workspaceMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
      if (
        workspaceMenuOpen &&
        workspaceMenuRef.current &&
        !workspaceMenuRef.current.contains(e.target as Node)
      ) {
        setWorkspaceMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [profileMenuOpen, workspaceMenuOpen]);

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

  const selectedWorkspace =
    activeProjects.find((p) => p._id === activeProjectId) ||
    activeProjects[0] ||
    null;

  const selectedWorkspaceVerdict = selectedWorkspace
    ? getVerdict(selectedWorkspace.metrics?.scorePercent ?? 45)
    : null;

  const handleWorkspaceSwitch = (val: string) => {
    setWorkspaceMenuOpen(false);
    if (val === '__new__') {
      router.push('/assessment?new=1');
      return;
    }
    setActiveProjectId(val);
    const chosen = activeProjects.find((p) => p._id === val);
    router.push(`/projects/${val}`);
    if (chosen && val !== activeProjectId) {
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
      <header
        className="prism-glass sticky top-0 z-30 flex h-16 items-center border-b border-def px-3 sm:px-6"
      >
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {user && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-lg md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}

            <Link
              href={user ? '/dashboard' : '/'}
              className="flex h-9 shrink-0 items-center"
              aria-label="IdeaEvidence Home"
            >
              <BrandLogo size="md" />
            </Link>

            {user ? (
              <nav className="ml-2 hidden min-w-0 items-center gap-1.5 md:flex">
                <Link
                  href="/dashboard"
                  className={`inline-flex h-9 items-center rounded-lg px-3 text-[13.5px] font-medium whitespace-nowrap transition ${
                    pathname === '/dashboard' || pathname === '/'
                      ? 'nav-active-pill'
                      : 'text-sec hover:bg-[var(--bg-subtle)] hover:text-pri'
                  }`}
                >
                  Home
                </Link>

                {/* Split Workspaces Button: always labels "Workspaces", opens active workspace directly, or opens selector */}
                <div className="relative inline-flex h-9 items-center" ref={workspaceMenuRef}>
                  <div
                    className={`inline-flex h-9 items-center overflow-hidden rounded-lg border transition ${
                      pathname?.startsWith('/projects/')
                        ? 'nav-active-pill'
                        : 'btn-ghost'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedWorkspace) {
                          setWorkspaceMenuOpen(false);
                          setActiveProjectId(selectedWorkspace._id);
                          router.push(`/projects/${selectedWorkspace._id}`);
                        } else {
                          setWorkspaceMenuOpen((p) => !p);
                        }
                      }}
                      title={
                        selectedWorkspace
                          ? `Open workspace: ${selectedWorkspace.title}`
                          : 'Workspaces'
                      }
                      className="inline-flex h-full items-center gap-2 px-3 text-[13.5px] font-medium text-pri whitespace-nowrap transition hover:bg-white/[0.04]"
                    >
                      {selectedWorkspaceVerdict && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: selectedWorkspaceVerdict.color }}
                        />
                      )}
                      <span className="max-w-[116px] truncate lg:max-w-[132px] xl:max-w-[190px]">
                        {selectedWorkspace
                          ? `Workspaces · ${getProjectShortName(selectedWorkspace.title)}`
                          : 'Workspaces'}
                      </span>
                    </button>
                    <span className="h-4 w-px bg-[var(--border-default)]" />
                    <button
                      type="button"
                      onClick={() => setWorkspaceMenuOpen((p) => !p)}
                      aria-label="Choose workspace"
                      aria-expanded={workspaceMenuOpen}
                      className="inline-flex h-full items-center justify-center px-2 text-mut transition hover:bg-white/[0.06] hover:text-pri"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {workspaceMenuOpen && (
                    <div className="prism-select-menu select-pop absolute left-0 top-full z-50 mt-1.5 w-72 overflow-hidden rounded-2xl p-1.5 shadow-2xl">
                      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-mut">
                        Your Workspaces ({activeProjects.length})
                      </div>
                      <div className="max-h-64 space-y-0.5 overflow-y-auto">
                        {activeProjects.map((p) => {
                          const score = p.metrics?.scorePercent ?? 45;
                          const verdict = getVerdict(score);
                          const isSelected = p._id === selectedWorkspace?._id;
                          return (
                            <button
                              key={p._id}
                              type="button"
                              onClick={() => handleWorkspaceSwitch(p._id)}
                              className={`prism-select-option flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] ${
                                isSelected ? 'is-selected' : ''
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: verdict.color }}
                                />
                                <span className="truncate font-medium text-pri">
                                  {getProjectShortName(p.title)}
                                </span>
                              </span>
                              <span className="tabular-nums shrink-0 text-[12px] text-mut">
                                {score}%
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-1 border-t border-def pt-1">
                        <button
                          type="button"
                          onClick={() => handleWorkspaceSwitch('__new__')}
                          className="prism-select-option flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold"
                          style={{ color: 'var(--brand-soft-fg)' }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Start New Workspace</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  href="/chat"
                  title="Chat"
                  aria-label="Chat"
                  className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-medium whitespace-nowrap transition lg:w-auto lg:px-3 ${
                    pathname?.startsWith('/chat')
                      ? 'nav-active-pill'
                      : 'text-sec hover:bg-[var(--bg-subtle)] hover:text-pri'
                  }`}
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-mut lg:h-3.5 lg:w-3.5" />
                  <span className="hidden lg:inline">Chat</span>
                </Link>

                <Link
                  href="/assessment"
                  title="Idea Assessment"
                  aria-label="Idea Assessment"
                  className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-medium whitespace-nowrap transition lg:w-auto lg:px-2.5 xl:px-3 ${
                    pathname === '/assessment'
                      ? 'nav-active-pill'
                      : 'text-sec hover:bg-[var(--bg-subtle)] hover:text-pri'
                  }`}
                >
                  <ListChecks className="h-4 w-4 shrink-0 text-mut lg:h-3.5 lg:w-3.5" />
                  <span className="hidden xl:inline">Idea Assessment</span>
                  <span className="hidden lg:inline xl:hidden">Assessment</span>
                </Link>
              </nav>
            ) : (
              <nav className="ml-4 hidden items-center gap-1 md:flex">
                {[
                  { href: '/#how-it-works', label: 'How it works' },
                  { href: '/#why-evidence', label: 'Why evidence' },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-sec transition hover:text-pri"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={openCmdK}
                  title="Search ideas, risks, evidence (⌘K)"
                  aria-label="Search ideas, risks, evidence"
                  className="btn-ghost hidden h-9 w-9 items-center justify-center rounded-lg text-mut hover:text-pri md:inline-flex lg:hidden"
                >
                  <Search className="h-4 w-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={openCmdK}
                  className="btn-ghost hidden h-9 w-40 items-center justify-between gap-2 rounded-lg px-3 text-[13px] text-mut lg:inline-flex xl:w-64 2xl:w-72"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Search ideas, risks, evidence...</span>
                  </span>
                  <kbd className="mono shrink-0 rounded border border-def px-1.5 py-0.5 text-[11px]">
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => openQuickLog()}
                  className="btn-brand inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-semibold whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Log Evidence</span>
                </button>

                <div className="relative flex items-center" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((p) => !p)}
                    title="Account, Settings & Sign Out"
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-full pl-1 pr-2 transition hover:border-[var(--brand-solid)]"
                  >
                    <UserAvatar user={user} size="xs" />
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
                            <p className="truncate text-xs font-semibold text-pri">
                              {user.name}
                            </p>
                            <p className="truncate text-[12.5px] text-mut">
                              {user.email}
                            </p>
                            {(profile?.careerRole || profile?.company) && (
                              <p className="mt-0.5 truncate text-[12px] font-medium text-sec">
                                {[profile?.careerRole, profile?.company]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between text-[12px] font-semibold">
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
                                    : 'var(--brand-solid)',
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
                            <span className="pill-brand tabular-nums rounded-full px-1.5 py-0.5 text-[12px] font-semibold">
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

                        {user.role === 'admin' && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              router.push('/admin');
                            }}
                            className="prism-select-option flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                            style={{ color: 'var(--brand-soft-fg)' }}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Admin Portal</span>
                          </button>
                        )}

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
                          <span className="pill-neutral tabular-nums rounded-full px-1.5 py-0.5 text-[12px]">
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
                          <span className="pill-neutral rounded-full px-1.5 py-0.5 text-[12px]">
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
                    handleThemeSelect(theme === 'dark' ? 'light' : 'dark')
                  }
                  aria-label="Toggle theme"
                  className="btn-ghost hidden h-9 w-9 items-center justify-center rounded-lg md:flex"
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
                  className="inline-flex h-9 items-center rounded-lg px-3 text-[13.5px] font-medium text-sec transition hover:bg-[var(--bg-subtle)] hover:text-pri"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="btn-brand inline-flex h-9 items-center rounded-lg px-4 text-[13.5px] font-semibold"
                >
                  Get started
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu (< md) */}
      {mobileMenuOpen && user && (
        <div
          className="fixed inset-0 z-50 bg-black/60 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="prism-card animate-in flex h-full w-72 flex-col justify-between p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-def pb-3">
                <Link
                  href={user ? '/dashboard' : '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center"
                  aria-label="IdeaEvidence Home"
                >
                  <BrandLogo size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-mut hover:text-pri"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 border-b border-def pb-3.5">
                <UserAvatar user={user} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-pri">
                    {user.name}
                  </div>
                  <div className="text-[12px] text-mut">
                    {profile?.careerRole || 'Founder'} · {completionPct}% profile
                  </div>
                </div>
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
                  <Home className="h-4 w-4 text-mut" />
                  <span>Home</span>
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
                  <span>Chat</span>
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

                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      router.push('/admin');
                    }}
                    className="btn-ghost flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                    style={{ color: 'var(--brand-soft-fg)' }}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Admin Portal</span>
                  </button>
                )}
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
