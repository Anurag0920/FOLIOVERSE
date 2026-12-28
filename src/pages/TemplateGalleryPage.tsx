import React, { useMemo, useState } from 'react';
import {
  Check,
  Columns2,
  Eye,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ALL_RESUME_CV_TEMPLATES,
  COVER_LETTER_CATEGORY_LIST,
  COVER_LETTER_TEMPLATES,
  findCoverLetterTemplate,
  findResumeTemplate,
  RESUME_CATEGORIES,
} from '../data/templates';
import {
  CoverLetterCategory,
  CoverLetterTemplate,
  DocumentType,
  LayoutArchetype,
  ResumeCategory,
  ResumeTemplate,
} from '../types/document';
import { ARCHETYPE_LABELS, findAnyTemplate } from '../engine/templateEngine';
import { useAppStore } from '../store/useAppStore';
import { TemplatePreviewThumb } from '../components/TemplatePreviewThumb';
import { BackButton } from '../components/BackButton';

type GalleryEntry = {
  id: string;
  name: string;
  type: DocumentType;
  category: string;
  description: string;
  archetype: string;
  atsFriendly: boolean;
  recommendedPages: number;
  template: ResumeTemplate | CoverLetterTemplate;
};

export const TemplateGalleryPage: React.FC = () => {
  const { route, preferences, createDocument } = useAppStore();
  const initialType = route.page === 'templates' && route.filterType ? route.filterType : 'all';
  const initialCat = route.page === 'templates' && route.filterCategory ? route.filterCategory : 'all';

  const [typeFilter, setTypeFilter] = useState<DocumentType | 'all'>(initialType);
  const [catFilter, setCatFilter] = useState<string>(initialCat);
  const [layoutFilter, setLayoutFilter] = useState<string>('all');
  const [pageFilter, setPageFilter] = useState<'all' | '1' | 'multi'>('all');
  const [atsOnly, setAtsOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);

  const [previewItem, setPreviewItem] = useState<GalleryEntry | null>(null);
  const [previewZoom, setPreviewZoom] = useState(0.68);
  const [previewPage, setPreviewPage] = useState<1 | 2>(1);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  React.useEffect(() => {
    if (!previewItem && !compareOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewItem) setPreviewItem(null);
        else if (compareOpen) setCompareOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [previewItem, compareOpen]);

  const allEntries: GalleryEntry[] = useMemo(() => {
    const resAndCv: GalleryEntry[] = ALL_RESUME_CV_TEMPLATES.map((t) => ({
      id: t.id,
      name: t.name,
      type: t.documentType,
      category: t.category,
      description: t.description,
      archetype: t.archetype,
      atsFriendly: t.atsFriendly,
      recommendedPages: t.recommendedPages,
      template: t,
    }));
    const cls: GalleryEntry[] = COVER_LETTER_TEMPLATES.map((t) => ({
      id: t.id,
      name: t.name,
      type: 'cover-letter',
      category: t.category,
      description: t.description,
      archetype: t.archetype,
      atsFriendly: t.design.columns === 1,
      recommendedPages: 1,
      template: t,
    }));
    return [...resAndCv, ...cls];
  }, []);

  const recentEntries: GalleryEntry[] = useMemo(() => {
    const ids = preferences.recentTemplateIds ?? [];
    return ids
      .map((id) => allEntries.find((e) => e.id === id))
      .filter((e): e is GalleryEntry => Boolean(e))
      .slice(0, 6);
  }, [preferences.recentTemplateIds, allEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
      if (catFilter !== 'all' && entry.category !== catFilter) return false;
      if (layoutFilter !== 'all' && entry.archetype !== layoutFilter) return false;
      if (pageFilter === '1' && entry.recommendedPages !== 1) return false;
      if (pageFilter === 'multi' && entry.recommendedPages < 2) return false;
      if (atsOnly && !entry.atsFriendly) return false;
      if (q) {
        const hay = `${entry.name} ${entry.category} ${entry.description} ${entry.archetype}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, typeFilter, catFilter, layoutFilter, pageFilter, atsOnly, search]);

  const displayed = filtered.slice(0, visibleCount);

  const activeCategoryList =
    typeFilter === 'cover-letter'
      ? (COVER_LETTER_CATEGORY_LIST as string[])
      : (RESUME_CATEGORIES as string[]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const openPreview = (entry: GalleryEntry) => {
    setPreviewItem(entry);
    setPreviewPage(1);
    setPreviewZoom(
      window.innerWidth < 640
        ? Math.max(0.32, Math.min(0.6, (window.innerWidth - 40) / 793.7))
        : 0.68
    );
  };

  const compareEntries = compareIds
    .map((id) => allEntries.find((e) => e.id === id))
    .filter((e): e is GalleryEntry => Boolean(e));

  const categoryCount = (cat: string) => {
    if (typeFilter === 'cover-letter') {
      return COVER_LETTER_TEMPLATES.filter((t) => t.category === (cat as CoverLetterCategory)).length;
    }
    if (typeFilter === 'cv') {
      return ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'cv' && t.category === (cat as ResumeCategory)).length;
    }
    if (typeFilter === 'resume') {
      return ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'resume' && t.category === (cat as ResumeCategory)).length;
    }
    return allEntries.filter((e) => e.category === cat).length;
  };

  const resetFilters = () => {
    setTypeFilter('all');
    setCatFilter('all');
    setLayoutFilter('all');
    setPageFilter('all');
    setAtsOnly(false);
    setSearch('');
    setVisibleCount(24);
  };

  const previewWidthPx = Math.round(793.7 * previewZoom);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-10 space-y-3.5 sm:space-y-6 pb-20 sm:pb-24">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-bold text-zinc-900">
            Template Gallery
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-0.5 sm:mt-1 tabular-nums">
            Showing {displayed.length} of {filtered.length} matching templates ·{' '}
            {ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'resume').length} Resumes ·{' '}
            {ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'cv').length} CVs ·{' '}
            {COVER_LETTER_TEMPLATES.length} Cover Letters
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search templates"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(24);
            }}
            placeholder="Search by name, style, font…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-md focus:border-[#1E40AF] outline-none"
          />
        </div>
      </div>

      {/* Recently Used Templates */}
      {recentEntries.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold text-zinc-700">Recently Used Templates</h2>
          <div className="flex gap-3 overflow-x-auto pb-1 ff-scroll">
            {recentEntries.map((entry) => (
              <button
                key={`recent-${entry.id}`}
                type="button"
                onClick={() => openPreview(entry)}
                className="flex items-center gap-3 px-3 py-2 bg-white border border-zinc-200 rounded-md hover:border-[#1E40AF] shrink-0 text-left cursor-pointer"
              >
                <div className="border border-zinc-200 overflow-hidden shrink-0">
                  <TemplatePreviewThumb template={entry.template} type={entry.type} width={38} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-zinc-900 whitespace-nowrap">{entry.name}</div>
                  <div className="text-[11px] text-zinc-500 whitespace-nowrap">{entry.category}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-2.5 sm:p-3.5 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-md overflow-x-auto ff-no-scrollbar max-w-full">
            {([
              { id: 'all', label: 'All', count: allEntries.length },
              { id: 'resume', label: 'Resumes', count: ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'resume').length },
              { id: 'cv', label: 'CVs', count: ALL_RESUME_CV_TEMPLATES.filter((t) => t.documentType === 'cv').length },
              { id: 'cover-letter', label: 'Cover Letters', count: COVER_LETTER_TEMPLATES.length },
            ] as { id: DocumentType | 'all'; label: string; count: number }[]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTypeFilter(tab.id);
                  setCatFilter('all');
                  setLayoutFilter('all');
                  setVisibleCount(24);
                }}
                className={`flex-1 sm:flex-none px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer text-center ${
                  typeFilter === tab.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
                <span className="hidden sm:inline"> ({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
            <select
              aria-label="Filter by layout structure"
              value={layoutFilter}
              onChange={(e) => {
                setLayoutFilter(e.target.value);
                setVisibleCount(24);
              }}
              className="w-full sm:w-auto min-w-0 px-2 sm:px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded outline-none text-[11px] sm:text-xs"
            >
              <option value="all">All Layouts</option>
              {(Object.keys(ARCHETYPE_LABELS) as LayoutArchetype[]).map((key) => (
                <option key={key} value={key}>
                  {ARCHETYPE_LABELS[key]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by page count"
              value={pageFilter}
              onChange={(e) => {
                setPageFilter(e.target.value as 'all' | '1' | 'multi');
                setVisibleCount(24);
              }}
              className="w-full sm:w-auto min-w-0 px-2 sm:px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded outline-none text-[11px] sm:text-xs"
            >
              <option value="all">All Pages</option>
              <option value="1">1-Page</option>
              <option value="multi">Multi-Page</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setAtsOnly((a) => !a);
                setVisibleCount(24);
              }}
              aria-pressed={atsOnly}
              className={`col-span-2 sm:col-span-1 px-3 py-1.5 rounded border font-medium whitespace-nowrap cursor-pointer text-[11px] sm:text-xs ${
                atsOnly
                  ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              ATS Friendly Only
            </button>
          </div>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-100 overflow-x-auto sm:overflow-visible ff-no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setCatFilter('all');
              setVisibleCount(24);
            }}
            className={`px-2.5 py-1 text-[11px] sm:text-xs rounded border whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === 'all'
                ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF] font-medium'
                : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            All Categories
          </button>
          {activeCategoryList.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCatFilter(cat);
                setVisibleCount(24);
              }}
              className={`px-2.5 py-1 text-[11px] sm:text-xs rounded border whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                catFilter === cat
                  ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF] font-medium'
                  : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {cat} ({categoryCount(cat)})
            </button>
          ))}
        </div>
      </div>

      {/* Template Grid */}
      {displayed.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-12 text-center">
          <p className="text-sm text-zinc-600 mb-3">No templates match your current filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-medium text-[#1E40AF] border border-blue-200 rounded-md hover:bg-blue-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5">
          {displayed.map((entry) => {
            const selectedForCompare = compareIds.includes(entry.id);
            return (
              <div
                key={entry.id}
                className={`bg-white border rounded-lg overflow-hidden flex flex-col transition-colors min-w-0 ${
                  selectedForCompare ? 'border-[#1E40AF] ring-1 ring-blue-100' : 'border-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openPreview(entry)}
                  aria-label={`Preview ${entry.name}`}
                  className="bg-[#EFEFEA] p-1.5 sm:p-4 flex justify-center border-b border-zinc-200 hover:bg-[#E7E7E0] transition-colors cursor-pointer"
                >
                  <div className="w-full sm:w-[196px] shadow-[0_1px_2px_rgba(0,0,0,0.06)] bg-white overflow-hidden">
                    <TemplatePreviewThumb
                      template={entry.template}
                      type={entry.type}
                      fluid
                      lazy
                    />
                  </div>
                </button>
                <div className="p-2 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 sm:gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 truncate leading-snug">{entry.name}</h3>
                    <p className="text-[10px] sm:text-xs text-zinc-500 truncate mt-0.5">
                      {entry.type === 'cover-letter' ? 'Cover Letter' : entry.type === 'cv' ? 'CV' : 'Resume'} · {entry.category}
                      {entry.atsFriendly ? ' · ATS' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={() => void createDocument(entry.type, entry.id, { useSampleData: true })}
                      className="flex-1 min-w-0 min-h-[32px] sm:min-h-0 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-[#1E40AF] rounded hover:bg-[#1D4ED8] cursor-pointer"
                    >
                      Select
                    </button>
                    <button
                      type="button"
                      onClick={() => openPreview(entry)}
                      aria-label={`Inspect ${entry.name}`}
                      className="min-h-[32px] min-w-[32px] sm:min-h-0 sm:min-w-0 px-1.5 sm:px-2 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded hover:bg-zinc-50 inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(entry.id)}
                      aria-label={`${selectedForCompare ? 'Remove' : 'Compare'} ${entry.name}`}
                      title={selectedForCompare ? 'Remove from comparison' : 'Add to side-by-side comparison'}
                      className={`min-h-[32px] min-w-[32px] sm:min-h-0 sm:min-w-0 p-1.5 rounded border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                        selectedForCompare
                          ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                          : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50'
                      }`}
                    >
                      {selectedForCompare ? <Check className="w-3.5 h-3.5" /> : <Columns2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {visibleCount < filtered.length && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 24)}
            className="px-6 py-2.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer tabular-nums"
          >
            Load More Templates ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}

      {/* Floating Comparison Bar */}
      {compareEntries.length > 0 && (
        <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-md sm:max-w-none bg-zinc-900 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg shadow-xl flex items-center justify-between sm:justify-start gap-2 sm:gap-4 text-[11px] sm:text-xs">
          <span className="tabular-nums font-medium whitespace-nowrap">
            {compareEntries.length}/3 selected
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              disabled={compareEntries.length < 2}
              className="px-2.5 sm:px-3 py-1.5 sm:py-1 bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-45 rounded font-semibold cursor-pointer whitespace-nowrap"
            >
              Compare<span className="hidden sm:inline"> Side-by-Side</span>
            </button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-1 text-zinc-300 hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Full Template Preview Modal */}
      {previewItem && (
        <div
          className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewItem.name}`}
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="ff-modal-panel bg-white rounded-lg border border-zinc-200 max-w-6xl w-full max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-zinc-200 shrink-0">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-zinc-900 truncate">{previewItem.name}</h2>
                <p className="text-[11px] sm:text-xs text-zinc-500 truncate">
                  {previewItem.category} · {previewItem.description}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-1 bg-zinc-100 rounded p-0.5 text-xs">
                  <button
                    type="button"
                    aria-label="Zoom out preview"
                    onClick={() => setPreviewZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                    className="p-1 hover:bg-white rounded cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono tabular-nums w-10 text-center">{Math.round(previewZoom * 100)}%</span>
                  <button
                    type="button"
                    aria-label="Zoom in preview"
                    onClick={() => setPreviewZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
                    className="p-1 hover:bg-white rounded cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
                {previewItem.type !== 'cover-letter' && (
                  <div className="flex items-center gap-1 bg-zinc-100 rounded p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewPage(1)}
                      className={`px-2 py-1 rounded cursor-pointer ${previewPage === 1 ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-600'}`}
                    >
                      Page 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewPage(2)}
                      className={`px-2 py-1 rounded cursor-pointer ${previewPage === 2 ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-600'}`}
                    >
                      Page 2
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
              {/* Live Paper Preview */}
              <div className="flex-1 overflow-auto bg-[#EFEFEA] p-3 sm:p-6 flex justify-center items-start ff-scroll min-h-[240px]">
                <div className="shadow-md bg-white">
                  <TemplatePreviewThumb
                    template={previewItem.template}
                    type={previewItem.type}
                    width={previewWidthPx}
                    pageNumber={previewPage}
                    useExtendedSample={previewPage === 2}
                  />
                </div>
              </div>

              {/* Template Details Panel */}
              <aside className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-zinc-200 p-3.5 sm:p-5 max-h-[42dvh] lg:max-h-none overflow-y-auto space-y-3.5 sm:space-y-5 shrink-0">
                <div className="space-y-2.5 text-xs">
                  <h3 className="text-xs font-semibold text-zinc-900">Template Details</h3>
                  <dl className="divide-y divide-zinc-100">
                    <DetailRow label="Type" value={previewItem.type === 'cover-letter' ? 'Cover Letter' : previewItem.type === 'cv' ? 'Curriculum Vitae' : 'Resume'} />
                    <DetailRow label="Category" value={previewItem.category} />
                    <DetailRow label="Layout" value={ARCHETYPE_LABELS[previewItem.archetype as LayoutArchetype] ?? previewItem.archetype} />
                    <DetailRow label="Columns" value={`${previewItem.template.design.columns} Column${previewItem.template.design.columns === 2 ? 's' : ''}`} />
                    <DetailRow label="Header" value={previewItem.template.design.headerStyle} />
                    <DetailRow label="Divider" value={previewItem.template.design.dividerStyle} />
                    <DetailRow label="ATS Friendly" value={previewItem.atsFriendly ? 'Yes (Single-column)' : 'Visual Layout'} />
                    <DetailRow label="Recommended" value={previewItem.recommendedPages > 1 ? `${previewItem.recommendedPages} Pages` : '1 Page'} />
                    <DetailRow label="Accent Color" value={previewItem.template.design.accentColor.toUpperCase()} swatch={previewItem.template.design.accentColor} />
                  </dl>
                </div>

                {/* Matching Pair */}
                <div className="pt-3 border-t border-zinc-100 space-y-2">
                  <h3 className="text-xs font-semibold text-zinc-900">Matching Pair</h3>
                  {previewItem.type === 'cover-letter' ? (
                    (() => {
                      const matched = findResumeTemplate((previewItem.template as CoverLetterTemplate).matchingResumeId);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const entry = allEntries.find((e) => e.id === matched.id);
                            if (entry) openPreview(entry);
                          }}
                          className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-md hover:border-[#1E40AF] text-left cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-zinc-900">{matched.name}</div>
                          <div className="text-[11px] text-zinc-500">Matching Resume · {matched.category}</div>
                        </button>
                      );
                    })()
                  ) : (
                    (() => {
                      const matched = findCoverLetterTemplate((previewItem.template as ResumeTemplate).matchingCoverLetterId);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const entry = allEntries.find((e) => e.id === matched.id);
                            if (entry) openPreview(entry);
                          }}
                          className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-md hover:border-[#1E40AF] text-left cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-zinc-900">{matched.name}</div>
                          <div className="text-[11px] text-zinc-500">Matching Cover Letter · {matched.category}</div>
                        </button>
                      );
                    })()
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const item = previewItem;
                      setPreviewItem(null);
                      void createDocument(item.type, item.id, { useSampleData: true });
                    }}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Open in Editor (Sample Data)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const item = previewItem;
                      setPreviewItem(null);
                      void createDocument(item.type, item.id, { useSampleData: false });
                    }}
                    className="w-full py-2 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
                  >
                    Start Blank with This Layout
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(previewItem.id)}
                    className="w-full py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-md cursor-pointer"
                  >
                    {compareIds.includes(previewItem.id) ? 'Remove from Compare' : 'Add to Side-by-Side Compare'}
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Compare Modal */}
      {compareOpen && (
        <div
          className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Compare templates side by side"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="ff-modal-panel bg-white rounded-lg border border-zinc-200 max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200">
              <h2 className="text-base font-semibold text-zinc-900">
                Compare Templates ({compareEntries.length})
              </h2>
              <button
                type="button"
                aria-label="Close comparison"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-3 sm:p-6 bg-[#EFEFEA]">
              <div
                className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-[var(--cmp-cols)]"
                style={{ '--cmp-cols': `repeat(${compareEntries.length}, minmax(260px, 1fr))` } as React.CSSProperties}
              >
                {compareEntries.map((entry) => {
                  const full = findAnyTemplate(entry.id);
                  return (
                    <div key={entry.id} className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col">
                      <div className="bg-zinc-50 p-3 sm:p-4 flex justify-center border-b border-zinc-200">
                        <div className="w-full max-w-[250px] overflow-hidden bg-white shadow-xs">
                          <TemplatePreviewThumb template={entry.template} type={entry.type} fluid />
                        </div>
                      </div>
                      <div className="p-4 space-y-3 text-xs flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <h3 className="text-sm font-semibold text-zinc-900">{entry.name}</h3>
                          <p className="text-zinc-500">{entry.category} · {entry.template.design.columns} Col · {entry.atsFriendly ? 'ATS Safe' : 'Visual'}</p>
                          <p className="text-zinc-500 capitalize">Header: {entry.template.design.headerStyle} · Divider: {entry.template.design.dividerStyle}</p>
                          <p className="text-zinc-500">Pages: {entry.recommendedPages} · Font: {full?.design.fontSize}pt</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            void createDocument(entry.type, entry.id, { useSampleData: true });
                          }}
                          className="w-full py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded hover:bg-[#1D4ED8] cursor-pointer"
                        >
                          Use {entry.name}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function DetailRow({ label, value, swatch }: { label: string; value: string; swatch?: string }) {
  return (
    <div className="flex items-center justify-between py-2 gap-3">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-zinc-900 font-medium capitalize flex items-center gap-1.5 text-right">
        {swatch && (
          <span
            className="w-3 h-3 rounded-xs border border-black/15 inline-block shrink-0"
            style={{ backgroundColor: swatch }}
          />
        )}
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}
