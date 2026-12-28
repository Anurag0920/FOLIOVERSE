import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BackButton } from '../components/BackButton';
import {
  FAQ_ITEMS,
  HELP_CATEGORIES,
  HelpCategory,
  STEP_GUIDES,
  filterFaqItems,
} from '../data/helpContent';

export const HelpPage: React.FC = () => {
  const { navigate } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HelpCategory | 'All'>('All');
  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({});
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(STEP_GUIDES[0].id);

  const faqSectionRef = useRef<HTMLElement | null>(null);
  const guidesSectionRef = useRef<HTMLElement | null>(null);

  const categoryCounts = useMemo(() => {
    const map = new Map<HelpCategory, number>();
    for (const cat of HELP_CATEGORIES) {
      map.set(cat, 0);
    }
    for (const item of FAQ_ITEMS) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const filteredFaqs = useMemo(
    () => filterFaqItems(FAQ_ITEMS, searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const toggleFaq = (id: string) => {
    setExpandedFaqIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllVisible = () => {
    const next: Record<string, boolean> = {};
    for (const item of filteredFaqs) {
      next[item.id] = true;
    }
    setExpandedFaqIds(next);
  };

  const collapseAll = () => {
    setExpandedFaqIds({});
  };

  const anyVisibleExpanded = filteredFaqs.some((item) => Boolean(expandedFaqIds[item.id]));

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-10">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      {/* Header */}
      <header className="space-y-3 sm:space-y-4 border-b border-zinc-200 pb-6 sm:pb-8">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
          <BookOpen className="w-3.5 h-3.5" />
          User Guide &amp; Reference
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900">
          Help &amp; Guide
        </h1>
        <p className="text-[13px] sm:text-[15px] text-zinc-600 leading-relaxed max-w-2xl">
          Practical answers and step-by-step instructions for creating, customizing, saving, backing up, printing, and exporting resumes, CVs, and cover letters in FOLIOVERSE.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              faqSectionRef.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'start',
              })
            }
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
          >
            Jump to FAQ ({FAQ_ITEMS.length})
          </button>
          <button
            type="button"
            onClick={() =>
              guidesSectionRef.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'start',
              })
            }
            className="px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-50 rounded-md transition-colors cursor-pointer"
          >
            Step-by-Step Guides ({STEP_GUIDES.length})
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'about' })}
            className="px-3 py-2 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
          >
            About FOLIOVERSE →
          </button>
        </div>
      </header>

      {/* Searchable FAQ */}
      <section
        ref={faqSectionRef}
        aria-labelledby="faq-heading"
        className="space-y-5 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 id="faq-heading" className="font-display text-2xl font-bold text-zinc-900">
              Frequently Asked Questions
            </h2>
            <p className="text-xs text-zinc-500 mt-1 tabular-nums">
              Showing {filteredFaqs.length} of {FAQ_ITEMS.length} questions
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
              {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
            </p>
          </div>

          {filteredFaqs.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={anyVisibleExpanded ? collapseAll : expandAllVisible}
                className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md cursor-pointer"
              >
                {anyVisibleExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            </div>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search FAQ (e.g. PDF, backup, autosave)…"
            aria-label="Search FAQ"
            className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-zinc-300 rounded-md outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="FAQ categories"
          className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible pb-1 ff-no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-zinc-900 text-white'
                : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            All ({FAQ_ITEMS.length})
          </button>
          {HELP_CATEGORIES.map((category) => {
            const count = categoryCounts.get(category) ?? 0;
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                {category}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div className="bg-white border border-dashed border-zinc-300 rounded-lg p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-zinc-900">
              No matching questions found
            </p>
            <p className="text-xs text-zinc-600 max-w-md mx-auto">
              {selectedCategory !== 'All' && !searchQuery.trim()
                ? `There are no standalone FAQ entries under “${selectedCategory}”. Try switching to All or searching by keyword.`
                : 'Try a different keyword or reset the category filter to view all 35 questions.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 py-2 text-xs font-medium text-[#1E40AF] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
            >
              Reset search &amp; filters
            </button>
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200">
            {filteredFaqs.map((item) => {
              const isOpen = Boolean(expandedFaqIds[item.id]);
              const panelId = `${item.id}-panel`;
              return (
                <div key={item.id} className="group">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleFaq(item.id)}
                    className="w-full px-3.5 py-3 sm:px-5 sm:py-4 flex items-start justify-between gap-3 sm:gap-4 text-left hover:bg-zinc-50/70 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                        <span className="font-mono text-[#1E40AF] tabular-nums">{item.number}</span>
                        <span className="text-zinc-300">·</span>
                        <span className="text-zinc-500">{item.category}</span>
                      </div>
                      <h3 className="text-sm sm:text-[15px] font-semibold text-zinc-900 leading-snug">
                        {item.question}
                      </h3>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 mt-1 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#1E40AF]' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-label={item.question}
                      className="ff-reveal px-3.5 pb-4 sm:px-5 sm:pb-5 pt-0 space-y-2.5 sm:space-y-3 text-[13px] sm:text-sm text-zinc-600 leading-relaxed"
                    >
                      {item.answers.map((paragraph, idx) => (
                        <p key={idx} className="max-w-3xl">
                          {paragraph}
                        </p>
                      ))}
                      {item.link && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => navigate(item.link!.route)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                          >
                            {item.link.label}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Step-by-Step Guides */}
      <section
        ref={guidesSectionRef}
        aria-labelledby="guides-heading"
        className="space-y-5 pt-4 border-t border-zinc-200 scroll-mt-20"
      >
        <div>
          <h2 id="guides-heading" className="font-display text-2xl font-bold text-zinc-900">
            Step-by-Step Guides
          </h2>
          <p className="text-sm text-zinc-600 mt-1">
            Short walkthroughs for everyday tasks in FOLIOVERSE. Select a guide to view numbered steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {STEP_GUIDES.map((guide, index) => {
            const isOpen = expandedGuideId === guide.id;
            const panelId = `${guide.id}-panel`;
            return (
              <article
                key={guide.id}
                className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setExpandedGuideId(isOpen ? null : guide.id)}
                  className="w-full p-3.5 sm:p-5 flex items-start justify-between gap-3 text-left hover:bg-zinc-50/70 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="font-mono text-[11px] text-[#1E40AF] tabular-nums">
                      Guide {String(index + 1).padStart(2, '0')}
                    </div>
                    <h3 className="font-display text-[15px] sm:text-base font-semibold text-zinc-900 leading-snug">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-zinc-500 leading-relaxed">{guide.summary}</p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 mt-1 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#1E40AF]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div id={panelId} className="ff-reveal px-3.5 pb-4 sm:px-5 sm:pb-5 pt-1 border-t border-zinc-100 space-y-3.5 sm:space-y-4">
                    <ol className="space-y-2.5 pt-2">
                      {guide.steps.map((step, stepIdx) => (
                        <li key={stepIdx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-zinc-700 leading-relaxed">
                          <span className="font-mono text-[11px] text-[#1E40AF] pt-0.5 tabular-nums shrink-0 w-5">
                            {stepIdx + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                    {guide.link && (
                      <button
                        type="button"
                        onClick={() => navigate(guide.link!.route)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                      >
                        {guide.link.label}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom Navigation */}
      <section className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-zinc-200">
        <p className="text-xs text-zinc-600">
          Want to learn why FOLIOVERSE was built and how it approaches open access?
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'documents' })}
            className="px-3.5 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
          >
            Go to My Documents
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'about' })}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
          >
            About FOLIOVERSE
          </button>
        </div>
      </section>
    </div>
  );
};
