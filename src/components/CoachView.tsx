import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, RotateCcw } from 'lucide-react';
import type { SavedAnalysis } from '../types';

interface CoachViewProps {
  saved: SavedAnalysis;
  isSending: boolean;
  chatError: string | null;
  onSendMessage: (content: string) => Promise<void>;
  onClearChat: () => void;
}

export function CoachView({
  saved,
  isSending,
  chatError,
  onSendMessage,
  onClearChat,
}: CoachViewProps) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeRole =
    saved.analysis.roleMatches.find((r) => r.id === saved.activeTargetRoleId) ??
    saved.analysis.roleMatches[0];

  const topGap = saved.analysis.skillGaps.find((g) => g.status === 'missing')?.skill;

  const starterPrompts = [
    `What portfolio project best closes my gap in ${topGap || 'cloud & testing'}?`,
    `Ask me 5 realistic technical interview questions for ${activeRole?.title ?? 'this role'}.`,
    `Build a focused 30-day application and networking plan based on my resume.`,
    `How should I explain my academic projects so recruiters take them seriously?`,
  ];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [saved.chatHistory.length, isSending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="mx-auto max-w-4xl flex flex-col h-[calc(100vh-140px)] min-h-[540px]">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
        <div>
          <h1 className="font-display text-[30px] font-semibold tracking-tight text-[#0F172A]">
            Career Advisor
          </h1>
          <p className="mt-1 text-[14px] text-[#475569]">
            Grounded in {saved.analysis.profile.name}’s resume · Targeting{' '}
            <span className="font-medium text-[#0F172A]">{activeRole?.title ?? 'tech roles'}</span>
          </p>
        </div>
        {saved.chatHistory.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#475569] hover:text-[#0F172A] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Thread</span>
          </button>
        )}
      </div>

      {/* Chat transcript frame */}
      <div className="flex-1 overflow-y-auto rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-5">
        {saved.chatHistory.length === 0 ? (
          <div className="py-8 space-y-6">
            <div className="max-w-xl">
              <h2 className="font-display text-[20px] font-semibold text-[#0F172A]">
                Ask anything about your career transition
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#475569]">
                Your advisor already has your extracted skills, matched roles, and missing gap
                priorities in context. Pick a question below or type your own.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSendMessage(prompt)}
                  className="rounded-lg border border-[#E2E6EC] bg-[#F7F8FA] p-4 text-left text-[13.5px] leading-snug text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF4FF] transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          saved.chatHistory.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ${
                    isUser
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[#F7F8FA] text-[#0F172A] border border-[#E2E6EC]'
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  <div
                    className={`mt-1.5 text-[11px] tabular-nums ${
                      isUser ? 'text-white/75' : 'text-[#64748B]'
                    }`}
                  >
                    {isUser ? 'You' : 'CareerLens Advisor'} ·{' '}
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#E2E6EC] bg-[#F7F8FA] px-4 py-3 text-[13.5px] text-[#475569]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
              <span>Preparing personalized advice...</span>
            </div>
          </div>
        )}

        {chatError && (
          <div
            role="alert"
            className="rounded-lg bg-[#FFF1F2] px-4 py-3 text-[13px] text-[#BE123C]"
          >
            {chatError}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Message composer */}
      <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about interview prep, skill gaps, projects, or resume strategy..."
          disabled={isSending}
          className="flex-1 rounded-lg border border-[#CBD2DC] bg-white px-4 py-3 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
        />
        <button
          type="submit"
          disabled={isSending || !draft.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-[14px] font-medium text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
