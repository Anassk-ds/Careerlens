import { ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel = 'Analyze a Resume',
  onAction,
}: EmptyStateProps) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-[#E2E6EC] bg-white px-8 py-14 text-center">
      <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A]">
        {title}
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
