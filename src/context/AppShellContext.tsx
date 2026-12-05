'use client';

import { usePathname, useRouter } from 'next/navigation';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

  const refreshProjects = useCallback(async () => {
    if (!user) return;
    try {
      const list = await api.projects.list(true);
      setProjects(list || []);
      const actives = (list || []).filter((p: any) => p.status !== 'archived');
      setActiveProjectId((prev) => {
        if (prev && actives.some((a: any) => a._id === prev)) return prev;
        return actives[0]?._id || null;
      });
    } catch {
      // ignore if unauthenticated
    }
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
    try {
      const list = await api.chat.listThreads();
      setChatThreads(list || []);
      setActiveThreadId((prev) => {
        if (prev && (list || []).some((t: any) => t._id === prev)) return prev;
        return list?.[0]?._id || null;
      });
      return list || [];
    } catch {
      return [];
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setAuthModalMode(null);
      setAuthModalReason('');
      refreshProjects();
      refreshSurvey();
      refreshThreads();
    } else {
      setProjects([]);
      setActiveProjectId(null);
      setSurveyState(null);
      setChatThreads([]);
      setActiveThreadId(null);
      setCoachDrawerOpen(false);
    }
  }, [user, refreshProjects, refreshSurvey, refreshThreads]);

  // Keep activeProjectId synced when visiting /projects/[id]
  useEffect(() => {
    if (pathname?.startsWith('/projects/')) {
      const id = pathname.split('/')[2];
      if (id) setActiveProjectId(id);
    }
  }, [pathname]);

  const openCoachDrawer = useCallback(
    async (threadId?: string) => {
      let targetThreadId = threadId || activeThreadId || chatThreads[0]?._id;
      if (threadId) {
        setActiveThreadId(threadId);
      } else if (chatThreads.length === 0 && user) {
        try {
          const created = await api.chat.createThread({
            mentionProjectId: activeProjectId || undefined,
          });
          setChatThreads([created]);
          setActiveThreadId(created._id);
          targetThreadId = created._id;
        } catch {
          // ignore
        }
      }

      // On mobile/tablet (< lg), always use the single unified chat view instead of a mini drawer.
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        router.push(targetThreadId ? `/chat/${targetThreadId}` : '/chat');
        return;
      }

      setCoachDrawerOpen(true);
    },
    [activeThreadId, chatThreads, user, activeProjectId, router],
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
