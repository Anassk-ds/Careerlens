import { useState } from 'react';
import { Check, RefreshCw, Download, Loader2 } from 'lucide-react';
import type { SavedAnalysis } from '../types';
import { exportRoadmapMarkdown } from '../lib/storage';

const ROADMAP_IMG = '/src/assets/images/editorial_roadmap_focus_1798532590607.jpg';

interface RoadmapViewProps {
  saved: SavedAnalysis;
  isRegenerating: boolean;
  onToggleTask: (taskId: string) => void;
  onRegenerateRoadmap: () => void;
}

export function RoadmapView({
  saved,
  isRegenerating,
  onToggleTask,
  onRegenerateRoadmap,
}: RoadmapViewProps) {
  const { analysis, activeTargetRoleId, completedTaskIds } = saved;
  const [phaseFilter, setPhaseFilter] = useState<string>('all');

  const activeRole =
    analysis.roleMatches.find((r) => r.id === activeTargetRoleId) ?? analysis.roleMatches[0];
  const completedSet = new Set(completedTaskIds);

  const allTasks = analysis.roadmap.flatMap((p) => p.tasks);
  const completedCount = allTasks.filter((t) => completedSet.has(t.id)).length;
  const totalHours = allTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
  const completedHours = allTasks
    .filter((t) => completedSet.has(t.id))
    .reduce((sum, t) => sum + t.estimatedHours, 0);
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const visiblePhases =
    phaseFilter === 'all'
      ? analysis.roadmap
      : analysis.roadmap.filter((p) => p.id === phaseFilter);

  return (
    <div className="space-y-6">
      {/* Editorial dark roadmap hero strip */}
      <section className="cl-hero-dark overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-7 sm:p-9 flex flex-col justify-between gap-5">
          <div>
            <p className="text-[13px] font-medium tracking-wide text-[#93C5FD]">
              Personalized Learning Plan · {activeRole?.title ?? 'Career Path'}
            </p>
            <h1 className="mt-1.5 font-display text-[32px] font-semibold tracking-tight text-white">
              Your 12-Week Execution Roadmap
            </h1>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-[#CBD5E1]">
              Sequenced milestones to close priority gaps and ship portfolio evidence tailored to{' '}
              {activeRole?.title ?? 'your target role'}. Progress saves automatically as you check off tasks.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-3 text-[13px]">
              <span className="font-medium text-white tabular-nums">
                {completedCount} of {allTasks.length} tasks completed ({progressPct}%)
              </span>
              <span className="font-mono text-[#93C5FD] tabular-nums">
                {completedHours}h / {totalHours}h logged
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="cl-progress-fill h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={isRegenerating}
              onClick={onRegenerateRoadmap}
              className="cl-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isRegenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isRegenerating ? 'Updating Plan...' : 'Regenerate for Role'}</span>
            </button>
            <button
              type="button"
              onClick={() => exportRoadmapMarkdown(saved)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-[13px] font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Markdown</span>
            </button>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-4 relative bg-[#E2E6EC]">
          <img
            src={ROADMAP_IMG}
            alt="Minimalist architectural drafting paper, pencil, and cobalt bookmark"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      </section>

      {/* Phase filter tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPhaseFilter('all')}
          className={`rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
            phaseFilter === 'all'
              ? 'bg-[#0F172A] text-white'
              : 'bg-white border border-[#E2E6EC] text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          All Phases ({analysis.roadmap.length})
        </button>
        {analysis.roadmap.map((phase) => {
          const phaseDone = phase.tasks.filter((t) => completedSet.has(t.id)).length;
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => setPhaseFilter(phase.id)}
              className={`rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                phaseFilter === phase.id
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-[#E2E6EC] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Phase {phase.phaseNumber} ({phaseDone}/{phase.tasks.length})
            </button>
          );
        })}
      </div>

      {/* Phase sections */}
      <div className="space-y-5">
        {visiblePhases.map((phase) => {
          const phaseHours = phase.tasks.reduce((sum, t) => sum + t.estimatedHours, 0);
          const phaseDone = phase.tasks.filter((t) => completedSet.has(t.id)).length;
          const phasePct =
            phase.tasks.length > 0 ? Math.round((phaseDone / phase.tasks.length) * 100) : 0;
          return (
            <section
              key={phase.id}
              className="cl-card overflow-hidden"
            >
              <div className="h-1 w-full bg-[#F1F4F8]">
                <div
                  className="h-full bg-[#1D4ED8] transition-all duration-300"
                  style={{ width: `${phasePct}%` }}
                />
              </div>
              <div className="p-6 border-b border-[#E2E6EC] flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="max-w-3xl">
                  <div className="text-[12.5px] font-medium text-[#64748B] tabular-nums">
                    Phase {phase.phaseNumber}
                    <span aria-hidden="true"> · </span>
                    {phase.timeframe}
                    <span aria-hidden="true"> · </span>
                    {phaseHours} hours total
                    <span aria-hidden="true"> · </span>
                    {phaseDone}/{phase.tasks.length} done
                  </div>
                  <h2 className="mt-1 font-display text-[21px] font-semibold text-[#0F172A]">
                    {phase.title}
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#475569]">
                    {phase.goal}
                  </p>
                </div>
                <div className="shrink-0 text-[12.5px] text-[#475569] md:text-right max-w-xs">
                  <div className="font-medium text-[#0F172A]">Skills Targeted</div>
                  <div className="mt-0.5 text-[#64748B]">
                    {phase.skillsTargeted.join(' · ')}
                  </div>
                </div>
              </div>

              {/* Tasks checklist */}
              <ul className="divide-y divide-[#E2E6EC]">
                {phase.tasks.map((task) => {
                  const checked = completedSet.has(task.id);
                  return (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="flex w-full items-start gap-4 px-6 py-4 text-left hover:bg-[#F7F8FA] transition-colors"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white animate-check-pop'
                              : 'border-[#CBD2DC] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className={`text-[14.5px] font-medium ${
                                checked ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="text-[12px] text-[#64748B] whitespace-nowrap">
                              {task.resourceType}
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">{task.estimatedHours}h</span>
                            </span>
                          </div>
                          <p
                            className={`mt-1 text-[13.5px] leading-relaxed ${
                              checked ? 'text-[#94A3B8]' : 'text-[#475569]'
                            }`}
                          >
                            {task.details}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Mini-project milestone */}
              <div className="bg-[#F7F8FA] px-6 py-4 border-t border-[#E2E6EC] text-[13.5px]">
                <span className="font-medium text-[#0F172A]">Phase Portfolio Project: </span>
                <span className="text-[#475569]">{phase.miniProject}</span>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
