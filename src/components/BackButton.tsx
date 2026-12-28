import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppRoute } from '../types/document';
import { useAppStore } from '../store/useAppStore';

interface BackButtonProps {
  /** Destination used when no valid in-app history exists (e.g. direct URL / deep link). */
  fallback?: AppRoute;
  /** Accessible label override if needed. */
  ariaLabel?: string;
  /** Optional className for alignment inside specific headers. */
  className?: string;
}

/**
 * Compact, consistent back navigation control that uses real browser history
 * when a previous in-app destination exists and safely falls back otherwise.
 */
export const BackButton: React.FC<BackButtonProps> = ({
  fallback,
  ariaLabel = 'Go back to previous page',
  className = '',
}) => {
  const goBack = useAppStore((s) => s.goBack);

  return (
    <button
      type="button"
      onClick={() => goBack(fallback)}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1.5 min-h-[34px] sm:min-h-[30px] px-2.5 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]/35 focus-visible:border-[#1E40AF] rounded-md transition-colors cursor-pointer shrink-0 ${className}`}
    >
      <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Back</span>
    </button>
  );
};
