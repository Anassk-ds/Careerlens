import { useState, useEffect, useCallback } from 'react';
import { Menu, Download, Printer, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { ResumeStudioView } from './components/ResumeStudioView';
import { SkillsGapsView } from './components/SkillsGapsView';
import { RoleMatchesView } from './components/RoleMatchesView';
import { RoadmapView } from './components/RoadmapView';
import { CoachView } from './components/CoachView';
import { EmptyState } from './components/EmptyState';
import {
  exportRoadmapMarkdown,
  loadActiveAnalysisId,
  loadSavedAnalyses,
  saveActiveAnalysisId,
  saveAnalyses,
} from './lib/storage';
import type {
  AppView,
  BulletRewriteResult,
  CareerAnalysis,
  ChatMessage,
  RoadmapPhase,
  SavedAnalysis,
  SkillGapItem,
} from './types';

const VIEW_LABELS: Record<AppView, string> = {
  overview: 'Overview',
  studio: 'Resume Studio',
  skills: 'Skills & Gaps',
  roles: 'Role Matches',
  roadmap: 'Learning Roadmap',
  coach: 'Career Advisor',
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>(() =>
    loadSavedAnalyses()
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const initialList = loadSavedAnalyses();
    const storedActive = loadActiveAnalysisId();
    if (storedActive && initialList.some((a) => a.id === storedActive)) {
      return storedActive;
    }
    return initialList[0]?.id ?? null;
  });

  const [activeView, setActiveView] = useState<AppView>(() =>
    loadSavedAnalyses().length > 0 ? 'overview' : 'studio'
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  // Async action states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStage, setAnalyzeStage] = useState('');
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<'mongodb' | 'local'>('local');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const activeAnalysis =
    savedAnalyses.find((item) => item.id === activeId) ?? null;

  useEffect(() => {
    saveAnalyses(savedAnalyses);
  }, [savedAnalyses]);

  useEffect(() => {
    saveActiveAnalysisId(activeId);
  }, [activeId]);

  // Hydrate saved analyses from MongoDB Atlas when MONGODB_URI is configured on the server
  useEffect(() => {
    let cancelled = false;
    async function loadFromServer() {
      try {
        const res = await fetch('/api/analyses');
        if (!res.ok) return;
        const data = (await res.json()) as {
          storage?: 'mongodb' | 'local';
          items?: SavedAnalysis[];
        };
        if (cancelled) return;
        if (data.storage === 'mongodb') {
          setStorageMode('mongodb');
          if (Array.isArray(data.items) && data.items.length > 0) {
            setSavedAnalyses(data.items);
            setActiveId((curr) =>
              curr && data.items!.some((item) => item.id === curr)
                ? curr
                : data.items![0].id
            );
            setActiveView((curr) => (curr === 'studio' ? 'overview' : curr));
          }
        }
      } catch {
        // Keep localStorage cache seamlessly if server DB is offline
      }
    }
    void loadFromServer();
    return () => {
      cancelled = true;
    };
  }, []);

  const syncPatchToMongo = useCallback(
    (id: string, body: Record<string, unknown>) => {
      if (storageMode !== 'mongodb') return;
      void fetch(`/api/analyses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).catch(() => {
        // Keep optimistic local state intact if transient network issue occurs
      });
    },
    [storageMode]
  );

  const showNotice = useCallback((type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const updateActiveRecord = useCallback(
    (updater: (record: SavedAnalysis) => SavedAnalysis) => {
      if (!activeId) return;
      setSavedAnalyses((prev) =>
        prev.map((item) => (item.id === activeId ? updater(item) : item))
      );
    },
    [activeId]
  );

  const handleAnalyze = async (payload: {
    resumeText: string;
    targetRoleHint: string;
    fileBase64?: string;
    fileMimeType?: string;
    fileName?: string;
  }) => {
    setAnalyzeError(null);
    setIsAnalyzing(true);
    setAnalyzeStage('Parsing resume structure and extracting verified skills...');

    const stageTimer1 = window.setTimeout(() => {
      setAnalyzeStage('Ranking suitable early-career roles and computing skill gaps...');
    }, 3200);
    const stageTimer2 = window.setTimeout(() => {
      setAnalyzeStage('Drafting your personalized 12-week learning roadmap...');
    }, 6800);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        analysis?: CareerAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        throw new Error(data.error || 'Could not analyze resume. Please try again.');
      }

      const analysis = data.analysis;
      const defaultRoleId =
        analysis.roleMatches.some((r) => r.id === analysis.targetRoleId)
          ? analysis.targetRoleId
          : analysis.roleMatches[0]?.id ?? '';

      const newRecord: SavedAnalysis = {
        id: makeId('analysis'),
        createdAt: new Date().toISOString(),
        sourceLabel: payload.fileName || 'Pasted Resume',
        resumeExcerpt: payload.resumeText.slice(0, 200),
        analysis,
        activeTargetRoleId: defaultRoleId,
        completedTaskIds: [],
        chatHistory: [],
      };

      setSavedAnalyses((prev) => [newRecord, ...prev].slice(0, 15));
      setActiveId(newRecord.id);
      setActiveView('overview');

      if (storageMode === 'mongodb') {
        void fetch('/api/analyses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newRecord),
        }).catch(() => {
          // Local cache retains the analysis if sync fails transiently
        });
      }

      showNotice(
        'success',
        `Analysis complete for ${analysis.profile.name} — ${analysis.skills.length} skills extracted.`
      );
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to analyze resume.');
    } finally {
      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);
      setIsAnalyzing(false);
      setAnalyzeStage('');
    }
  };

  const regenerateForRole = async (record: SavedAnalysis, roleId: string) => {
    const targetRole = record.analysis.roleMatches.find((r) => r.id === roleId);
    if (!targetRole) return;

    setIsRegenerating(true);
    try {
      const response = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: targetRole.title,
          roleRationale: targetRole.rationale,
          experienceLevel: record.analysis.profile.experienceLevel,
          currentSkills: record.analysis.skills.map((s) => s.name),
          missingSkills: targetRole.missingSkills,
        }),
      });
      const data = (await response.json()) as {
        skillGaps?: SkillGapItem[];
        roadmap?: RoadmapPhase[];
        error?: string;
      };
      if (!response.ok || !data.roadmap || !data.skillGaps) {
        throw new Error(data.error || 'Unable to regenerate roadmap for this role.');
      }

      const updatedAnalysis: CareerAnalysis = {
        ...record.analysis,
        targetRoleId: roleId,
        skillGaps: data.skillGaps,
        roadmap: data.roadmap,
      };
      setSavedAnalyses((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                activeTargetRoleId: roleId,
                completedTaskIds: [],
                analysis: updatedAnalysis,
              }
            : item
        )
      );
      syncPatchToMongo(record.id, {
        activeTargetRoleId: roleId,
        completedTaskIds: [],
        analysis: updatedAnalysis,
      });
      showNotice('success', `Roadmap and skill gaps updated for ${targetRole.title}.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Could not update roadmap right now.'
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSelectTargetRole = (roleId: string, shouldRegenerate = false) => {
    if (!activeAnalysis) return;
    if (shouldRegenerate) {
      updateActiveRecord((rec) => ({ ...rec, activeTargetRoleId: roleId }));
      void regenerateForRole(activeAnalysis, roleId);
      setActiveView('roadmap');
      return;
    }
    updateActiveRecord((rec) => ({ ...rec, activeTargetRoleId: roleId }));
    syncPatchToMongo(activeAnalysis.id, { activeTargetRoleId: roleId });
  };

  const handleToggleTask = (taskId: string) => {
    if (!activeAnalysis) return;
    const exists = activeAnalysis.completedTaskIds.includes(taskId);
    const nextTaskIds = exists
      ? activeAnalysis.completedTaskIds.filter((id) => id !== taskId)
      : [...activeAnalysis.completedTaskIds, taskId];
    updateActiveRecord((rec) => ({
      ...rec,
      completedTaskIds: nextTaskIds,
    }));
    syncPatchToMongo(activeAnalysis.id, { completedTaskIds: nextTaskIds });
  };

  const handleOptimizeBullet = async (bullet: string): Promise<BulletRewriteResult> => {
    const activeRole = activeAnalysis
      ? activeAnalysis.analysis.roleMatches.find(
          (r) => r.id === activeAnalysis.activeTargetRoleId
        ) ?? activeAnalysis.analysis.roleMatches[0]
      : null;

    const response = await fetch('/api/optimize-bullet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bullet,
        targetRole: activeRole?.title ?? 'Software Engineer',
        missingSkills: activeRole?.missingSkills ?? [],
      }),
    });
    const data = (await response.json()) as {
      result?: BulletRewriteResult;
      error?: string;
    };
    if (!response.ok || !data.result) {
      throw new Error(data.error || 'Could not optimize bullet point.');
    }
    return data.result;
  };

  const handleSendChat = async (content: string) => {
    if (!activeAnalysis) return;
    setChatError(null);

    const userMsg: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...activeAnalysis.chatHistory, userMsg];

    updateActiveRecord((rec) => ({
      ...rec,
      chatHistory: [...rec.chatHistory, userMsg],
    }));
    setIsSendingChat(true);

    try {
      const activeRole =
        activeAnalysis.analysis.roleMatches.find(
          (r) => r.id === activeAnalysis.activeTargetRoleId
        ) ?? activeAnalysis.analysis.roleMatches[0];

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          context: {
            name: activeAnalysis.analysis.profile.name,
            targetRole: activeRole?.title ?? 'early-career tech role',
            summary: activeAnalysis.analysis.profile.summary,
            matchedSkills: activeRole?.matchedSkills ?? activeAnalysis.analysis.skills.map((s) => s.name),
            missingSkills: activeRole?.missingSkills ?? [],
          },
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Unable to get a response from the advisor.');
      }

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      const nextWithReply = [...nextHistory, assistantMsg];
      updateActiveRecord((rec) => ({
        ...rec,
        chatHistory: nextWithReply,
      }));
      syncPatchToMongo(activeAnalysis.id, { chatHistory: nextWithReply });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleClearChat = () => {
    setChatError(null);
    updateActiveRecord((rec) => ({ ...rec, chatHistory: [] }));
    if (activeAnalysis) {
      syncPatchToMongo(activeAnalysis.id, { chatHistory: [] });
    }
  };

  const handleDeleteAnalysis = (id: string) => {
    setSavedAnalyses((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (activeId === id) {
        setActiveId(remaining[0]?.id ?? null);
        if (remaining.length === 0) {
          setActiveView('studio');
        }
      }
      return remaining;
    });
    if (storageMode === 'mongodb') {
      void fetch(`/api/analyses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const renderMainContent = () => {
    if (activeView === 'studio') {
      return (
        <ResumeStudioView
          activeAnalysis={activeAnalysis}
          isAnalyzing={isAnalyzing}
          analyzeStage={analyzeStage}
          analyzeError={analyzeError}
          onAnalyze={handleAnalyze}
          onOptimizeBullet={handleOptimizeBullet}
        />
      );
    }

    if (!activeAnalysis) {
      return (
        <EmptyState
          title="Analyze your resume first"
          description="Upload a PDF or paste your resume text in Resume Studio to unlock extracted skills, ranked job role matches, gap analysis, and a personalized learning roadmap."
          actionLabel="Open Resume Studio"
          onAction={() => setActiveView('studio')}
        />
      );
    }

    switch (activeView) {
      case 'overview':
        return (
          <OverviewView
            saved={activeAnalysis}
            onNavigate={setActiveView}
            onSelectTargetRole={(roleId) => handleSelectTargetRole(roleId, false)}
          />
        );
      case 'skills':
        return (
          <SkillsGapsView
            saved={activeAnalysis}
            onSelectTargetRole={(roleId) => handleSelectTargetRole(roleId, false)}
          />
        );
      case 'roles':
        return (
          <RoleMatchesView
            saved={activeAnalysis}
            isRegenerating={isRegenerating}
            onSelectTargetRole={handleSelectTargetRole}
          />
        );
      case 'roadmap':
        return (
          <RoadmapView
            saved={activeAnalysis}
            isRegenerating={isRegenerating}
            onToggleTask={handleToggleTask}
            onRegenerateRoadmap={() =>
              void regenerateForRole(activeAnalysis, activeAnalysis.activeTargetRoleId)
            }
          />
        );
      case 'coach':
        return (
          <CoachView
            saved={activeAnalysis}
            isSending={isSendingChat}
            chatError={chatError}
            onSendMessage={handleSendChat}
            onClearChat={handleClearChat}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#0B1220]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        savedAnalyses={savedAnalyses}
        activeAnalysis={activeAnalysis}
        onSelectAnalysis={(id) => {
          setActiveId(id);
          if (activeView === 'studio') setActiveView('overview');
        }}
        onDeleteAnalysis={handleDeleteAnalysis}
        storageMode={storageMode}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="lg:pl-64 print-full flex flex-col min-h-screen">
        {/* Single-row frosted glass top header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#DCE3EC] bg-white/85 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE3EC] bg-white text-[#334155] hover:bg-[#F1F5F9]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[14px] min-w-0">
              <span className="hidden sm:inline text-[#64748B] whitespace-nowrap">
                CareerLens
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B1220] truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeAnalysis && (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#0B1220] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportRoadmapMarkdown(activeAnalysis)}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#0B1220] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Plan</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setActiveView('studio')}
              className="cl-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Analysis</span>
            </button>
          </div>
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-[1200px]">
            {notice && (
              <div
                role="status"
                className={`no-print mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-[13.5px] ${
                  notice.type === 'success'
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                    : 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {notice.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{notice.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss notification"
                  className="rounded p-1 hover:bg-black/5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div key={`${activeView}-${activeId ?? 'none'}`} className="animate-view-enter">
              {renderMainContent()}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
