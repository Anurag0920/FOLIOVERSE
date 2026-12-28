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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <h1
            className="font-display font-bold tracking-tight text-zinc-900 leading-[1.08]"
            style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
          >
            Create and format resumes, CVs, and cover letters.
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-2xl">
            Pick a layout, edit sections and typography with a live page preview, and export PDF or print when finished.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void createDocument('resume', undefined, { useSampleData: true })}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              Create Resume
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cv', undefined, { useSampleData: true })}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              Create CV
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cover-letter', undefined, { useSampleData: true })}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              Create Cover Letter
            </button>
          </div>

          <div className="pt-4 grid grid-cols-3 gap-6 max-w-lg border-t border-zinc-200">
            <div>
              <div className="font-display text-2xl font-bold text-zinc-900 tabular-nums">
                {RESUME_TEMPLATES.length}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">Resume templates</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-zinc-900 tabular-nums">
                {CV_TEMPLATES.length}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">CV templates</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-zinc-900 tabular-nums">
                {COVER_LETTER_TEMPLATES.length}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">Cover letter layouts</div>
            </div>
          </div>
        </div>

        {/* Live Document Specimen Preview */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="bg-white p-3 rounded-lg border border-zinc-200 shadow-sm">
            <TemplatePreviewThumb template={featuredHeroTpl} type="resume" width={340} />
            <div className="pt-3 px-1 flex items-center justify-between text-xs text-zinc-500">
              <span>{featuredHeroTpl.name} · {featuredHeroTpl.category}</span>
              <button
                type="button"
                onClick={() => void createDocument('resume', featuredHeroTpl.id, { useSampleData: true })}
                className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
              >
                Use layout
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation */}
      <section className="py-10 border-t border-zinc-200">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
              Browse by style & profession
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Filter by style, column count, or ATS compatibility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'templates' })}
            className="text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer"
          >
            View all 206 templates
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {RESUME_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() =>
                navigate({ page: 'templates', filterType: 'resume', filterCategory: category })
              }
              className="px-4 py-3 text-left bg-white border border-zinc-200 rounded-md hover:border-[#1E40AF] hover:bg-blue-50/30 transition-colors cursor-pointer"
            >
              <div className="text-sm font-semibold text-zinc-900">{category}</div>
              <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                {RESUME_CATEGORY_COUNTS[category]} layouts
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Templates */}
      <section className="py-12 border-t border-zinc-200">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
              Featured layouts
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Single-column, two-column, split-header, and editorial structures.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredResumes.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col"
            >
              <div className="bg-[#EFEFEA] p-5 flex justify-center border-b border-zinc-200">
                <TemplatePreviewThumb template={tpl} type="resume" width={235} />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">{tpl.name}</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {tpl.category} · {tpl.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void createDocument('resume', tpl.id, { useSampleData: true })}
                    className="flex-1 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Use Template
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'templates', filterType: 'resume', filterCategory: tpl.category })}
                    className="px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer"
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
      <section className="py-12 border-t border-zinc-200">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 mb-8">
          What you can do
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
          {features.map((item) => (
            <div key={item.num} className="pb-6 border-b border-zinc-200">
              <div className="font-mono text-xs text-[#1E40AF] mb-2 tabular-nums">{item.num}.</div>
              <h3 className="font-display text-base font-semibold text-zinc-900">{item.title}</h3>
              <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Drafts & Backup Band */}
      <section className="py-10 px-6 sm:px-10 bg-white border border-zinc-200 rounded-lg my-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-lg font-bold text-zinc-900">
            Saved on this device
          </h2>
          <p className="text-sm text-zinc-600 mt-1 leading-relaxed">
            Documents, photos, and signatures stay in this browser. Export a JSON backup from My Documents to keep a copy or move your work to another device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'documents' })}
          className="px-4 py-2.5 text-sm font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open My Documents
        </button>
      </section>
    </div>
  );
};
