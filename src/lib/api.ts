const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type ExperienceMode = 'beginner' | 'advanced';
export type BusinessCategory =
  | 'software'
  | 'physical_product'
  | 'service'
  | 'marketplace'
  | 'retail'
  | 'other';
export type DevelopmentStage =
  | 'idea'
  | 'problem_discovery'
  | 'solution_validation'
  | 'mvp_testing'
  | 'early_traction';
export type HypothesisDimension = 'desirability' | 'feasibility' | 'viability';
export type RiskLevel = 'low' | 'medium' | 'high';
export type HypothesisStatus =
  | 'untested'
  | 'testing'
  | 'supported'
  | 'contradicted'
  | 'inconclusive';
export type ExperimentStatus = 'draft' | 'ready' | 'in_progress' | 'completed';
export type EvidenceOriginType =
  | 'participant_observation'
  | 'quantitative_measurement'
  | 'external_research'
  | 'founder_prediction'
  | 'ai_statement';
export type DecisionOutcome = 'proceed' | 'pivot' | 'test_further' | 'stop';

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('idea_evidence_token');
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.message) {
        errMsg = Array.isArray(errBody.message)
          ? errBody.message.join(', ')
          : errBody.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }

  return res.json();
}

export const api = {
  auth: {
    /** Only a Google-signed ID token (GIS `credential`) is accepted by the server. */
    googleLogin: (data: { idToken: string }) =>
      apiRequest('/auth/google', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    register: (data: {
      email: string;
      name: string;
      password: string;
      experienceMode?: ExperienceMode;
      founderGoals?: string[];
      industryBackground?: string;
    }) =>
      apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    login: (data: { email: string; password: string }) =>
      apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    me: () => apiRequest('/auth/me'),
    updateProfile: (data: {
      name?: string;
      avatarUrl?: string;
      experienceMode?: ExperienceMode;
      founderGoals?: string[];
      industryBackground?: string;
      careerRole?: string;
      company?: string;
      phoneNumber?: string;
      address?: string;
      domain?: string;
      educationBackground?: string;
      pastProjects?: string;
      yearsExperience?: string;
      linkedinOrWebsite?: string;
      profileCompleted?: boolean;
      profilePromptDismissed?: boolean;
      currentProcessStage?: string;
    }) =>
      apiRequest('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },
  onboarding: {
    getState: () => apiRequest('/onboarding/state'),
    startFromChat: (prompt: string) =>
      apiRequest('/onboarding/start-from-chat', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      }),
    submitAnswer: (data: {
      questionId: string;
      selectedOptionId?: string;
      customAnswerText?: string;
    }) =>
      apiRequest('/onboarding/answer', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    stepBack: () =>
      apiRequest('/onboarding/back', {
        method: 'POST',
      }),
    toggleMinimize: (minimized: boolean) =>
      apiRequest('/onboarding/minimize', {
        method: 'PATCH',
        body: JSON.stringify({ minimized }),
      }),
    importQuestions: (nodes: any[]) =>
      apiRequest('/onboarding/import-questions', {
        method: 'POST',
        body: JSON.stringify({ nodes }),
      }),
    getQuestionTree: () => apiRequest('/onboarding/question-tree'),
    exportQuestionTree: () => apiRequest('/onboarding/question-tree/export'),
    importQuestionTree: (payload: {
      nodes: any[];
      mode?: 'merge' | 'replace';
      entryNodeId?: string;
      summary?: string;
    }) =>
      apiRequest('/onboarding/question-tree/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    listQuestionTreeVersions: () =>
      apiRequest('/onboarding/question-tree/versions'),
    getQuestionTreeVersion: (versionNumber: number) =>
      apiRequest(`/onboarding/question-tree/versions/${versionNumber}`),
    restoreQuestionTreeVersion: (versionNumber: number) =>
      apiRequest(`/onboarding/question-tree/versions/${versionNumber}/restore`, {
        method: 'POST',
      }),
    updateQuestionNode: (nodeId: string, patch: any) =>
      apiRequest(`/onboarding/question-tree/${encodeURIComponent(nodeId)}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      }),
    resetQuestionNode: (nodeId: string) =>
      apiRequest(
        `/onboarding/question-tree/${encodeURIComponent(nodeId)}/reset`,
        { method: 'POST' },
      ),
    reset: (initialPrompt?: string) =>
      apiRequest('/onboarding/reset', {
        method: 'POST',
        body: JSON.stringify({ initialPrompt }),
      }),
    generateCustomScenarios: (questionId: string, customInput: string) =>
      apiRequest('/onboarding/custom-scenarios', {
        method: 'POST',
        body: JSON.stringify({ questionId, customInput }),
      }),
  },
  chat: {
    listThreads: () => apiRequest('/chat/threads'),
    createThread: (data: {
      initialPrompt?: string;
      mentionProjectId?: string;
      mode?: 'Challenge' | 'Script' | 'Synthesize';
    }) =>
      apiRequest('/chat/threads', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getThread: (threadId: string) => apiRequest(`/chat/threads/${threadId}`),
    updateThread: (
      threadId: string,
      data: {
        title?: string;
        /** `null` detaches the workspace (new-idea discovery). */
        mentionProjectId?: string | null;
        mode?: 'Challenge' | 'Script' | 'Synthesize';
        isPinned?: boolean;
        isArchived?: boolean;
      },
    ) =>
      apiRequest(`/chat/threads/${threadId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    sendMessage: (
      threadId: string,
      data: {
        text: string;
        mode?: 'Challenge' | 'Script' | 'Synthesize';
        mentionProjectId?: string;
      },
    ) =>
      apiRequest(`/chat/threads/${threadId}/messages`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    /** Executes a coach approval card server-side from its stored payload (one-time). */
    applyCard: (threadId: string, messageId: string, cardId: string) =>
      apiRequest(
        `/chat/threads/${threadId}/messages/${messageId}/cards/${encodeURIComponent(cardId)}/apply`,
        { method: 'POST' },
      ),
    deleteMessage: (threadId: string, messageId: string) =>
      apiRequest(`/chat/threads/${threadId}/messages/${messageId}`, {
        method: 'DELETE',
      }),
    deleteThread: (threadId: string) =>
      apiRequest(`/chat/threads/${threadId}`, {
        method: 'DELETE',
      }),
  },
  notifications: {
    getDropoffTracker: () => apiRequest('/notifications/dropoff-tracker'),
    triggerDropoffCheck: () =>
      apiRequest('/notifications/trigger-dropoff-check', {
        method: 'POST',
      }),
  },
  projects: {
    list: (includeArchived = true) =>
      apiRequest(`/projects?includeArchived=${includeArchived}`),
    create: (data: {
      title: string;
      rawDescription: string;
      category: BusinessCategory;
      stage: DevelopmentStage;
      problemStatement?: string;
      targetAudience?: string;
      targetMarket?: string;
      valueProposition?: string;
      existingAlternatives?: string;
      revenueHypothesis?: string;
      keyConstraints?: string;
    }) =>
      apiRequest('/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (projectId: string) => apiRequest(`/projects/${projectId}`),
    update: (projectId: string, data: any) =>
      apiRequest(`/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    updateScorecardParam: (
      projectId: string,
      data: {
        dimensionKey: string;
        paramId: string;
        score: number;
        verified?: boolean;
      },
    ) =>
      apiRequest(`/projects/${projectId}/scorecard`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    updateBrief: (projectId: string, data: any) =>
      apiRequest(`/projects/${projectId}/brief`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string) =>
      apiRequest(`/projects/${projectId}`, {
        method: 'DELETE',
      }),
    getDashboard: (projectId: string) =>
      apiRequest(`/projects/${projectId}/dashboard`),
    getSummaryReport: (projectId: string) =>
      apiRequest(`/projects/${projectId}/summary-report`),
    recordDecision: (
      projectId: string,
      data: { outcome: DecisionOutcome; founderRationale: string },
    ) =>
      apiRequest(`/projects/${projectId}/decisions`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
  ai: {
    clarify: (projectId: string) =>
      apiRequest(`/projects/${projectId}/ai/clarify`, {
        method: 'POST',
      }),
    synthesizeBrief: (
      projectId: string,
      qaPairs: Array<{ question: string; answer: string }>,
    ) =>
      apiRequest(`/projects/${projectId}/ai/synthesize-brief`, {
        method: 'POST',
        body: JSON.stringify({ qaPairs }),
      }),
    draftExperiment: (
      projectId: string,
      hypothesisId: string,
      templateSlug: string,
    ) =>
      apiRequest(`/projects/${projectId}/ai/draft-experiment`, {
        method: 'POST',
        body: JSON.stringify({ hypothesisId, templateSlug }),
      }),
    analyzeEvidence: (
      projectId: string,
      hypothesisId: string,
      experimentId?: string,
    ) =>
      apiRequest(`/projects/${projectId}/ai/analyze-evidence`, {
        method: 'POST',
        body: JSON.stringify({ hypothesisId, experimentId }),
      }),
  },
  hypotheses: {
    list: (projectId: string) =>
      apiRequest(`/projects/${projectId}/hypotheses`),
    create: (projectId: string, data: any) =>
      apiRequest(`/projects/${projectId}/hypotheses`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    createBatch: (projectId: string, hypotheses: any[]) =>
      apiRequest(`/projects/${projectId}/hypotheses/batch`, {
        method: 'POST',
        body: JSON.stringify({ hypotheses }),
      }),
    update: (projectId: string, hypothesisId: string, data: any) =>
      apiRequest(`/projects/${projectId}/hypotheses/${hypothesisId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string, hypothesisId: string) =>
      apiRequest(`/projects/${projectId}/hypotheses/${hypothesisId}`, {
        method: 'DELETE',
      }),
  },
  methodology: {
    listFrameworks: () => apiRequest('/methodology/frameworks'),
    upsertFramework: (data: any) =>
      apiRequest('/methodology/frameworks', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    listTemplates: () => apiRequest('/methodology/experiment-templates'),
    upsertTemplate: (data: any) =>
      apiRequest('/methodology/experiment-templates', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    listBenchmarks: (group?: 'it' | 'non_it') =>
      apiRequest(`/methodology/benchmarks${group ? `?group=${group}` : ''}`),
    exportBenchmarks: (group?: 'it' | 'non_it') =>
      apiRequest(`/methodology/benchmarks/export${group ? `?group=${group}` : ''}`),
    importBenchmarks: (payload: {
      benchmarks: any[];
      mode?: 'merge' | 'replace';
      targetGroup?: 'auto' | 'it' | 'non_it';
      summary?: string;
    }) =>
      apiRequest('/methodology/benchmarks/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    listBenchmarkVersions: () => apiRequest('/methodology/benchmarks/versions'),
    getBenchmarkVersion: (versionNumber: number) =>
      apiRequest(`/methodology/benchmarks/versions/${versionNumber}`),
    restoreBenchmarkVersion: (versionNumber: number) =>
      apiRequest(`/methodology/benchmarks/versions/${versionNumber}/restore`, {
        method: 'POST',
      }),
    setDefaultBenchmark: (slug: string) =>
      apiRequest(
        `/methodology/benchmarks/${encodeURIComponent(slug)}/default`,
        { method: 'PATCH' },
      ),
    deleteBenchmark: (slug: string) =>
      apiRequest(`/methodology/benchmarks/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
      }),
    resetBenchmarks: (group: 'all' | 'it' | 'non_it' = 'all') =>
      apiRequest('/methodology/benchmarks/reset', {
        method: 'POST',
        body: JSON.stringify({ group }),
      }),
    getMatchedBenchmarks: (projectId: string) =>
      apiRequest(`/projects/${projectId}/benchmarks/matched`),
    getRecommendations: (projectId: string) =>
      apiRequest(`/projects/${projectId}/recommendations`),
    generateRecommendations: (projectId: string) =>
      apiRequest(`/projects/${projectId}/recommendations/generate`, {
        method: 'POST',
      }),
    updateRecommendationStatus: (
      projectId: string,
      recId: string,
      status: 'recommended' | 'accepted' | 'rejected',
    ) =>
      apiRequest(`/projects/${projectId}/recommendations/${recId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },
  experiments: {
    list: (projectId: string) =>
      apiRequest(`/projects/${projectId}/experiments`),
    create: (projectId: string, data: any) =>
      apiRequest(`/projects/${projectId}/experiments`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (projectId: string, experimentId: string, data: any) =>
      apiRequest(`/projects/${projectId}/experiments/${experimentId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string, experimentId: string) =>
      apiRequest(`/projects/${projectId}/experiments/${experimentId}`, {
        method: 'DELETE',
      }),
  },
  admin: {
    getOverview: () => apiRequest('/admin/overview'),
    listUsers: () => apiRequest('/admin/users'),
    updateUserRole: (userId: string, role: 'founder' | 'admin') =>
      apiRequest(`/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
  },
  evidence: {
    list: (projectId: string, hypothesisId?: string, experimentId?: string) => {
      const params = new URLSearchParams();
      if (hypothesisId) params.set('hypothesisId', hypothesisId);
      if (experimentId) params.set('experimentId', experimentId);
      const q = params.toString();
      return apiRequest(`/projects/${projectId}/evidence${q ? `?${q}` : ''}`);
    },
    create: (projectId: string, data: any) =>
      apiRequest(`/projects/${projectId}/evidence`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    evaluateHypothesis: (projectId: string, hypothesisId: string) =>
      apiRequest(`/projects/${projectId}/evidence/evaluate/${hypothesisId}`),
    delete: (projectId: string, evidenceId: string) =>
      apiRequest(`/projects/${projectId}/evidence/${evidenceId}`, {
        method: 'DELETE',
      }),
  },
};
