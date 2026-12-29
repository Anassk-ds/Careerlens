import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// MongoDB Atlas connection & schema (MERN persistence when MONGODB_URI is set)
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{4,80}$/;

const chatMessageSubSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const savedAnalysisSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    sourceLabel: { type: String, required: true, default: 'Resume' },
    resumeExcerpt: { type: String, default: '' },
    analysis: { type: mongoose.Schema.Types.Mixed, required: true },
    activeTargetRoleId: { type: String, default: '' },
    completedTaskIds: { type: [String], default: [] },
    chatHistory: { type: [chatMessageSubSchema], default: [] },
  },
  { timestamps: true }
);

const SavedAnalysisModel =
  mongoose.models.SavedAnalysis ||
  mongoose.model('SavedAnalysis', savedAnalysisSchema);

let mongoConnectPromise: Promise<boolean> | null = null;
let mongoLastStatus: 'unconfigured' | 'connected' | 'error' = 'unconfigured';

function hasMongoOperatorKey(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasMongoOperatorKey(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k.startsWith('$') || k.includes('.')) {
      return true;
    }
    if (hasMongoOperatorKey(v, depth + 1)) {
      return true;
    }
  }
  return false;
}

async function ensureMongoConnected(): Promise<'connected' | 'unconfigured' | 'error'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    mongoLastStatus = 'unconfigured';
    return 'unconfigured';
  }
  if (mongoose.connection.readyState === 1) {
    mongoLastStatus = 'connected';
    return 'connected';
  }
  if (!mongoConnectPromise) {
    mongoConnectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then(() => {
        mongoLastStatus = 'connected';
        console.log('MongoDB Atlas connected');
        return true;
      })
      .catch((err) => {
        mongoLastStatus = 'error';
        console.error(
          'MongoDB Atlas connection failed:',
          err instanceof Error ? err.message.slice(0, 200) : String(err)
        );
        return false;
      })
      .finally(() => {
        mongoConnectPromise = null;
      });
  }
  const ok = await mongoConnectPromise;
  return ok ? 'connected' : 'error';
}

function serializeMongoDoc(doc: Record<string, unknown>) {
  const createdAtRaw = doc.createdAt;
  const createdAt =
    createdAtRaw instanceof Date
      ? createdAtRaw.toISOString()
      : typeof createdAtRaw === 'string'
      ? createdAtRaw
      : new Date().toISOString();
  return {
    id: String(doc.clientId || ''),
    createdAt,
    sourceLabel: String(doc.sourceLabel || 'Resume'),
    resumeExcerpt: String(doc.resumeExcerpt || ''),
    analysis: doc.analysis,
    activeTargetRoleId: String(doc.activeTargetRoleId || ''),
    completedTaskIds: Array.isArray(doc.completedTaskIds) ? doc.completedTaskIds : [],
    chatHistory: Array.isArray(doc.chatHistory) ? doc.chatHistory : [],
  };
}

function sanitizeChatHistory(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is { id: string; role: 'user' | 'assistant'; content: string; timestamp: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        typeof (m as { id?: unknown }).id === 'string' &&
        ((m as { role?: unknown }).role === 'user' ||
          (m as { role?: unknown }).role === 'assistant') &&
        typeof (m as { content?: unknown }).content === 'string' &&
        typeof (m as { timestamp?: unknown }).timestamp === 'string'
    )
    .slice(-60)
    .map((m) => ({
      id: m.id.slice(0, 80),
      role: m.role,
      content: m.content.slice(0, 4000),
      timestamp: m.timestamp.slice(0, 64),
    }));
}

function sanitizeTaskIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80)
    .slice(0, 100);
}

// Lazy shared client factory so startup succeeds even before env secrets are populated
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

// Lightweight per-IP sliding window rate limiter for AI endpoints
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

function aiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests in a short window. Please wait a moment and try again.',
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  next();
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'Your AI service key is not configured yet. Please add or verify GEMINI_API_KEY in Settings > Secrets, then retry.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'The configured GEMINI_API_KEY was rejected or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'AI request quota was reached. Please wait briefly or select a higher-quota key in Settings > Secrets.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message: 'The selected AI model endpoint was not found. Please try again shortly.',
    };
  }
  console.error('CareerLens server error:', raw.slice(0, 400));
  return {
    status: 500,
    message: 'Unable to complete the AI analysis right now. Please try again in a moment.',
  };
}

function extractJsonObject(text: string | undefined): unknown {
  if (!text) {
    throw new Error('Empty response returned from AI model.');
  }
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch && fencedMatch[1]) {
      return JSON.parse(fencedMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Response could not be parsed as valid JSON.');
  }
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    profile: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        headline: { type: 'string' },
        education: { type: 'string' },
        experienceLevel: { type: 'string' },
        location: { type: 'string' },
        summary: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        improvementAreas: { type: 'array', items: { type: 'string' } },
        sampleBullets: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'name',
        'headline',
        'education',
        'experienceLevel',
        'location',
        'summary',
        'strengths',
        'improvementAreas',
        'sampleBullets',
      ],
    },
    skills: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'Languages',
              'Frameworks',
              'Data & ML',
              'Cloud & DevOps',
              'Databases & Tools',
              'Core & Soft Skills',
            ],
          },
          proficiency: { type: 'integer' },
          yearsOrContext: { type: 'string' },
          evidence: { type: 'string' },
        },
        required: ['name', 'category', 'proficiency', 'yearsOrContext', 'evidence'],
      },
    },
    competencies: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          axis: { type: 'string' },
          score: { type: 'integer' },
          note: { type: 'string' },
        },
        required: ['axis', 'score', 'note'],
      },
    },
    roleMatches: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          domain: { type: 'string' },
          seniority: { type: 'string' },
          matchScore: { type: 'integer' },
          salaryRange: { type: 'string' },
          demandOutlook: { type: 'string' },
          rationale: { type: 'string' },
          matchedSkills: { type: 'array', items: { type: 'string' } },
          missingSkills: { type: 'array', items: { type: 'string' } },
          recommendedNextStep: { type: 'string' },
        },
        required: [
          'id',
          'title',
          'domain',
          'seniority',
          'matchScore',
          'salaryRange',
          'demandOutlook',
          'rationale',
          'matchedSkills',
          'missingSkills',
          'recommendedNextStep',
        ],
      },
    },
    targetRoleId: { type: 'string' },
    skillGaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'Languages',
              'Frameworks',
              'Data & ML',
              'Cloud & DevOps',
              'Databases & Tools',
              'Core & Soft Skills',
            ],
          },
          status: { type: 'string', enum: ['matched', 'partial', 'missing'] },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          currentLevel: { type: 'integer' },
          targetLevel: { type: 'integer' },
          estimatedHours: { type: 'integer' },
          whyItMatters: { type: 'string' },
          recommendedAction: { type: 'string' },
        },
        required: [
          'skill',
          'category',
          'status',
          'priority',
          'currentLevel',
          'targetLevel',
          'estimatedHours',
          'whyItMatters',
          'recommendedAction',
        ],
      },
    },
    roadmap: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          phaseNumber: { type: 'integer' },
          title: { type: 'string' },
          timeframe: { type: 'string' },
          goal: { type: 'string' },
          miniProject: { type: 'string' },
          skillsTargeted: { type: 'array', items: { type: 'string' } },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                resourceType: { type: 'string' },
                estimatedHours: { type: 'integer' },
                details: { type: 'string' },
              },
              required: ['id', 'title', 'resourceType', 'estimatedHours', 'details'],
            },
          },
        },
        required: [
          'id',
          'phaseNumber',
          'title',
          'timeframe',
          'goal',
          'miniProject',
          'skillsTargeted',
          'tasks',
        ],
      },
    },
  },
  required: [
    'profile',
    'skills',
    'competencies',
    'roleMatches',
    'targetRoleId',
    'skillGaps',
    'roadmap',
  ],
};

const ROADMAP_SCHEMA = {
  type: 'object',
  properties: {
    skillGaps: ANALYSIS_SCHEMA.properties.skillGaps,
    roadmap: ANALYSIS_SCHEMA.properties.roadmap,
  },
  required: ['skillGaps', 'roadmap'],
};

const BULLET_SCHEMA = {
  type: 'object',
  properties: {
    original: { type: 'string' },
    rewritten: { type: 'string' },
    keyImprovements: { type: 'array', items: { type: 'string' } },
    addedKeywords: { type: 'array', items: { type: 'string' } },
    impactNote: { type: 'string' },
  },
  required: ['original', 'rewritten', 'keyImprovements', 'addedKeywords', 'impactNote'],
};

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'text/plain', 'text/markdown']);

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    const database = process.env.MONGODB_URI?.trim()
      ? mongoose.connection.readyState === 1
        ? 'connected'
        : mongoLastStatus
      : 'unconfigured';
    res.json({
      ok: true,
      hasKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      database,
    });
  });

  // MongoDB Atlas CRUD endpoints for saved CareerLens analyses
  app.get('/api/analyses', async (_req: Request, res: Response) => {
    const status = await ensureMongoConnected();
    if (status === 'unconfigured') {
      res.json({ storage: 'local', items: [] });
      return;
    }
    if (status === 'error') {
      res.status(503).json({
        storage: 'local',
        error: 'Unable to reach MongoDB Atlas right now. Using local browser storage.',
        items: [],
      });
      return;
    }
    try {
      const docs = await SavedAnalysisModel.find({})
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      res.json({
        storage: 'mongodb',
        items: docs.map((d) => serializeMongoDoc(d as unknown as Record<string, unknown>)),
      });
    } catch (err) {
      console.error('MongoDB read error:', err instanceof Error ? err.message.slice(0, 200) : err);
      res.status(500).json({ error: 'Could not load saved analyses from MongoDB Atlas.' });
    }
  });

  app.post('/api/analyses', async (req: Request, res: Response) => {
    const status = await ensureMongoConnected();
    if (status !== 'connected') {
      res.status(status === 'unconfigured' ? 200 : 503).json({ saved: false, storage: 'local' });
      return;
    }
    try {
      const body = req.body as Record<string, unknown>;
      const clientId = typeof body.id === 'string' ? body.id.trim() : '';
      if (!SAFE_ID_PATTERN.test(clientId)) {
        res.status(400).json({ error: 'Invalid analysis identifier.' });
        return;
      }
      if (!body.analysis || typeof body.analysis !== 'object' || hasMongoOperatorKey(body.analysis)) {
        res.status(400).json({ error: 'Invalid analysis payload.' });
        return;
      }

      const sourceLabel =
        typeof body.sourceLabel === 'string' ? body.sourceLabel.trim().slice(0, 120) : 'Resume';
      const resumeExcerpt =
        typeof body.resumeExcerpt === 'string' ? body.resumeExcerpt.slice(0, 400) : '';
      const activeTargetRoleId =
        typeof body.activeTargetRoleId === 'string' ? body.activeTargetRoleId.slice(0, 100) : '';
      const completedTaskIds = sanitizeTaskIds(body.completedTaskIds);
      const chatHistory = sanitizeChatHistory(body.chatHistory);

      const savedDoc = await SavedAnalysisModel.findOneAndUpdate(
        { clientId },
        {
          $set: {
            sourceLabel,
            resumeExcerpt,
            analysis: body.analysis,
            activeTargetRoleId,
            completedTaskIds,
            chatHistory,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      res.status(201).json({
        saved: true,
        storage: 'mongodb',
        item: serializeMongoDoc(savedDoc as unknown as Record<string, unknown>),
      });
    } catch (err) {
      console.error('MongoDB write error:', err instanceof Error ? err.message.slice(0, 200) : err);
      res.status(500).json({ error: 'Could not save analysis to MongoDB Atlas.' });
    }
  });

  app.patch('/api/analyses/:id', async (req: Request, res: Response) => {
    const status = await ensureMongoConnected();
    if (status !== 'connected') {
      res.status(status === 'unconfigured' ? 200 : 503).json({ saved: false, storage: 'local' });
      return;
    }
    try {
      const clientId = String(req.params.id || '').trim();
      if (!SAFE_ID_PATTERN.test(clientId)) {
        res.status(400).json({ error: 'Invalid analysis identifier.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const updates: Record<string, unknown> = {};

      if (typeof body.activeTargetRoleId === 'string') {
        updates.activeTargetRoleId = body.activeTargetRoleId.slice(0, 100);
      }
      if (body.completedTaskIds !== undefined) {
        updates.completedTaskIds = sanitizeTaskIds(body.completedTaskIds);
      }
      if (body.chatHistory !== undefined) {
        updates.chatHistory = sanitizeChatHistory(body.chatHistory);
      }
      if (body.analysis !== undefined) {
        if (typeof body.analysis !== 'object' || body.analysis === null || hasMongoOperatorKey(body.analysis)) {
          res.status(400).json({ error: 'Invalid analysis update payload.' });
          return;
        }
        updates.analysis = body.analysis;
      }

      if (Object.keys(updates).length === 0) {
        res.status(400).json({ error: 'No valid fields provided to update.' });
        return;
      }

      const updated = await SavedAnalysisModel.findOneAndUpdate(
        { clientId },
        { $set: updates },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ error: 'Analysis not found in MongoDB Atlas.' });
        return;
      }

      res.json({
        saved: true,
        storage: 'mongodb',
        item: serializeMongoDoc(updated as unknown as Record<string, unknown>),
      });
    } catch (err) {
      console.error('MongoDB update error:', err instanceof Error ? err.message.slice(0, 200) : err);
      res.status(500).json({ error: 'Could not update analysis in MongoDB Atlas.' });
    }
  });

  app.delete('/api/analyses/:id', async (req: Request, res: Response) => {
    const status = await ensureMongoConnected();
    if (status !== 'connected') {
      res.status(status === 'unconfigured' ? 200 : 503).json({ deleted: false, storage: 'local' });
      return;
    }
    try {
      const clientId = String(req.params.id || '').trim();
      if (!SAFE_ID_PATTERN.test(clientId)) {
        res.status(400).json({ error: 'Invalid analysis identifier.' });
        return;
      }
      await SavedAnalysisModel.deleteOne({ clientId });
      res.json({ deleted: true, storage: 'mongodb' });
    } catch (err) {
      console.error('MongoDB delete error:', err instanceof Error ? err.message.slice(0, 200) : err);
      res.status(500).json({ error: 'Could not delete analysis from MongoDB Atlas.' });
    }
  });

  // Analyze uploaded PDF or pasted student resume
  app.post('/api/analyze', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const resumeText = typeof body.resumeText === 'string' ? body.resumeText.trim() : '';
      const targetRoleHint =
        typeof body.targetRoleHint === 'string' ? body.targetRoleHint.trim().slice(0, 120) : '';
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      const fileMimeType = typeof body.fileMimeType === 'string' ? body.fileMimeType.trim() : '';

      if (!resumeText && !fileBase64) {
        res.status(400).json({
          error: 'Please upload a PDF/text resume or paste your resume text before analyzing.',
        });
        return;
      }

      if (resumeText.length > 60_000) {
        res.status(400).json({ error: 'Resume text exceeds the 60,000 character limit.' });
        return;
      }

      if (fileBase64) {
        if (!ALLOWED_MIME_TYPES.has(fileMimeType)) {
          res.status(400).json({
            error: 'Unsupported file format. Please upload a PDF, TXT, or Markdown resume.',
          });
          return;
        }
        // ~6MB binary ceiling -> ~8MB base64 ceiling
        if (fileBase64.length > 8_200_000) {
          res.status(400).json({ error: 'Uploaded file is too large. Please keep files under 6 MB.' });
          return;
        }
      }

      const ai = getAiClient();

      const systemInstruction = `You are CareerLens, an expert AI career guidance analyst, technical recruiter, and curriculum designer specializing in university students and early-career professionals.
Analyze the provided resume honestly and thoroughly based strictly on what appears in the document. Do not fabricate employers, degrees, GPAs, or skills that are not evidenced.

Requirements:
1. profile: Extract candidate name (or "Student Candidate" if omitted), crisp 1-line headline, education, experience level (e.g. "Student · 1 Internship"), location, 2-3 sentence honest summary, 3-4 strengths, 3-4 concrete improvement areas, and 3-5 verbatim resume bullet points that could be strengthened (from Experience/Projects).
2. skills: Extract 12-20 concrete skills actually evidenced in the resume. Categorize strictly into the allowed enum values. Assign realistic proficiency integers 1-5 (1=exposure/coursework, 2=academic project, 3=internship/solid project, 4=production fluency, 5=deep mastery). Include a short verbatim evidence excerpt and context.
3. competencies: Produce exactly 6 competency axes tailored to the candidate's domain (e.g., "Software Engineering", "Data & Analytics", "Systems & Cloud", "Applied ML / NLP", "Product & UX", "Delivery & Collaboration"), with realistic 0-100 integer scores grounded in the resume.
4. roleMatches: Recommend exactly 5 distinct, realistic entry-level / early-career job roles ranked highest to lowest matchScore (0-100). Provide concise id slugs (e.g., "fullstack-engineer"), realistic US early-career salaryRange strings (e.g., "$78k – $102k"), demandOutlook (e.g., "Strong growth"), rationale tied directly to their resume, matchedSkills, missingSkills, and 1 actionable recommendedNextStep. If the user provided a targetRoleHint, ensure it is thoughtfully evaluated among the 5 roles if relevant.
5. targetRoleId: Must match the id of the best-fit primary role (usually roleMatches[0].id).
6. skillGaps: Produce 8-12 structured skill gap rows evaluating the candidate against the targetRoleId role — include a realistic mix of "matched", "partial", and "missing" statuses with Priority ("High" | "Medium" | "Low"), currentLevel (0-5), targetLevel (1-5), realistic estimatedHours (0 for matched, 6-35 for partial/missing), whyItMatters, and recommendedAction.
7. roadmap: Produce exactly 4 progressive learning phases (Phase 1 to Phase 4, e.g. Weeks 1-2, Weeks 3-5, Weeks 6-8, Weeks 9-12) tailored specifically to bridge the candidate's gaps toward targetRoleId. Each phase needs a unique id, miniProject idea, skillsTargeted, and 3-4 concrete tasks with unique task ids (e.g., "p1-t1"), resourceType (e.g., "Documentation", "Hands-on Lab", "Portfolio Build", "Practice Set", "System Design"), estimatedHours, and crisp actionable details. Keep language grounded, encouraging, and practical.`;

      const userPromptParts: Array<
        | { type: 'text'; text: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      if (fileBase64 && fileMimeType === 'application/pdf') {
        userPromptParts.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: fileBase64,
        });
      }

      let textInstruction = 'Analyze this student resume and return the complete CareerLens JSON payload.';
      if (targetRoleHint) {
        textInstruction += `\nPreferred target role interest from student: "${targetRoleHint}".`;
      }
      if (resumeText) {
        textInstruction += `\n\nRESUME CONTENT:\n${resumeText}`;
      }
      userPromptParts.push({ type: 'text', text: textInstruction });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userPromptParts,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
      });

      const parsed = extractJsonObject(interaction.output_text) as Record<string, unknown>;
      res.json({ analysis: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Regenerate skill gap matrix & 4-phase roadmap when target role changes
  app.post('/api/roadmap', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const targetRole = typeof body.targetRole === 'string' ? body.targetRole.trim().slice(0, 120) : '';
      const roleRationale =
        typeof body.roleRationale === 'string' ? body.roleRationale.trim().slice(0, 800) : '';
      const experienceLevel =
        typeof body.experienceLevel === 'string' ? body.experienceLevel.trim().slice(0, 120) : 'Student';
      const currentSkills = Array.isArray(body.currentSkills)
        ? body.currentSkills.filter((s): s is string => typeof s === 'string').slice(0, 40)
        : [];
      const missingSkills = Array.isArray(body.missingSkills)
        ? body.missingSkills.filter((s): s is string => typeof s === 'string').slice(0, 25)
        : [];

      if (!targetRole) {
        res.status(400).json({ error: 'A target role title is required.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are CareerLens, a technical career curriculum architect. Given a student's target role, current skills, and known missing skills, produce:
1. skillGaps: 8-12 structured rows evaluating current vs target proficiency for "${targetRole}" with a realistic mix of "matched", "partial", and "missing" statuses.
2. roadmap: Exactly 4 progressive phases (Weeks 1-2, Weeks 3-5, Weeks 6-8, Weeks 9-12) tailored tightly to "${targetRole}". Each phase must contain 3-4 actionable tasks with unique IDs ("p1-t1", etc.), realistic estimatedHours, resourceType, and a portfolio-worthy miniProject. Be specific and practical.`,
        input: `Target Role: ${targetRole}
Experience Level: ${experienceLevel}
Role Fit Context: ${roleRationale || 'Early-career transition'}
Candidate Current Skills: ${currentSkills.join(', ') || 'None specified'}
Known Missing Skills: ${missingSkills.join(', ') || 'Evaluate based on standard early-career expectations'}`,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ROADMAP_SCHEMA,
        },
      });

      const parsed = extractJsonObject(interaction.output_text) as Record<string, unknown>;
      res.json(parsed);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Rewrite a single resume bullet point for ATS clarity & quantified impact
  app.post('/api/optimize-bullet', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const bullet = typeof body.bullet === 'string' ? body.bullet.trim().slice(0, 600) : '';
      const targetRole =
        typeof body.targetRole === 'string' ? body.targetRole.trim().slice(0, 120) : 'Software Engineer';
      const missingSkills = Array.isArray(body.missingSkills)
        ? body.missingSkills.filter((s): s is string => typeof s === 'string').slice(0, 15)
        : [];

      if (bullet.length < 10) {
        res.status(400).json({ error: 'Please provide a full resume bullet point (at least 10 characters).' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are an expert technical resume editor helping university students. Rewrite the given resume bullet into one crisp, truthful, action-oriented, ATS-friendly sentence tailored toward "${targetRole}". Do NOT invent fake numbers—if a metric would strengthen it, wrap a clearly marked bracket placeholder like [X%] or [N users] so the student fills in their real figure. Explain 2-3 key improvements and list naturally incorporated role keywords.`,
        input: `Original bullet: "${bullet}"
Target role: ${targetRole}
Target role priority skills to keep in mind (only weave in if truthful to the bullet): ${missingSkills.join(', ')}`,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BULLET_SCHEMA,
        },
      });

      const parsed = extractJsonObject(interaction.output_text);
      res.json({ result: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Grounded conversational CareerLens Advisor
  app.post('/api/chat', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const messages = rawMessages
        .filter(
          (m): m is { role: 'user' | 'assistant'; content: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as { role?: unknown }).role === 'user' ||
              (m as { role?: unknown }).role === 'assistant') &&
            typeof (m as { content?: unknown }).content === 'string'
        )
        .slice(-16)
        .map((m) => ({
          role: m.role,
          content: m.content.trim().slice(0, 2000),
        }))
        .filter((m) => m.content.length > 0);

      if (messages.length === 0) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      const ctx = (body.context && typeof body.context === 'object'
        ? body.context
        : {}) as Record<string, unknown>;
      const candidateName = typeof ctx.name === 'string' ? ctx.name.slice(0, 80) : 'the student';
      const targetRole =
        typeof ctx.targetRole === 'string' ? ctx.targetRole.slice(0, 120) : 'early-career tech role';
      const summary = typeof ctx.summary === 'string' ? ctx.summary.slice(0, 1200) : '';
      const matchedSkills = Array.isArray(ctx.matchedSkills)
        ? ctx.matchedSkills.filter((s): s is string => typeof s === 'string').slice(0, 25)
        : [];
      const missingSkills = Array.isArray(ctx.missingSkills)
        ? ctx.missingSkills.filter((s): s is string => typeof s === 'string').slice(0, 20)
        : [];

      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Student' : 'Advisor'}: ${m.content}`)
        .join('\n\n');

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are the CareerLens Career Advisor speaking directly with ${candidateName}, who is targeting "${targetRole}".
Ground every answer in their real profile:
- Profile Summary: ${summary || 'Early-career candidate exploring roles.'}
- Matched Skills: ${matchedSkills.join(', ') || 'Not yet listed'}
- Priority Skill Gaps: ${missingSkills.join(', ') || 'None specified'}

Communication style:
- Concise, practical, encouraging, and structured with clean plain paragraphs or short hyphen bullets (avoid heavy markdown headers or emojis).
- Give concrete examples, interview questions, portfolio project scopes, or weekly study plans tailored directly to their skills and gaps.
- Keep responses focused (roughly 120–260 words unless asked for a detailed plan).`,
        input: `Conversation so far:\n${transcript}\n\nRespond as Advisor to the latest Student message.`,
        store: false,
        generation_config: { thinking_level: 'low' },
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The advisor returned an empty reply. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Unknown API route safeguard
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      app.get('*', (_req: Request, res: Response) => {
        res.status(500).send('Production build not found. Run npm run build first.');
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Attempt initial MongoDB Atlas connection if MONGODB_URI is configured
  void ensureMongoConnected();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerLens server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerLens server:', err);
  process.exit(1);
});
