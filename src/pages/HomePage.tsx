import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  COVER_LETTER_TEMPLATES,
  CV_TEMPLATES,
  RESUME_CATEGORIES,
  RESUME_TEMPLATES,
} from '../data/templates';
import { TemplatePreviewThumb } from '../components/TemplatePreviewThumb';
import { RESUME_CATEGORY_COUNTS } from '../engine/templateEngine';

export const HomePage: React.FC = () => {
  const { navigate, createDocument } = useAppStore();

  // Select genuinely diverse structural archetypes for the homepage showcase
  const featuredResumes = [
    RESUME_TEMPLATES.find((t) => t.archetype === 'classic-single') ?? RESUME_TEMPLATES[0],
    RESUME_TEMPLATES.find((t) => t.archetype === 'sidebar-left') ?? RESUME_TEMPLATES[10],
    RESUME_TEMPLATES.find((t) => t.archetype === 'split-banner') ?? RESUME_TEMPLATES[20],
    RESUME_TEMPLATES.find((t) => t.archetype === 'swiss-grid') ?? RESUME_TEMPLATES[30],
    RESUME_TEMPLATES.find((t) => t.archetype === 'executive-boxed') ?? RESUME_TEMPLATES[40],
    RESUME_TEMPLATES.find((t) => t.archetype === 'centered-editorial') ?? RESUME_TEMPLATES[50],
  ];

  const featuredHeroTpl = RESUME_TEMPLATES.find((t) => t.id === 'res-modern-02') ?? RESUME_TEMPLATES[2];

  const features = [
    {
      num: '01',
      title: 'Templates',
      body: '150 resume layouts, 20 CV templates, and 36 cover letter designs. Switch templates anytime without losing your text or media.',
    },
    {
      num: '02',
      title: 'Live editing',
      body: 'Reorder sections, format text with lists and links, and adjust fonts, margins, colors, and dividers with a live page preview.',
    },
    {
      num: '03',
      title: 'PDF and print export',
      body: 'Export selectable-text PDFs or print directly with A4, US Letter, Legal, or custom dimensions, photos, signatures, and page numbers.',
    },
    {
      num: '04',
      title: 'Draft saving and backups',
      body: 'Drafts save automatically as you edit so you can pick up where you left off. Export JSON files to back up or move documents to another device.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="py-7 sm:py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <h1
            className="font-display font-bold tracking-tight text-zinc-900 leading-[1.1] sm:leading-[1.08] text-[1.85rem] sm:text-[2.6rem] lg:text-[clamp(2.25rem,4.2vw,3.65rem)]"
            style={{ textWrap: 'balance' }}
          >
            Create and format resumes, CVs, and cover letters.
          </h1>
          <p className="text-[15px] sm:text-lg text-zinc-600 leading-relaxed max-w-2xl">
            Pick a layout, edit sections and typography with a live page preview, and export PDF or print when finished.
          </p>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
            <button
              type="button"
              onClick={() => void createDocument('resume', undefined, { useSampleData: true })}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 text-sm font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              Create Resume
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cv', undefined, { useSampleData: true })}
              className="inline-flex items-center justify-center gap-2 px-2.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Create CV
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cover-letter', undefined, { useSampleData: true })}
              className="inline-flex items-center justify-center gap-2 px-2.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Create Cover Letter
            </button>
          </div>

          <div className="pt-3.5 sm:pt-4 grid grid-cols-3 gap-3 sm:gap-6 max-w-lg border-t border-zinc-200">
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
                {RESUME_TEMPLATES.length}
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 mt-0.5 leading-snug">Resume templates</div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
                {CV_TEMPLATES.length}
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 mt-0.5 leading-snug">CV templates</div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums">
                {COVER_LETTER_TEMPLATES.length}
              </div>
              <div className="text-[11px] sm:text-xs text-zinc-500 mt-0.5 leading-snug">Cover letter layouts</div>
            </div>
          </div>
        </div>

        {/* Live Document Specimen Preview */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-[290px] sm:max-w-[366px] bg-white p-2.5 sm:p-3 rounded-lg border border-zinc-200 shadow-sm">
            <div className="w-full sm:w-[340px] mx-auto overflow-hidden">
              <TemplatePreviewThumb template={featuredHeroTpl} type="resume" fluid />
            </div>
            <div className="pt-2.5 sm:pt-3 px-0.5 sm:px-1 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-zinc-500">
              <span className="truncate">{featuredHeroTpl.name} · {featuredHeroTpl.category}</span>
              <button
                type="button"
                onClick={() => void createDocument('resume', featuredHeroTpl.id, { useSampleData: true })}
                className="font-medium text-[#1E40AF] hover:underline cursor-pointer shrink-0"
              >
                Use layout
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation */}
      <section className="py-8 sm:py-10 border-t border-zinc-200">
        <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-4 mb-4 sm:mb-6">
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-zinc-900">
              Browse by style & profession
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-0.5 sm:mt-1">
              Filter by style, column count, or ATS compatibility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'templates' })}
            className="text-xs sm:text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer"
          >
            View all 206 templates
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
          {RESUME_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() =>
                navigate({ page: 'templates', filterType: 'resume', filterCategory: category })
              }
              className="px-3 py-2.5 sm:px-4 sm:py-3 text-left bg-white border border-zinc-200 rounded-md hover:border-[#1E40AF] hover:bg-blue-50/30 transition-colors cursor-pointer"
            >
              <div className="text-[13px] sm:text-sm font-semibold text-zinc-900 truncate">{category}</div>
              <div className="text-[11px] sm:text-xs text-zinc-500 mt-0.5 tabular-nums">
                {RESUME_CATEGORY_COUNTS[category]} layouts
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Templates */}
      <section className="py-8 sm:py-12 border-t border-zinc-200">
        <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-zinc-900">
              Featured layouts
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-0.5 sm:mt-1">
              Single-column, two-column, split-header, and editorial structures.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
          {featuredResumes.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col min-w-0"
            >
              <div className="bg-[#EFEFEA] p-2 sm:p-5 flex justify-center border-b border-zinc-200">
                <div className="w-full sm:w-[235px] overflow-hidden bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                  <TemplatePreviewThumb template={tpl} type="resume" fluid />
                </div>
              </div>
              <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 truncate">{tpl.name}</h3>
                  <p className="text-[10px] sm:text-xs text-zinc-500 mt-0.5 truncate sm:whitespace-normal">
                    {tpl.category}
                    <span className="hidden sm:inline"> · {tpl.description}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => void createDocument('resume', tpl.id, { useSampleData: true })}
                    className="flex-1 min-w-0 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
                  >
                    <span className="sm:hidden">Use</span>
                    <span className="hidden sm:inline">Use Template</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'templates', filterType: 'resume', filterCategory: tpl.category })}
                    className="px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer shrink-0"
                  >
                    More
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Features */}
      <section className="py-8 sm:py-12 border-t border-zinc-200">
        <h2 className="font-display text-lg sm:text-2xl font-bold text-zinc-900 mb-5 sm:mb-8">
          What you can do
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-5 sm:gap-y-8">
          {features.map((item) => (
            <div key={item.num} className="pb-4 sm:pb-6 border-b border-zinc-200">
              <div className="font-mono text-xs text-[#1E40AF] mb-1.5 sm:mb-2 tabular-nums">{item.num}.</div>
              <h3 className="font-display text-[15px] sm:text-base font-semibold text-zinc-900">{item.title}</h3>
              <p className="text-[13px] sm:text-sm text-zinc-600 mt-1 sm:mt-1.5 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Drafts & Backup Band */}
      <section className="py-6 px-4 sm:py-10 sm:px-10 bg-white border border-zinc-200 rounded-lg my-4 sm:my-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-base sm:text-lg font-bold text-zinc-900">
            Saved on this device
          </h2>
          <p className="text-[13px] sm:text-sm text-zinc-600 mt-1 leading-relaxed">
            Documents, photos, and signatures stay in this browser. Export a JSON backup from My Documents to keep a copy or move your work to another device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'documents' })}
          className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open My Documents
        </button>
      </section>
    </div>
  );
};
