import React from 'react';
import { ArrowRight, FilePlus2 } from 'lucide-react';
import { DocumentType } from '../types/document';
import { COVER_LETTER_TEMPLATES, CV_TEMPLATES, RESUME_TEMPLATES } from '../data/templates';
import { useAppStore } from '../store/useAppStore';
import { TemplatePreviewThumb } from '../components/TemplatePreviewThumb';
import { BackButton } from '../components/BackButton';

interface BuilderIntroPageProps {
  mode: DocumentType;
}

const MODE_COPY: Record<DocumentType, { heading: string; lead: string; bullets: string[]; cta: string }> = {
  resume: {
    heading: 'Resume Builder',
    lead: 'Create one-page or two-page resumes with a live page preview and flexible section layouts.',
    bullets: [
      `${RESUME_TEMPLATES.length} resume templates across ATS Friendly, Minimal, Corporate, Modern, Creative, and Executive categories.`,
      'Drag-and-drop section ordering, custom sections, rich text bullets, and optional profile photo.',
      'Switch layouts anytime without losing your content.',
    ],
    cta: 'Start New Resume',
  },
  cv: {
    heading: 'Curriculum Vitae (CV) Builder',
    lead: 'Create multi-page academic, research, clinical, legal, or executive CVs with publications, teaching, grants, references, and page numbers.',
    bullets: [
      `${CV_TEMPLATES.length} multi-page CV templates with running headers and footers.`,
      'Manual page-break controls before any section.',
      'A4 and US Letter PDF export with selectable text.',
    ],
    cta: 'Start New CV',
  },
  'cover-letter': {
    heading: 'Cover Letter Builder',
    lead: 'Write application letters with sender and recipient blocks, subject line, rich text body, signature, and matching resume styles.',
    bullets: [
      `${COVER_LETTER_TEMPLATES.length} cover letter templates across classic, split-header, sidebar, editorial, banner, framed, and minimal layouts.`,
      'Match typography, colors, and contact details from any saved resume or CV.',
      'Draw a signature or upload a PNG/JPG image.',
    ],
    cta: 'Start New Cover Letter',
  },
};

export const BuilderIntroPage: React.FC<BuilderIntroPageProps> = ({ mode }) => {
  const { createDocument, navigate } = useAppStore();
  const copy = MODE_COPY[mode];

  const featured =
    mode === 'resume'
      ? [
          RESUME_TEMPLATES[0],
          RESUME_TEMPLATES.find((t) => t.archetype === 'sidebar-left') ?? RESUME_TEMPLATES[18],
          RESUME_TEMPLATES.find((t) => t.archetype === 'split-banner') ?? RESUME_TEMPLATES[35],
          RESUME_TEMPLATES.find((t) => t.archetype === 'swiss-grid') ?? RESUME_TEMPLATES[52],
        ]
      : mode === 'cv'
      ? CV_TEMPLATES.slice(0, 4)
      : COVER_LETTER_TEMPLATES.slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-8 sm:space-y-12">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
        <div className="lg:col-span-7 space-y-4 sm:space-y-5">
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900">
            {copy.heading}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">{copy.lead}</p>
          <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-zinc-700 pt-1">
            {copy.bullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono text-xs text-[#1E40AF] pt-0.5 tabular-nums">0{idx + 1}.</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2 sm:pt-3">
            <button
              type="button"
              onClick={() => void createDocument(mode, featured[0].id, { useSampleData: true })}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
            >
              {copy.cta} (Sample Data)
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void createDocument(mode, featured[0].id, { useSampleData: false })}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              Start Blank
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 space-y-3 sm:space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">Quick Tips</h2>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Use sample content to check spacing, typography, and column balance, then edit fields directly or clear any section inside the editor. Changes save automatically as you work.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'templates', filterType: mode })}
            className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
          >
            Browse all {mode === 'resume' ? `${RESUME_TEMPLATES.length} Resume` : mode === 'cv' ? `${CV_TEMPLATES.length} CV` : `${COVER_LETTER_TEMPLATES.length} Cover Letter`} templates →
          </button>
        </div>
      </div>

      <section className="space-y-3.5 sm:space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base sm:text-lg font-bold text-zinc-900">
            Recommended {mode === 'resume' ? 'Resume' : mode === 'cv' ? 'CV' : 'Cover Letter'} Starters
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {featured.map((tpl) => (
            <div key={tpl.id} className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col min-w-0">
              <div className="bg-[#EFEFEA] p-1.5 sm:p-4 flex justify-center border-b border-zinc-200">
                <div className="w-full sm:w-[196px] overflow-hidden bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                  <TemplatePreviewThumb template={tpl} type={mode} fluid />
                </div>
              </div>
              <div className="p-2 sm:p-3.5 space-y-2 sm:space-y-2.5 min-w-0">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 truncate">{tpl.name}</h3>
                  <p className="text-[10px] sm:text-xs text-zinc-500 truncate">{tpl.category}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void createDocument(mode, tpl.id, { useSampleData: true })}
                  className="w-full min-h-[32px] sm:min-h-0 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-[#1E40AF] rounded hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Open in Editor
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
