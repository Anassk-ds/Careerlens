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
    <div className="flex h-full flex-col bg-white border-r border-[#E2E6EC]">
      {/* Brand header — clean wordmark with subtle lens geometry */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E2E6EC]">
        <button
          type="button"
          onClick={() => handleNav(activeAnalysis ? 'overview' : 'studio')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 rounded-sm"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#0F172A" />
            <circle cx="12" cy="12" r="5.5" stroke="#FFFFFF" strokeWidth="1.75" />
            <circle cx="12" cy="12" r="2" fill="#60A5FA" />
          </svg>
          <span className="font-display text-[17px] font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0">
            CareerLens
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F4F8] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Workspace navigation" className="px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#EFF4FF] text-[#1D4ED8]'
                  : 'text-[#475569] hover:bg-[#F1F4F8] hover:text-[#0F172A]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#1D4ED8]' : 'text-[#64748B] group-hover:text-[#0F172A]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Saved analyses list */}
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-3 border-t border-[#E2E6EC]">
        <div className="px-3 pb-2 text-[12px] font-medium text-[#64748B]">
          Saved Analyses
        </div>
        {savedAnalyses.length === 0 ? (
          <p className="px-3 text-[12px] leading-relaxed text-[#64748B]">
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
                  className={`group flex items-center justify-between rounded-lg transition-colors ${
                    isSelected ? 'bg-[#F1F4F8]' : 'hover:bg-[#F7F8FA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAnalysis(item.id);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 px-3 py-2 text-left"
                  >
                    <div
                      className={`truncate text-[13px] font-medium ${
                        isSelected ? 'text-[#0F172A]' : 'text-[#475569]'
                      }`}
                    >
                      {item.analysis.profile.name || item.sourceLabel}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B] tabular-nums">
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
                    className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#94A3B8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white hover:text-[#BE123C] transition-all"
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
      <div className="border-t border-[#E2E6EC] p-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#E2E6EC]">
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
            <div className="truncate text-[13px] font-medium text-[#0F172A]">
              {activeAnalysis ? activeAnalysis.analysis.profile.name : 'Student Workspace'}
            </div>
            <div className="truncate text-[12px] text-[#64748B]">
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
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 transition-opacity"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
