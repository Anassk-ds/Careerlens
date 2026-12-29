import { useState, useRef } from 'react';
import { Upload, FileText, X, Loader2, ArrowRight, Check, Copy } from 'lucide-react';
import { SAMPLE_RESUMES } from '../data/samples';
import type { BulletRewriteResult, SavedAnalysis } from '../types';

const HERO_IMG = '/src/assets/images/hero_career_workspace_1798532589700.jpg';

interface AnalyzePayload {
  resumeText: string;
  targetRoleHint: string;
  fileBase64?: string;
  fileMimeType?: string;
  fileName?: string;
}

interface ResumeStudioViewProps {
  activeAnalysis: SavedAnalysis | null;
  isAnalyzing: boolean;
  analyzeStage: string;
  analyzeError: string | null;
  onAnalyze: (payload: AnalyzePayload) => Promise<void>;
  onOptimizeBullet: (bullet: string) => Promise<BulletRewriteResult>;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function ResumeStudioView({
  activeAnalysis,
  isAnalyzing,
  analyzeStage,
  analyzeError,
  onAnalyze,
  onOptimizeBullet,
}: ResumeStudioViewProps) {
  const [resumeText, setResumeText] = useState('');
  const [targetRoleHint, setTargetRoleHint] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    mimeType: string;
    base64?: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Bullet optimizer state
  const [bulletInput, setBulletInput] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [bulletResult, setBulletResult] = useState<BulletRewriteResult | null>(null);
  const [bulletError, setBulletError] = useState<string | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeRole = activeAnalysis
    ? activeAnalysis.analysis.roleMatches.find(
        (r) => r.id === activeAnalysis.activeTargetRoleId
      ) ?? activeAnalysis.analysis.roleMatches[0]
    : null;

  const processFile = (file: File) => {
    setFileError(null);
    if (file.size > MAX_FILE_BYTES) {
      setFileError('File exceeds 5 MB limit. Please upload a smaller PDF or text file.');
      return;
    }

    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isText =
      file.type === 'text/plain' ||
      file.type === 'text/markdown' ||
      lower.endsWith('.txt') ||
      lower.endsWith('.md');

    if (!isPdf && !isText) {
      setFileError('Please upload a PDF (.pdf), plain text (.txt), or Markdown (.md) resume.');
      return;
    }

    if (isText) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setResumeText(text);
        setSelectedFile({
          name: file.name,
          size: file.size,
          mimeType: lower.endsWith('.md') ? 'text/markdown' : 'text/plain',
        });
      };
      reader.onerror = () => setFileError('Could not read text file. Please paste it manually.');
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setSelectedFile({
        name: file.name,
        size: file.size,
        mimeType: 'application/pdf',
        base64,
      });
    };
    reader.onerror = () => setFileError('Could not read PDF file. Please try another file.');
    reader.readAsDataURL(file);
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_RESUMES.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedFile(null);
    setFileError(null);
    setResumeText(sample.content);
    setTargetRoleHint(sample.roleHint);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim() && !selectedFile?.base64) {
      setFileError('Upload a PDF/text file or paste your resume content to begin analysis.');
      return;
    }
    setFileError(null);
    await onAnalyze({
      resumeText,
      targetRoleHint,
      fileBase64: selectedFile?.base64,
      fileMimeType: selectedFile?.mimeType,
      fileName: selectedFile?.name,
    });
  };

  const handleRewriteSubmit = async (textOverride?: string) => {
    const targetText = (textOverride ?? bulletInput).trim();
    if (targetText.length < 10) {
      setBulletError('Enter a resume bullet point with at least 10 characters.');
      return;
    }
    setBulletInput(targetText);
    setBulletError(null);
    setBulletResult(null);
    setIsOptimizing(true);
    try {
      const result = await onOptimizeBullet(targetText);
      setBulletResult(result);
    } catch (err) {
      setBulletError(err instanceof Error ? err.message : 'Unable to rewrite bullet point.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleCopyRewrite = () => {
    if (!bulletResult) return;
    navigator.clipboard?.writeText(bulletResult.rewritten);
    setCopiedRewrite(true);
    window.setTimeout(() => setCopiedRewrite(false), 1800);
  };

  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-8">
      {/* Bold Dark Editorial Split Hero Banner */}
      <section className="cl-hero-dark overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-8 sm:p-11 flex flex-col justify-center">
          <p className="text-[13px] font-medium tracking-wide text-[#93C5FD]">
            Resume Intelligence & Career Planning
          </p>
          <h1 className="mt-2.5 font-display text-[34px] sm:text-[42px] font-semibold leading-[1.08] tracking-tight text-white">
            Turn your student resume into a clear career roadmap.
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-[#CBD5E1]">
            Upload a PDF or paste your resume below. CareerLens extracts verified skills, ranks
            realistic early-career roles, surfaces skill gaps, and builds a week-by-week learning
            plan tailored to your background.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-[#93C5FD]">
            <span>Skill Extraction</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>Role Matching</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>Gap Analysis</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>Actionable Roadmap</span>
          </div>
        </div>
        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#0F172A]">
          <img
            src={HERO_IMG}
            alt="Minimalist sunlit student engineering desk with laptop and open notebook"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B1220]/85 via-[#0B1220]/35 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 px-6 py-4 text-white">
            <div className="text-[12px] text-[#CBD5E1]">Designed for students & graduates</div>
            <div className="font-display text-[15px] font-medium text-white">
              Evidence-based skill & role mapping
            </div>
          </div>
        </div>
      </section>

      {/* Main Analyzer Form */}
      <form
        onSubmit={handleSubmit}
        className="cl-card p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E2E6EC] pb-5">
          <div>
            <h2 className="font-display text-[20px] font-semibold text-[#0F172A]">
              Analyze a Resume
            </h2>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              Drop a PDF/text file or paste plain text. Or try a sample student resume to explore.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_RESUMES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample.id)}
                disabled={isAnalyzing}
                className="rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-[13px] font-medium text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                Load {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* File Dropzone */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
              e.target.value = '';
            }}
          />
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) processFile(file);
            }}
            className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-lg border border-dashed px-5 py-4 transition-colors ${
              isDragging
                ? 'border-[#1D4ED8] bg-[#EFF4FF]'
                : 'border-[#CBD2DC] bg-[#F7F8FA] hover:border-[#94A3B8]'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white border border-[#E2E6EC] text-[#475569]">
                {selectedFile ? (
                  <FileText className="h-5 w-5 text-[#1D4ED8]" />
                ) : (
                  <Upload className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                {selectedFile ? (
                  <>
                    <div className="truncate text-[14px] font-medium text-[#0F172A]">
                      {selectedFile.name}
                    </div>
                    <div className="text-[12px] text-[#64748B] tabular-nums">
                      {(selectedFile.size / 1024).toFixed(0)} KB · Ready to analyze
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[14px] font-medium text-[#0F172A]">
                      Upload resume file
                    </div>
                    <div className="text-[12px] text-[#64748B]">
                      PDF, TXT, or Markdown up to 5 MB
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {selectedFile && (
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-white hover:text-[#BE123C] transition-colors"
                  aria-label="Remove uploaded file"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-[#F1F4F8] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {selectedFile ? 'Replace File' : 'Choose File'}
              </button>
            </div>
          </div>
        </div>

        {/* Paste Textarea */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label
              htmlFor="resume-text-input"
              className="text-[13px] font-medium text-[#0F172A]"
            >
              Or paste resume text
            </label>
            <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
              {wordCount} words
            </span>
          </div>
          <textarea
            id="resume-text-input"
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste education, technical skills, internships, projects, and leadership experience here..."
            rows={9}
            disabled={isAnalyzing}
            className="w-full rounded-lg border border-[#CBD2DC] bg-white px-4 py-3 text-[14px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 disabled:bg-[#F7F8FA]"
          />
        </div>

        {/* Optional Target Role + Submit */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 pt-1">
          <div className="flex-1">
            <label
              htmlFor="target-role-hint"
              className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
            >
              Target role focus <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="target-role-hint"
              type="text"
              value={targetRoleHint}
              onChange={(e) => setTargetRoleHint(e.target.value)}
              placeholder="e.g., Full-Stack Engineer, Junior Data Scientist, Cloud Engineer"
              disabled={isAnalyzing}
              className="w-full rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>
          <button
            type="submit"
            disabled={isAnalyzing}
            className="cl-btn-primary inline-flex h-[44px] items-center justify-center gap-2 rounded-xl px-7 text-[14px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <span>Analyze Resume</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {isAnalyzing && (
          <div className="rounded-lg bg-[#EFF4FF] px-4 py-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 text-[13px] font-medium text-[#1D4ED8]">
              <span>{analyzeStage || 'Parsing resume structure and extracting skills...'}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DBEAFE]">
              <div className="h-full w-1/2 rounded-full bg-[#1D4ED8] animate-progress-sweep" />
            </div>
          </div>
        )}

        {(fileError || analyzeError) && (
          <div
            role="alert"
            className="rounded-lg bg-[#FFF1F2] px-4 py-3 text-[13px] text-[#BE123C]"
          >
            {fileError || analyzeError}
          </div>
        )}
      </form>

      {/* Clean 3-column architectural overview strip when no resume is loaded yet */}
      {!activeAnalysis && (
        <section className="cl-card grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DCE3EC]">
          <div className="p-6 sm:p-7">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1220] font-mono text-[12px] font-medium text-white tabular-nums">
              01
            </span>
            <h3 className="mt-4 font-display text-[18px] font-semibold text-[#0B1220]">
              Structured Skill Extraction
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
              Reads PDF or pasted resumes to surface languages, frameworks, data tools, and
              soft skills with verbatim evidence excerpts.
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] font-mono text-[12px] font-medium text-white tabular-nums">
              02
            </span>
            <h3 className="mt-4 font-display text-[18px] font-semibold text-[#0B1220]">
              Role Fit & Gap Matrix
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
              Ranks five realistic early-career roles and compares your current proficiency
              against every core requirement.
            </p>
          </div>
          <div className="p-6 sm:p-7">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1220] font-mono text-[12px] font-medium text-white tabular-nums">
              03
            </span>
            <h3 className="mt-4 font-display text-[18px] font-semibold text-[#0B1220]">
              12-Week Execution Plan
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
              Generates phased tasks, portfolio mini-projects, and resume bullet rewrites you
              can track, print, or export anytime.
            </p>
          </div>
        </section>
      )}

      {/* Interactive Resume Bullet Point Optimizer (shown once a resume is analyzed) */}
      {activeAnalysis && (
        <section className="cl-card p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#E2E6EC] pb-4">
            <h2 className="font-display text-[20px] font-semibold text-[#0F172A]">
              Bullet Point Optimizer
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Strengthen weak experience bullets for{' '}
              <span className="font-medium text-[#0F172A]">
                {activeRole?.title ?? 'your target role'}
              </span>{' '}
              without inventing fake metrics.
            </p>
          </div>

          {activeAnalysis.analysis.profile.sampleBullets.length > 0 && (
            <div>
              <div className="text-[12px] font-medium text-[#64748B] mb-2">
                Bullets extracted from your resume — click one to load
              </div>
              <ul className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
                {activeAnalysis.analysis.profile.sampleBullets.slice(0, 4).map((b, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => handleRewriteSubmit(b)}
                      disabled={isOptimizing}
                      className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left text-[13.5px] text-[#334155] hover:bg-[#F7F8FA] transition-colors"
                    >
                      <span className="leading-snug">{b}</span>
                      <span className="shrink-0 text-[12px] font-medium text-[#1D4ED8] whitespace-nowrap">
                        Optimize
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={bulletInput}
              onChange={(e) => setBulletInput(e.target.value)}
              placeholder="Or type any resume bullet point to rewrite..."
              className="flex-1 rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
            <button
              type="button"
              onClick={() => handleRewriteSubmit()}
              disabled={isOptimizing}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 text-[14px] font-medium text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isOptimizing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Rewrite Bullet</span>
            </button>
          </div>

          {bulletError && (
            <p className="text-[13px] text-[#BE123C]">{bulletError}</p>
          )}

          {bulletResult && (
            <div className="rounded-lg bg-[#F7F8FA] p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[12px] font-medium text-[#15803D]">
                    Suggested Rewrite
                  </div>
                  <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-[#0F172A]">
                    {bulletResult.rewritten}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyRewrite}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:text-[#0F172A] shrink-0 whitespace-nowrap"
                >
                  {copiedRewrite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E6EC] text-[13px]">
                <div>
                  <div className="font-medium text-[#0F172A] mb-1">Key Improvements</div>
                  <ul className="space-y-1 text-[#475569]">
                    {bulletResult.keyImprovements.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-medium text-[#0F172A] mb-1">Role Keywords Woven In</div>
                  <p className="text-[#475569]">
                    {bulletResult.addedKeywords.length > 0
                      ? bulletResult.addedKeywords.join(' · ')
                      : 'Core action verbs sharpened'}
                  </p>
                  <p className="mt-2 text-[#64748B]">{bulletResult.impactNote}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
