import { ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AppView, SavedAnalysis } from '../types';
import { RoleMatchBarChart, SkillDistributionBar, SkillRadarChart } from './Charts';

interface OverviewViewProps {
  saved: SavedAnalysis;
  onNavigate: (view: AppView) => void;
  onSelectTargetRole: (roleId: string) => void;
}

export function OverviewView({
  saved,
  onNavigate,
  onSelectTargetRole,
}: OverviewViewProps) {
  const { analysis, activeTargetRoleId, completedTaskIds } = saved;
  const activeRole =
    analysis.roleMatches.find((r) => r.id === activeTargetRoleId) ?? analysis.roleMatches[0];

  const allTasks = analysis.roadmap.flatMap((p) => p.tasks);
  const completedSet = new Set(completedTaskIds);
  const completedCount = allTasks.filter((t) => completedSet.has(t.id)).length;
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const missingGaps = analysis.skillGaps.filter((g) => g.status === 'missing');
  const partialGaps = analysis.skillGaps.filter((g) => g.status === 'partial');
  const highPriorityGaps = analysis.skillGaps
    .filter((g) => g.status !== 'matched')
    .sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return rank[a.priority] - rank[b.priority];
    })
    .slice(0, 4);

  const nextTasks = allTasks.filter((t) => !completedSet.has(t.id)).slice(0, 3);
  const totalEstimatedHours = analysis.skillGaps
    .filter((g) => g.status !== 'matched')
    .reduce((acc, g) => acc + g.estimatedHours, 0);

  return (
    <div className="space-y-8">
      {/* Editorial summary header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-[#64748B]">
            {analysis.profile.education}
            <span aria-hidden="true"> · </span>
            {analysis.profile.location}
          </p>
          <h1 className="mt-1.5 font-display text-[32px] font-semibold leading-tight tracking-tight text-[#0F172A]">
            {analysis.profile.name}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
            {analysis.profile.summary}
          </p>
        </div>
        {activeRole && (
          <div className="shrink-0">
            <label
              htmlFor="overview-target-role"
              className="block text-[12px] font-medium text-[#64748B] mb-1.5"
            >
              Active Target Role
            </label>
            <select
              id="overview-target-role"
              value={activeRole.id}
              onChange={(e) => onSelectTargetRole(e.target.value)}
              className="w-full sm:w-64 rounded-lg border border-[#CBD2DC] bg-white px-3 py-2 text-[14px] font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            >
              {analysis.roleMatches.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.title} ({role.matchScore}%)
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Single-elevation 4-column metric strip separated by vertical hairlines */}
      <section className="cl-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]">
        <div className="p-6">
          <div className="text-[13px] font-medium text-[#64748B]">Extracted Skills</div>
          <div className="mt-2 font-display text-[32px] font-semibold leading-none text-[#0F172A] tabular-nums">
            {analysis.skills.length}
          </div>
          <div className="mt-2 text-[12px] text-[#475569]">
            Across {new Set(analysis.skills.map((s) => s.category)).size} domains
          </div>
        </div>
        <div className="p-6">
          <div className="text-[13px] font-medium text-[#64748B]">Target Role Match</div>
          <div className="mt-2 font-display text-[32px] font-semibold leading-none text-[#1D4ED8] tabular-nums">
            {activeRole ? `${activeRole.matchScore}%` : '—'}
          </div>
          <div className="mt-2 truncate text-[12px] text-[#475569]">
            {activeRole ? activeRole.title : 'Select a role'}
          </div>
        </div>
        <div className="p-6">
          <div className="text-[13px] font-medium text-[#64748B]">Open Skill Gaps</div>
          <div className="mt-2 font-display text-[32px] font-semibold leading-none text-[#0F172A] tabular-nums">
            {missingGaps.length + partialGaps.length}
          </div>
          <div className="mt-2 text-[12px] text-[#475569] tabular-nums">
            {missingGaps.length} missing · ~{totalEstimatedHours}h est.
          </div>
        </div>
        <div className="p-6">
          <div className="text-[13px] font-medium text-[#64748B]">Roadmap Progress</div>
          <div className="mt-2 font-display text-[32px] font-semibold leading-none text-[#0F172A] tabular-nums">
            {progressPct}%
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#DCE3EC]">
            <div
              className="cl-progress-fill h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-[12px] text-[#475569] tabular-nums">
            {completedCount} of {allTasks.length} tasks done
          </div>
        </div>
      </section>

      {/* Main 2-column analytics grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 cl-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Competency Profile
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-[13px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              View Skills
            </button>
          </div>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Relative balance derived from projects, coursework, and internships.
          </p>
          <div className="mt-4 flex-1 flex items-center justify-center">
            <SkillRadarChart competencies={analysis.competencies} />
          </div>
        </div>

        <div className="lg:col-span-7 cl-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Recommended Career Roles
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roles')}
              className="text-[13px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Compare All
            </button>
          </div>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Click any role below to inspect gaps and tailor your learning plan.
          </p>
          <div className="mt-5 flex-1">
            <RoleMatchBarChart
              roles={analysis.roleMatches}
              activeRoleId={activeRole?.id ?? ''}
              onSelectRole={onSelectTargetRole}
            />
          </div>
        </div>
      </section>

      {/* Skill distribution bar */}
      <section className="cl-card p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
            Extracted Skill Distribution
          </h2>
          <span className="text-[12px] text-[#64748B] tabular-nums">
            {analysis.skills.length} verified mentions in resume
          </span>
        </div>
        <SkillDistributionBar skills={analysis.skills} />
      </section>

      {/* Priority gaps & next roadmap actions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="cl-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E6EC]">
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Priority Skill Gaps
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <span>Full Matrix</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {highPriorityGaps.length === 0 ? (
            <div className="py-8 text-sm text-[#475569] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
              <span>Your current profile covers the core requirements for this role.</span>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6EC]">
              {highPriorityGaps.map((gap) => (
                <li key={gap.skill} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <AlertCircle
                        className={`h-3.5 w-3.5 shrink-0 ${
                          gap.status === 'missing' ? 'text-[#BE123C]' : 'text-[#B45309]'
                        }`}
                      />
                      <span className="font-medium text-[14px] text-[#0F172A]">{gap.skill}</span>
                    </div>
                    <p className="mt-1 pl-5.5 text-[13px] leading-snug text-[#475569]">
                      {gap.recommendedAction}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className={`text-[12px] font-medium ${
                        gap.status === 'missing' ? 'text-[#BE123C]' : 'text-[#B45309]'
                      }`}
                    >
                      {gap.status === 'missing' ? 'Missing' : 'Partial'}
                    </div>
                    <div className="font-mono text-[12px] text-[#64748B] tabular-nums">
                      ~{gap.estimatedHours}h
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="cl-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E6EC]">
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Up Next on Roadmap
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <span>Open Roadmap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {nextTasks.length === 0 ? (
            <div className="py-8 text-sm text-[#475569] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
              <span>All roadmap tasks are complete. Ask the Career Advisor for mock interviews.</span>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6EC]">
              {nextTasks.map((task) => (
                <li key={task.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-medium text-[14px] text-[#0F172A]">{task.title}</div>
                    <p className="mt-1 text-[13px] leading-snug text-[#475569]">{task.details}</p>
                    <div className="mt-1.5 text-[12px] text-[#64748B]">
                      {task.resourceType}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{task.estimatedHours}h</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Strengths & Improvement Areas */}
      <section className="cl-card grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E2E6EC]">
        <div className="p-6">
          <h3 className="font-display text-[16px] font-semibold text-[#0F172A]">
            Key Resume Strengths
          </h3>
          <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-[#475569]">
            {analysis.profile.strengths.map((item, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="text-[#15803D] font-mono text-[12px] mt-0.5 tabular-nums">
                  0{i + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="p-6">
          <h3 className="font-display text-[16px] font-semibold text-[#0F172A]">
            High-Leverage Resume Edits
          </h3>
          <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-[#475569]">
            {analysis.profile.improvementAreas.map((item, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="text-[#B45309] font-mono text-[12px] mt-0.5 tabular-nums">
                  0{i + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
