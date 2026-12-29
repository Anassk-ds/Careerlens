import {
  LayoutGrid,
  FileText,
  Layers,
  Compass,
  Map,
  MessageSquare,
  Trash2,
  X,
} from 'lucide-react';
import type { AppView, SavedAnalysis } from '../types';

const AVATAR_IMG = '/src/assets/images/avatar_student_profile_1798532589509.jpg';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  savedAnalyses: SavedAnalysis[];
  activeAnalysis: SavedAnalysis | null;
  onSelectAnalysis: (id: string) => void;
  onDeleteAnalysis: (id: string) => void;
  storageMode: 'mongodb' | 'local';
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutGrid }> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'studio', label: 'Resume Studio', icon: FileText },
  { id: 'skills', label: 'Skills & Gaps', icon: Layers },
  { id: 'roles', label: 'Role Matches', icon: Compass },
  { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
  { id: 'coach', label: 'Career Advisor', icon: MessageSquare },
];

export function Sidebar({
  activeView,
  onSelectView,
  savedAnalyses,
  activeAnalysis,
  onSelectAnalysis,
  onDeleteAnalysis,
  storageMode,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (view: AppView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="cl-sidebar flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNav(activeAnalysis ? 'overview' : 'studio')}
          className="flex items-center gap-2.5 text-left rounded-md"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="7" fill="#2563EB" />
            <circle cx="12" cy="12" r="5.5" stroke="#FFFFFF" strokeWidth="1.75" />
            <circle cx="12" cy="12" r="2" fill="#BFDBFE" />
          </svg>
          <span className="font-display text-[18px] font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            CareerLens
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#CBD5E1] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Workspace navigation" className="px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-[0_6px_18px_-6px_rgba(37,99,235,0.75)]'
                  : 'text-[#CBD5E1] hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? 'text-white' : 'text-[#94A3B8] group-hover:text-white'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Saved analyses list */}
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-3 border-t border-white/10">
        <div className="px-3.5 pb-2 text-[12px] font-medium text-[#94A3B8]">
          Saved Analyses
        </div>
        {savedAnalyses.length === 0 ? (
          <p className="px-3.5 text-[12.5px] leading-relaxed text-[#94A3B8]">
            Analyzed resumes appear here automatically for quick comparison.
          </p>
        ) : (
          <ul className="space-y-1">
            {savedAnalyses.map((item) => {
              const isSelected = activeAnalysis?.id === item.id;
              const topRole =
                item.analysis.roleMatches.find((r) => r.id === item.activeTargetRoleId) ??
                item.analysis.roleMatches[0];
              return (
                <li
                  key={item.id}
                  className={`group flex items-center justify-between rounded-xl transition-colors ${
                    isSelected ? 'bg-white/12' : 'hover:bg-white/6'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAnalysis(item.id);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 px-3.5 py-2.5 text-left"
                  >
                    <div
                      className={`truncate text-[13px] font-medium ${
                        isSelected ? 'text-white' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {item.analysis.profile.name || item.sourceLabel}
                    </div>
                    <div className="truncate text-[11.5px] text-[#94A3B8] tabular-nums">
                      {topRole ? topRole.title : item.sourceLabel}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnalysis(item.id);
                    }}
                    aria-label={`Remove ${item.analysis.profile.name || item.sourceLabel}`}
                    className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#94A3B8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white/10 hover:text-[#FDA4AF] transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer student profile context */}
      <div className="border-t border-white/10 p-4 bg-black/15">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white/15 bg-[#1E293B]">
            <img
              src={AVATAR_IMG}
              alt="Student workspace profile"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium text-white">
              {activeAnalysis ? activeAnalysis.analysis.profile.name : 'Student Workspace'}
            </div>
            <div className="truncate text-[12px] text-[#94A3B8]">
              {storageMode === 'mongodb'
                ? 'Synced with MongoDB Atlas'
                : activeAnalysis
                ? activeAnalysis.analysis.profile.experienceLevel
                : 'Saved locally in browser'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1220]/65 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
