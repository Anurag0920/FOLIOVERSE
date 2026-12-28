import React from 'react';
import { ArrowLeft, FolderOpen, LayoutTemplate } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface NotFoundPageProps {
  path?: string;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ path }) => {
  const { navigate } = useAppStore();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 text-center space-y-4 sm:space-y-6">
      <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
        404 · Page Not Found
      </div>
      <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900">
        We couldn&rsquo;t find that page
      </h1>
      <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-md mx-auto">
        {path ? (
          <>
            The address <span className="font-mono text-xs text-zinc-800 bg-zinc-200/60 px-1.5 py-0.5 rounded break-all">{path}</span> does not match any page in FOLIOVERSE. Your saved documents are safe in My Documents.
          </>
        ) : (
          'The address does not match any page in FOLIOVERSE. Your saved documents are safe in My Documents.'
        )}
      </p>
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'templates' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-50 rounded-md transition-colors cursor-pointer"
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          Template Gallery
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'documents' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-50 rounded-md transition-colors cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          My Documents
        </button>
      </div>
    </div>
  );
};
