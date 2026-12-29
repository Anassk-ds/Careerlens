import type { CompetencyAxis, ExtractedSkill, RoleMatch, SkillCategory } from '../types';

const CATEGORY_COLORS: Record<SkillCategory, string> = {
  Languages: '#1D4ED8',
  Frameworks: '#0F766E',
  'Data & ML': '#4338CA',
  'Cloud & DevOps': '#B45309',
  'Databases & Tools': '#475569',
  'Core & Soft Skills': '#64748B',
};

export function SkillRadarChart({ competencies }: { competencies: CompetencyAxis[] }) {
  const axes = competencies.slice(0, 6);
  if (axes.length < 3) {
    return (
      <p className="text-sm text-[#64748B]">
        Not enough competency dimensions to render profile geometry.
      </p>
    );
  }

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 96;
  const levels = [0.25, 0.5, 0.75, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxRadius * ratio,
      y: cy + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const dataPolygon = axes
    .map((item, i) => {
      const clamped = Math.max(0.08, Math.min(1, item.score / 100));
      const p = getPoint(i, clamped);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-[268px] w-full max-w-[320px]"
        role="img"
        aria-label="Competency radar chart"
      >
        {/* Concentric grid rings */}
        {levels.map((lvl) => {
          const pts = axes
            .map((_, i) => {
              const p = getPoint(i, lvl);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill="none"
              stroke="#E2E6EC"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis spokes */}
        {axes.map((_, i) => {
          const p = getPoint(i, 1);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke="#E2E6EC"
              strokeWidth="1"
            />
          );
        })}

        {/* Filled competency polygon */}
        <polygon
          points={dataPolygon}
          fill="rgba(29, 78, 216, 0.14)"
          stroke="#1D4ED8"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {axes.map((item, i) => {
          const clamped = Math.max(0.08, Math.min(1, item.score / 100));
          const p = getPoint(i, clamped);
          return (
            <circle
              key={item.axis}
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="#FFFFFF"
              stroke="#1D4ED8"
              strokeWidth="2"
            />
          );
        })}

        {/* Axis labels */}
        {axes.map((item, i) => {
          const labelPoint = getPoint(i, 1.28);
          const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
          const cos = Math.cos(angle);
          const textAnchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
          const words = item.axis.split(' ');
          const line1 = words.length > 2 ? words.slice(0, 2).join(' ') : item.axis;
          const line2 = words.length > 2 ? words.slice(2).join(' ') : '';
          return (
            <text
              key={`lbl-${item.axis}`}
              x={labelPoint.x}
              y={labelPoint.y - (line2 ? 4 : 0)}
              textAnchor={textAnchor}
              dominantBaseline="middle"
              className="fill-[#334155] text-[10.5px] font-medium"
            >
              <tspan x={labelPoint.x}>{line1}</tspan>
              {line2 && (
                <tspan x={labelPoint.x} dy="13">
                  {line2}
                </tspan>
              )}
              <tspan
                x={labelPoint.x}
                dy="13"
                className="fill-[#64748B] font-mono text-[10px]"
              >
                {item.score}%
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function RoleMatchBarChart({
  roles,
  activeRoleId,
  onSelectRole,
}: {
  roles: RoleMatch[];
  activeRoleId: string;
  onSelectRole: (id: string) => void;
}) {
  return (
    <div className="space-y-3.5">
      {roles.map((role) => {
        const isActive = role.id === activeRoleId;
        return (
          <button
            key={role.id}
            type="button"
            onClick={() => onSelectRole(role.id)}
            className={`group block w-full rounded-lg p-2.5 text-left transition-colors ${
              isActive ? 'bg-[#EFF4FF]' : 'hover:bg-[#F7F8FA]'
            }`}
          >
            <div className="flex items-baseline justify-between gap-4 mb-1.5">
              <div className="min-w-0">
                <span
                  className={`block truncate text-[14px] font-medium ${
                    isActive ? 'text-[#1D4ED8]' : 'text-[#0F172A] group-hover:text-[#1D4ED8]'
                  }`}
                >
                  {role.title}
                </span>
                <span className="text-[12px] text-[#64748B]">
                  {role.domain}
                  <span aria-hidden="true"> · </span>
                  {role.salaryRange}
                </span>
              </div>
              <span
                className={`font-mono text-[13px] font-medium tabular-nums shrink-0 ${
                  isActive ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                }`}
              >
                {role.matchScore}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E6EC]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isActive ? 'bg-[#1D4ED8]' : 'bg-[#64748B] group-hover:bg-[#334155]'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, role.matchScore))}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function SkillDistributionBar({ skills }: { skills: ExtractedSkill[] }) {
  const counts = new Map<SkillCategory, number>();
  for (const s of skills) {
    counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
  }
  const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const total = skills.length || 1;

  return (
    <div className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F1F4F8] gap-[2px]">
        {entries.map(([category, count]) => (
          <div
            key={category}
            title={`${category}: ${count}`}
            style={{
              width: `${(count / total) * 100}%`,
              backgroundColor: CATEGORY_COLORS[category] || '#475569',
            }}
            className="h-full first:rounded-l-full last:rounded-r-full"
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-[#475569]">
        {entries.map(([category, count]) => (
          <span key={category} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-2 w-2 rounded-xs shrink-0"
              style={{ backgroundColor: CATEGORY_COLORS[category] || '#475569' }}
              aria-hidden="true"
            />
            <span>{category}</span>
            <span className="font-mono text-[#64748B] tabular-nums">{count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
