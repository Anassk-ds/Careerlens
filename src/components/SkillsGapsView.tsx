import { useMemo, useState } from 'react';
import { Search, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { SavedAnalysis, SkillCategory, SkillGapStatus } from '../types';

interface SkillsGapsViewProps {
  saved: SavedAnalysis;
  onSelectTargetRole: (roleId: string) => void;
}

const PROFICIENCY_LABELS: Record<number, string> = {
  1: 'Exposure',
  2: 'Academic',
  3: 'Applied',
  4: 'Proficient',
  5: 'Advanced',
};

export function SkillsGapsView({ saved, onSelectTargetRole }: SkillsGapsViewProps) {
  const { analysis, activeTargetRoleId } = saved;
  const [subTab, setSubTab] = useState<'skills' | 'gaps'>('skills');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [gapStatusFilter, setGapStatusFilter] = useState<'all' | SkillGapStatus>('all');

  const activeRole =
    analysis.roleMatches.find((r) => r.id === activeTargetRoleId) ?? analysis.roleMatches[0];

  const categories = useMemo(() => {
    const unique = new Set<SkillCategory>(analysis.skills.map((s) => s.category));
    return ['All' as const, ...Array.from(unique)];
  }, [analysis.skills]);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    return analysis.skills
      .filter((s) => categoryFilter === 'All' || s.category === categoryFilter)
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.evidence.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.proficiency - a.proficiency);
  }, [analysis.skills, categoryFilter, query]);

  const filteredGaps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order: Record<SkillGapStatus, number> = { missing: 0, partial: 1, matched: 2 };
    return analysis.skillGaps
      .filter((g) => gapStatusFilter === 'all' || g.status === gapStatusFilter)
      .filter(
        (g) =>
          !q ||
          g.skill.toLowerCase().includes(q) ||
          g.whyItMatters.toLowerCase().includes(q) ||
          g.recommendedAction.toLowerCase().includes(q)
      )
      .sort((a, b) => order[a.status] - order[b.status]);
  }, [analysis.skillGaps, gapStatusFilter, query]);

  const matchedCount = analysis.skillGaps.filter((g) => g.status === 'matched').length;
  const partialCount = analysis.skillGaps.filter((g) => g.status === 'partial').length;
  const missingCount = analysis.skillGaps.filter((g) => g.status === 'missing').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-[30px] font-semibold tracking-tight text-[#0F172A]">
            Skills & Gap Analysis
          </h1>
          <p className="mt-1 text-[14.5px] text-[#475569]">
            Verified capabilities extracted from your resume compared against{' '}
            <span className="font-medium text-[#0F172A]">
              {activeRole?.title ?? 'your target role'}
            </span>
            .
          </p>
        </div>

        {/* Interactive segmented control */}
        <div className="inline-flex rounded-lg bg-[#E2E6EC]/70 p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('skills')}
            className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'skills'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Extracted Skills ({analysis.skills.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('gaps')}
            className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'gaps'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Gap Matrix ({missingCount + partialCount} open)
          </button>
        </div>
      </div>

      {/* Filter & search toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              subTab === 'skills'
                ? 'Search skills or resume evidence...'
                : 'Search missing or partial skills...'
            }
            className="w-full rounded-lg border border-[#CBD2DC] bg-white pl-9 pr-3 py-2 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        {subTab === 'skills' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-[#E2E6EC] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'missing', 'partial', 'matched'] as const).map((status) => {
              const label =
                status === 'all'
                  ? `All (${analysis.skillGaps.length})`
                  : status === 'missing'
                  ? `Missing (${missingCount})`
                  : status === 'partial'
                  ? `Partial (${partialCount})`
                  : `Matched (${matchedCount})`;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setGapStatusFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    gapStatusFilter === status
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white border border-[#E2E6EC] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <select
              aria-label="Target role for gap matrix"
              value={activeRole?.id ?? ''}
              onChange={(e) => onSelectTargetRole(e.target.value)}
              className="rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            >
              {analysis.roleMatches.map((r) => (
                <option key={r.id} value={r.id}>
                  Role: {r.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Gap readiness proportion bar */}
      {subTab === 'gaps' && analysis.skillGaps.length > 0 && (
        <div className="cl-card p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-3 text-[13px]">
            <span className="font-medium text-[#0F172A]">
              Target role readiness ({activeRole?.title ?? 'Selected role'})
            </span>
            <span className="font-mono text-[#475569] tabular-nums">
              {matchedCount} matched · {partialCount} partial · {missingCount} missing
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F1F4F8] gap-[2px]">
            {matchedCount > 0 && (
              <div
                style={{ width: `${(matchedCount / analysis.skillGaps.length) * 100}%` }}
                className="h-full bg-[#15803D] first:rounded-l-full last:rounded-r-full transition-all duration-300"
              />
            )}
            {partialCount > 0 && (
              <div
                style={{ width: `${(partialCount / analysis.skillGaps.length) * 100}%` }}
                className="h-full bg-[#B45309] first:rounded-l-full last:rounded-r-full transition-all duration-300"
              />
            )}
            {missingCount > 0 && (
              <div
                style={{ width: `${(missingCount / analysis.skillGaps.length) * 100}%` }}
                className="h-full bg-[#BE123C] first:rounded-l-full last:rounded-r-full transition-all duration-300"
              />
            )}
          </div>
        </div>
      )}

      {/* Main data table */}
      {subTab === 'skills' ? (
        <div className="cl-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-5">Skill</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Proficiency</th>
                  <th className="py-3 px-4">Context & Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-[13.5px]">
                {filteredSkills.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 px-5 text-center text-[#64748B]">
                      No extracted skills match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredSkills.map((skill) => (
                    <tr
                      key={`${skill.name}-${skill.category}`}
                      className="hover:bg-[#F7F8FA]/80 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-medium text-[#0F172A] whitespace-nowrap">
                        {skill.name}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {skill.category}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <span
                                key={lvl}
                                className={`h-2 w-4 rounded-xs ${
                                  lvl <= skill.proficiency ? 'bg-[#1D4ED8]' : 'bg-[#E2E6EC]'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[12px] text-[#475569] tabular-nums">
                            {skill.proficiency}/5
                          </span>
                          <span className="text-[12px] text-[#64748B]">
                            {PROFICIENCY_LABELS[skill.proficiency] ?? 'Applied'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] min-w-[260px]">
                        <div className="text-[#0F172A]">{skill.yearsOrContext}</div>
                        <div className="mt-0.5 text-[12.5px] text-[#64748B]">
                          “{skill.evidence}”
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="cl-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-5">Requirement</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4 text-right">Est. Hours</th>
                  <th className="py-3 px-5">Action Plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-[13.5px]">
                {filteredGaps.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-5 text-center text-[#64748B]">
                      No skill gap rows match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredGaps.map((gap) => (
                    <tr
                      key={gap.skill}
                      className="hover:bg-[#F7F8FA]/80 transition-colors"
                    >
                      <td className="py-3.5 px-5 align-top min-w-[170px]">
                        <div className="font-medium text-[#0F172A]">{gap.skill}</div>
                        <div className="mt-0.5 text-[12px] text-[#64748B]">
                          {gap.category}
                          <span aria-hidden="true"> · </span>
                          {gap.priority} priority
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        {gap.status === 'matched' ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#15803D]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Matched</span>
                          </span>
                        ) : gap.status === 'partial' ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B45309]">
                            <AlertTriangle className="h-4 w-4" />
                            <span>Partial</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#BE123C]">
                            <XCircle className="h-4 w-4" />
                            <span>Missing</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                        {gap.currentLevel}/5 → {gap.targetLevel}/5
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono text-[13px] text-[#0F172A] tabular-nums whitespace-nowrap">
                        {gap.estimatedHours > 0 ? `${gap.estimatedHours}h` : '—'}
                      </td>
                      <td className="py-3.5 px-5 align-top min-w-[280px]">
                        <div className="text-[#0F172A]">{gap.recommendedAction}</div>
                        <div className="mt-0.5 text-[12.5px] text-[#64748B]">
                          {gap.whyItMatters}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
