import type { SavedAnalysis } from '../types';

const STORAGE_KEY = 'careerlens_analyses_v1';
const ACTIVE_KEY = 'careerlens_active_id_v1';

export function loadSavedAnalyses(): SavedAnalysis[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAnalyses(items: SavedAnalysis[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 15)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveAnalysisId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveAnalysisId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_KEY);
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportRoadmapMarkdown(saved: SavedAnalysis): void {
  const { analysis, activeTargetRoleId, completedTaskIds } = saved;
  const targetRole =
    analysis.roleMatches.find((r) => r.id === activeTargetRoleId) ?? analysis.roleMatches[0];
  const completedSet = new Set(completedTaskIds);

  const lines: string[] = [
    `# CareerLens Career Plan — ${analysis.profile.name}`,
    `Generated: ${new Date(saved.createdAt).toLocaleDateString()}`,
    `Target Role: ${targetRole ? `${targetRole.title} (${targetRole.matchScore}% match)` : 'General'}`,
    '',
    `## Profile Summary`,
    analysis.profile.summary,
    '',
    `## Top Role Matches`,
    ...analysis.roleMatches.map(
      (r) => `- **${r.title}** (${r.matchScore}% match · ${r.salaryRange}) — ${r.rationale}`
    ),
    '',
    `## Skill Gaps (${targetRole?.title ?? 'Target Role'})`,
    ...analysis.skillGaps.map(
      (g) =>
        `- [${g.status.toUpperCase()} · ${g.priority} priority] **${g.skill}** (Current ${g.currentLevel}/5 → Target ${g.targetLevel}/5, ~${g.estimatedHours}h) — ${g.recommendedAction}`
    ),
    '',
    `## Personalized Learning Roadmap`,
  ];

  for (const phase of analysis.roadmap) {
    lines.push('', `### Phase ${phase.phaseNumber}: ${phase.title} (${phase.timeframe})`);
    lines.push(`Goal: ${phase.goal}`);
    lines.push(`Mini-Project: ${phase.miniProject}`);
    lines.push('');
    for (const task of phase.tasks) {
      const done = completedSet.has(task.id) ? 'x' : ' ';
      lines.push(
        `- [${done}] **${task.title}** (${task.resourceType} · ${task.estimatedHours}h) — ${task.details}`
      );
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = (analysis.profile.name || 'student')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `careerlens-roadmap-${safeName || 'plan'}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
