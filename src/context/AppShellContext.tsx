'use client';

import { usePathname, useRouter } from 'next/navigation';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

interface AppShellContextValue {
  projects: any[];
  activeProjects: any[];
  archivedProjects: any[];
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  projectsLoaded: boolean;
  shellHydrated: boolean;
  refreshProjects: () => Promise<void>;

  surveyState: any | null;
  setSurveyState: React.Dispatch<React.SetStateAction<any | null>>;
  refreshSurvey: () => Promise<void>;

  chatThreads: any[];
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  refreshThreads: () => Promise<any[]>;

  coachDrawerOpen: boolean;
  openCoachDrawer: (threadId?: string) => void;
  closeCoachDrawer: () => void;

  quickLogOpen: boolean;
  quickLogPreselectHypId: string | null;
  openQuickLog: (preselectHypId?: string) => void;
  closeQuickLog: () => void;

  workspaceRefreshNonce: number;
  notifyWorkspaceChanged: () => void;

  cmdKOpen: boolean;
  openCmdK: () => void;
  closeCmdK: () => void;

  profileCompletionOpen: boolean;
  openProfileCompletion: () => void;
  closeProfileCompletion: () => void;

  authModalMode: 'login' | 'signup' | null;
  authModalReason: string;
  openAuthModal: (mode?: 'login' | 'signup', reason?: string) => void;
  closeAuthModal: () => void;
}

const AppShellContext = createContext<AppShellContextValue | undefined>(
  undefined,
);

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [projects, setProjects] = useState<any[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [surveyState, setSurveyState] = useState<any | null>(null);
  const [chatThreads, setChatThreads] = useState<any[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [coachDrawerOpen, setCoachDrawerOpen] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickLogPreselectHypId, setQuickLogPreselectHypId] = useState<
    string | null
  >(null);
  const [workspaceRefreshNonce, setWorkspaceRefreshNonce] = useState(0);
  const [cmdKOpen, setCmdKOpen] = useState(false);
  const [profileCompletionOpen, setProfileCompletionOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(
    null,
  );
  const [authModalReason, setAuthModalReason] = useState('');
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [shellHydrated, setShellHydrated] = useState(false);

  const projectsPromiseRef = useRef<Promise<void> | null>(null);
  const threadsPromiseRef = useRef<Promise<any[]> | null>(null);
  const threadsLoadedRef = useRef(false);

  const refreshProjects = useCallback(async () => {
    if (!user) return;
    if (projectsPromiseRef.current) return projectsPromiseRef.current;
    const req = (async () => {
      try {
        const list = await api.projects.list(true);
        const safeList = list || [];
        setProjects(safeList);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(
              'idea_evidence_projects_cache',
              JSON.stringify({ userId: user.id, projects: safeList }),
            );
          } catch {
            // ignore storage errors
          }
        }
        const actives = safeList.filter((p: any) => p.status !== 'archived');
        setActiveProjectId((prev) => {
          if (prev && actives.some((a: any) => a._id === prev)) return prev;
          return actives[0]?._id || null;
        });
      } catch {
        // ignore if unauthenticated
      } finally {
        setProjectsLoaded(true);
        projectsPromiseRef.current = null;
      }
    })();
    projectsPromiseRef.current = req;
    return req;
  }, [user]);

  const refreshSurvey = useCallback(async () => {
    if (!user) return;
    try {
      const state = await api.onboarding.getState();
      setSurveyState(state);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshThreads = useCallback(async (): Promise<any[]> => {
    if (!user) return [];
    if (threadsPromiseRef.current) return threadsPromiseRef.current;
    const req = (async () => {
      try {
        const list = await api.chat.listThreads();
        const safeThreads = list || [];
        setChatThreads(safeThreads);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(
              'idea_evidence_threads_cache',
              JSON.stringify({ userId: user.id, threads: safeThreads }),
            );
          } catch {
            // ignore storage errors
          }
        }
        setActiveThreadId((prev) => {
          if (prev && safeThreads.some((t: any) => t._id === prev)) return prev;
          return safeThreads[0]?._id || null;
        });
        return safeThreads;
      } catch {
        return [];
      } finally {
        threadsLoadedRef.current = true;
        threadsPromiseRef.current = null;
      }
    })();
    threadsPromiseRef.current = req;
    return req;
  }, [user]);

  useEffect(() => {
    let active = true;
    let deferredTimer: number | null = null;

    if (user) {
      setAuthModalMode(null);
      setAuthModalReason('');
      setShellHydrated(false);

      let hadCachedProjects = false;
      if (typeof window !== 'undefined') {
        try {
          const rawProj =
            localStorage.getItem('idea_evidence_projects_cache') ||
            sessionStorage.getItem('idea_evidence_projects_cache');
          if (rawProj) {
            const parsed = JSON.parse(rawProj);
            if (parsed?.userId === user.id && Array.isArray(parsed.projects)) {
              const cachedList = parsed.projects;
              const actives = cachedList.filter((p: any) => p.status !== 'archived');
              setProjects(cachedList);
              setActiveProjectId((prev) => {
                if (prev && actives.some((a: any) => a._id === prev)) return prev;
                return actives[0]?._id || null;
              });
              setProjectsLoaded(true);
              hadCachedProjects = true;
            }
          }
          const rawThreads = localStorage.getItem('idea_evidence_threads_cache');
          if (rawThreads) {
            const parsedThreads = JSON.parse(rawThreads);
            if (
              parsedThreads?.userId === user.id &&
              Array.isArray(parsedThreads.threads)
            ) {
              setChatThreads(parsedThreads.threads);
              setActiveThreadId((prev) => {
                if (
                  prev &&
                  parsedThreads.threads.some((t: any) => t._id === prev)
                ) {
                  return prev;
                }
                return parsedThreads.threads[0]?._id || null;
              });
            }
          }
        } catch {
          // ignore corrupted cache
        }
      }
      if (!hadCachedProjects) {
        setProjectsLoaded(false);
      }

      const onChatRoute =
        typeof window !== 'undefined' &&
        window.location.pathname.startsWith('/chat');
      const onAssessmentRoute =
        typeof window !== 'undefined' &&
        window.location.pathname === '/assessment';

      const projPromise = refreshProjects();
      const immediateJobs: Promise<any>[] = [projPromise];
      if (onAssessmentRoute) immediateJobs.push(refreshSurvey());
      if (onChatRoute) immediateJobs.push(refreshThreads());

      Promise.all(immediateJobs).finally(() => {
        if (active) setShellHydrated(true);
      });

      if (!onAssessmentRoute) {
        deferredTimer = window.setTimeout(() => {
          if (!active) return;
          void refreshSurvey();
          router.prefetch('/dashboard');
          router.prefetch('/chat');
        }, 2000);
      }
    } else {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('idea_evidence_projects_cache');
          localStorage.removeItem('idea_evidence_threads_cache');
          sessionStorage.removeItem('idea_evidence_projects_cache');
        } catch {
          // ignore
        }
      }
      threadsLoadedRef.current = false;
      setProjects([]);
      setActiveProjectId(null);
      setSurveyState(null);
      setChatThreads([]);
      setActiveThreadId(null);
      setCoachDrawerOpen(false);
      setProjectsLoaded(false);
      setShellHydrated(false);
    }
    return () => {
      active = false;
      if (deferredTimer !== null) {
        window.clearTimeout(deferredTimer);
      }
    };
  }, [user, refreshProjects, refreshSurvey, refreshThreads]);

  // Keep activeProjectId synced when visiting /projects/[id] and load threads on demand when opening /chat
  useEffect(() => {
    if (pathname?.startsWith('/projects/')) {
      const id = pathname.split('/')[2];
      if (id) setActiveProjectId(id);
    }
    if (user && pathname?.startsWith('/chat') && !threadsLoadedRef.current) {
      void refreshThreads();
    }
  }, [pathname, user, refreshThreads]);

  const openCoachDrawer = useCallback(
    async (threadId?: string) => {
      const targetThreadId = threadId || activeThreadId || chatThreads[0]?._id;
      if (threadId) {
        setActiveThreadId(threadId);
      }

      // On mobile/tablet (< lg), navigate immediately so taps feel instant; /chat creates a thread if needed.
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        router.push(targetThreadId ? `/chat/${targetThreadId}` : '/chat');
        return;
      }

      setCoachDrawerOpen(true);

      let threadsList = chatThreads;
      if (!threadsLoadedRef.current && user) {
        threadsList = await refreshThreads();
      }

      if (!targetThreadId && threadsList.length === 0 && user) {
        try {
          const created = await api.chat.createThread({
            mentionProjectId: activeProjectId || undefined,
          });
          setChatThreads([created]);
          setActiveThreadId(created._id);
        } catch {
          // ignore
        }
      }
    },
    [activeThreadId, chatThreads, user, activeProjectId, router, refreshThreads],
  );

  const closeCoachDrawer = useCallback(() => setCoachDrawerOpen(false), []);

  const openQuickLog = useCallback((preselectHypId?: string) => {
    setQuickLogPreselectHypId(preselectHypId || null);
    setQuickLogOpen(true);
  }, []);

  const closeQuickLog = useCallback(() => {
    setQuickLogOpen(false);
    setQuickLogPreselectHypId(null);
  }, []);

  const notifyWorkspaceChanged = useCallback(() => {
    setWorkspaceRefreshNonce((n) => n + 1);
  }, []);

  const openCmdK = useCallback(() => setCmdKOpen(true), []);
  const closeCmdK = useCallback(() => setCmdKOpen(false), []);

  const openProfileCompletion = useCallback(
    () => setProfileCompletionOpen(true),
    [],
  );
  const closeProfileCompletion = useCallback(
    () => setProfileCompletionOpen(false),
    [],
  );

  const openAuthModal = useCallback(
    (mode: 'login' | 'signup' = 'login', reason = '') => {
      setAuthModalMode(mode);
      setAuthModalReason(reason);
    },
    [],
  );
  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null);
    setAuthModalReason('');
  }, []);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdKOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  const activeProjects = projects.filter((p) => p.status !== 'archived');
  const archivedProjects = projects.filter((p) => p.status === 'archived');

  return (
    <AppShellContext.Provider
      value={{
        projects,
        activeProjects,
        archivedProjects,
        activeProjectId,
        setActiveProjectId,
        projectsLoaded,
        shellHydrated,
        refreshProjects,
        surveyState,
        setSurveyState,
        refreshSurvey,
        chatThreads,
        activeThreadId,
        setActiveThreadId,
        refreshThreads,
        coachDrawerOpen,
        openCoachDrawer,
        closeCoachDrawer,
        quickLogOpen,
        quickLogPreselectHypId,
        openQuickLog,
        closeQuickLog,
        workspaceRefreshNonce,
        notifyWorkspaceChanged,
        cmdKOpen,
        openCmdK,
        closeCmdK,
        profileCompletionOpen,
        openProfileCompletion,
        closeProfileCompletion,
        authModalMode,
        authModalReason,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell() {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error('useAppShell must be used inside AppShellProvider');
  }
  return ctx;
}
