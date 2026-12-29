export type SkillCategory =
  | 'Languages'
  | 'Frameworks'
  | 'Data & ML'
  | 'Cloud & DevOps'
  | 'Databases & Tools'
  | 'Core & Soft Skills';

export type SkillGapStatus = 'matched' | 'partial' | 'missing';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface StudentProfile {
  name: string;
  headline: string;
  education: string;
  experienceLevel: string;
  location: string;
  summary: string;
  strengths: string[];
  improvementAreas: string[];
  sampleBullets: string[];
}

export interface ExtractedSkill {
  name: string;
  category: SkillCategory;
  proficiency: number; // 1 to 5
  yearsOrContext: string;
  evidence: string;
}

export interface CompetencyAxis {
  axis: string;
  score: number; // 0 to 100
  note: string;
}

export interface RoleMatch {
  id: string;
  title: string;
  domain: string;
  seniority: string;
  matchScore: number; // 0 to 100
  salaryRange: string;
  demandOutlook: string;
  rationale: string;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedNextStep: string;
}

export interface SkillGapItem {
  skill: string;
  category: SkillCategory;
  status: SkillGapStatus;
  priority: PriorityLevel;
  currentLevel: number; // 0 to 5
  targetLevel: number; // 1 to 5
  estimatedHours: number;
  whyItMatters: string;
  recommendedAction: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  resourceType: string;
  estimatedHours: number;
  details: string;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  timeframe: string;
  goal: string;
  miniProject: string;
  skillsTargeted: string[];
  tasks: RoadmapTask[];
}

export interface CareerAnalysis {
  profile: StudentProfile;
  skills: ExtractedSkill[];
  competencies: CompetencyAxis[];
  roleMatches: RoleMatch[];
  targetRoleId: string;
  skillGaps: SkillGapItem[];
  roadmap: RoadmapPhase[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface SavedAnalysis {
  id: string;
  createdAt: string;
  sourceLabel: string;
  resumeExcerpt: string;
  analysis: CareerAnalysis;
  activeTargetRoleId: string;
  completedTaskIds: string[];
  chatHistory: ChatMessage[];
}

export interface BulletRewriteResult {
  original: string;
  rewritten: string;
  keyImprovements: string[];
  addedKeywords: string[];
  impactNote: string;
}

export type AppView =
  | 'overview'
  | 'studio'
  | 'skills'
  | 'roles'
  | 'roadmap'
  | 'coach';
