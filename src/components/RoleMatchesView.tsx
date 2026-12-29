import { Check, Loader2, ArrowRight } from 'lucide-react';
import type { SavedAnalysis } from '../types';

interface RoleMatchesViewProps {
  saved: SavedAnalysis;
  isRegenerating: boolean;
  onSelectTargetRole: (roleId: string, regenerateRoadmap?: boolean) => void;
}

export function RoleMatchesView({
  saved,
  isRegenerating,
  onSelectTargetRole,
}: RoleMatchesViewProps) {
  const { analysis, activeTargetRoleId } = saved;

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="font-display text-[30px] font-semibold tracking-tight text-[#0F172A]">
          Recommended Job Roles
        </h1>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#475569]">
          Ranked early-career paths based on the skills, projects, and coursework evidenced in your
          resume. Select any role to recalculate skill gaps and tailor your learning roadmap.
        </p>
      </div>

      <div className="space-y-4">
        {analysis.roleMatches.map((role, index) => {
          const isTarget = role.id === activeTargetRoleId;
          return (
            <article
              key={role.id}
              className={`cl-card cl-card-interactive p-6 ${
                isTarget ? '!border-[#1D4ED8]' : ''
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium text-[#64748B]">
                    <span className="font-mono tabular-nums">0{index + 1}.</span>
                    <span aria-hidden="true"> · </span>
                    <span>{role.domain}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{role.seniority}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{role.salaryRange}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{role.demandOutlook}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-[22px] font-semibold text-[#0F172A]">
                    {role.title}
                  </h2>
                  <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed text-[#475569]">
                    {role.rationale}
                  </p>
                </div>

                {/* Match percentage & primary action */}
                <div className="flex items-center lg:flex-col lg:items-end justify-between gap-3 shrink-0 lg:min-w-[190px]">
                  <div className="text-left lg:text-right w-full max-w-[140px]">
                    <div
                      className={`font-display text-[32px] font-semibold leading-none tabular-nums ${
                        isTarget ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                      }`}
                    >
                      {role.matchScore}%
                    </div>
                    <div className="mt-1 text-[12px] text-[#64748B]">profile match</div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E6EC]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isTarget ? 'bg-[#1D4ED8]' : 'bg-[#475569]'
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, role.matchScore))}%` }}
                      />
                    </div>
                  </div>

                  {isTarget ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF4FF] px-3.5 py-2 text-[13px] font-medium text-[#1D4ED8] whitespace-nowrap">
                      <Check className="h-4 w-4" />
                      <span>Active Target</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isRegenerating}
                      onClick={() => onSelectTargetRole(role.id, true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {isRegenerating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                      <span>Target & Build Roadmap</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Clean unboxed typographic breakdown */}
              <div className="mt-5 pt-4 border-t border-[#E2E6EC] grid grid-cols-1 md:grid-cols-3 gap-5 text-[13px]">
                <div>
                  <div className="font-medium text-[#15803D] mb-1">Matched Skills</div>
                  <p className="leading-relaxed text-[#475569]">
                    {role.matchedSkills.length > 0 ? role.matchedSkills.join(' · ') : '—'}
                  </p>
                </div>
                <div>
                  <div className="font-medium text-[#BE123C] mb-1">Skills to Build</div>
                  <p className="leading-relaxed text-[#475569]">
                    {role.missingSkills.length > 0
                      ? role.missingSkills.join(' · ')
                      : 'Strong overlap'}
                  </p>
                </div>
                <div>
                  <div className="font-medium text-[#0F172A] mb-1">Recommended Next Step</div>
                  <p className="leading-relaxed text-[#475569]">{role.recommendedNextStep}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
