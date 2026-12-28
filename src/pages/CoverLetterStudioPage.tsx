import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  FileDown,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  Mail,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  COVER_LETTER_CATEGORY_LIST,
  COVER_LETTER_TEMPLATES,
  RESUME_TEMPLATES,
} from '../data/templates';
import {
  CoverLetterCategory,
  CoverLetterTemplate,
  FolioDocument,
} from '../types/document';
import {
  downloadBlob,
  exportDocumentsJson,
  formatRelativeTime,
  parseImportedJson,
  sanitizeFilename,
} from '../utils/documentUtils';
import { DocumentRenderer } from '../components/DocumentRenderer';
import { ExportModal } from '../components/ExportModal';
import { TemplatePreviewThumb } from '../components/TemplatePreviewThumb';
import { isDocumentDraft } from '../utils/draftRecovery';
import { BackButton } from '../components/BackButton';

type SortMode = 'recommended' | 'name' | 'single-col' | 'two-col';

export const CoverLetterStudioPage: React.FC = () => {
  const {
    documents,
    preferences,
    recoveredDraftIds,
    createDocument,
    openDocument,
    renameDocument,
    duplicateDoc,
    deleteDoc,
    importDocuments,
    showToast,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CoverLetterCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortMode>('recommended');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FolioDocument | null>(null);
  const [exportTarget, setExportTarget] = useState<FolioDocument | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<CoverLetterTemplate | null>(null);
  const [previewUseBlank, setPreviewUseBlank] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const renameCancelledRef = useRef(false);

  React.useEffect(() => {
    if (!previewTemplate && !deleteTarget) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewTemplate) setPreviewTemplate(null);
        else if (deleteTarget) setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [previewTemplate, deleteTarget]);
  const templatesSectionRef = useRef<HTMLElement | null>(null);

  const coverLetters = useMemo(
    () =>
      documents
        .filter((d) => d.type === 'cover-letter')
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [documents]
  );

  const recentIds = useMemo(() => new Set(preferences.recentTemplateIds ?? []), [preferences.recentTemplateIds]);

  const resumeNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of RESUME_TEMPLATES) {
      map.set(r.id, r.name);
    }
    return map;
  }, []);

  const templateById = useMemo(() => {
    const map = new Map<string, CoverLetterTemplate>();
    for (const t of COVER_LETTER_TEMPLATES) {
      map.set(t.id, t);
    }
    return map;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = COVER_LETTER_TEMPLATES.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (q) {
        const hay = `${t.name} ${t.category} ${t.description} ${t.tags.join(' ')} ${t.archetype}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'single-col') {
      return [...list].sort((a, b) => a.design.columns - b.design.columns || a.name.localeCompare(b.name));
    }
    if (sortBy === 'two-col') {
      return [...list].sort((a, b) => b.design.columns - a.design.columns || a.name.localeCompare(b.name));
    }
    return list;
  }, [search, category, sortBy]);

  const handleCreate = async (templateId?: string, useSampleData = true) => {
    const tpl = templateId ? templateById.get(templateId) : undefined;
    await createDocument('cover-letter', templateId ?? preferences.defaultCoverLetterTemplateId, {
      useSampleData,
      title: useSampleData
        ? tpl
          ? `${tpl.name} — Cover Letter`
          : 'New Cover Letter'
        : 'Untitled Cover Letter',
    });
  };

  const handleExportSingle = (doc: FolioDocument) => {
    const json = exportDocumentsJson([doc]);
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, `${sanitizeFilename(doc.title)}.json`);
    showToast(`Exported "${doc.title}" as JSON.`, 'success');
  };

  const handleImportFile = (file?: File) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      showToast('Backup file exceeds the 20 MB limit.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      showToast('Could not read the selected file. Please try again.', 'error');
    };
    reader.onload = async () => {
      const result = parseImportedJson(String(reader.result || ''));
      if (!result.ok) {
        showToast(result.error, 'error');
        return;
      }
      try {
        const count = await importDocuments(result.documents);
        showToast(`Imported ${count} document(s).`, 'success');
      } catch {
        showToast('Failed to save imported documents.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const startRename = (doc: FolioDocument) => {
    renameCancelledRef.current = false;
    setRenamingId(doc.id);
    setRenameValue(doc.title);
  };

  const commitRename = async () => {
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false;
      setRenamingId(null);
      return;
    }
    if (renamingId && renameValue.trim()) {
      await renameDocument(renamingId, renameValue.trim());
      showToast('Cover letter renamed.', 'success');
    }
    setRenamingId(null);
  };

  const scrollToTemplates = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    templatesSectionRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-10">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      {/* Studio Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 border-b border-zinc-200 pb-6 sm:pb-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1E40AF] mb-1.5 sm:mb-2">
            <Mail className="w-3.5 h-3.5" />
            Cover Letters
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900">
            Cover letters
          </h1>
          <p className="text-[13px] sm:text-[15px] text-zinc-600 mt-2 sm:mt-2.5 leading-relaxed">
            Create, edit, and organize cover letters across {COVER_LETTER_TEMPLATES.length} layouts and {COVER_LETTER_CATEGORY_LIST.length} categories. Match typography, colors, and contact details with any saved resume or CV.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            aria-label="Import cover letter JSON"
            className="hidden"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => void handleCreate(undefined, true)}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            New Cover Letter
          </button>
          <button
            type="button"
            onClick={() => void handleCreate(undefined, false)}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md transition-colors cursor-pointer"
          >
            Start Blank
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={scrollToTemplates}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-zinc-700 hover:text-zinc-900 rounded-md transition-colors cursor-pointer"
          >
            <LayoutTemplate className="w-4 h-4" />
            Browse Templates
          </button>
        </div>
      </header>

      {/* Saved Cover Letters Library */}
      <section aria-labelledby="saved-cover-letters-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="saved-cover-letters-heading" className="font-display text-xl font-bold text-zinc-900">
              Your Cover Letters
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              {coverLetters.length} saved · Sorted by last edited
            </p>
          </div>
          {coverLetters.length > 0 && (
            <button
              type="button"
              onClick={() => void handleCreate(undefined, true)}
              className="text-xs font-medium text-[#1E40AF] hover:underline self-start sm:self-auto cursor-pointer"
            >
              + Create another cover letter
            </button>
          )}
        </div>

        {/* Inline delete confirmation banner */}
        {deleteTarget && (
          <div
            role="alertdialog"
            aria-label="Confirm delete cover letter"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-red-50 border border-red-200 rounded-md"
          >
            <div className="text-sm text-red-900">
              Delete <span className="font-semibold">&ldquo;{deleteTarget.title}&rdquo;</span>? This cannot be undone.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await deleteDoc(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {coverLetters.length === 0 ? (
          <div className="bg-white border border-dashed border-zinc-300 rounded-lg p-10 text-center space-y-4">
            <div className="w-11 h-11 rounded-full bg-zinc-100 flex items-center justify-center mx-auto text-zinc-500">
              <Mail className="w-5 h-5" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-semibold text-zinc-900">No cover letters saved yet</h3>
              <p className="text-sm text-zinc-500 mt-1">
                Create your first letter from a ready-made starter or choose any layout from the {COVER_LETTER_TEMPLATES.length} templates below.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleCreate(undefined, true)}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md cursor-pointer"
              >
                Create with Sample Text
              </button>
              <button
                type="button"
                onClick={() => void handleCreate(undefined, false)}
                className="px-4 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md cursor-pointer"
              >
                Start Blank Letter
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {coverLetters.map((doc) => {
              const tpl = templateById.get(doc.templateId);
              const isRenaming = renamingId === doc.id;
              return (
                <article
                  key={doc.id}
                  className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col hover:border-zinc-300 hover:shadow-sm transition-all min-w-0"
                >
                  <button
                    type="button"
                    aria-label={`Open ${doc.title}`}
                    onClick={() => openDocument(doc.id)}
                    className="relative bg-zinc-100/80 border-b border-zinc-100 flex items-center justify-center p-3 sm:p-4 overflow-hidden cursor-pointer group text-left"
                  >
                    <div className="shadow-sm border border-zinc-200/80 bg-white overflow-hidden transition-transform group-hover:scale-[1.02]">
                      <DocumentRenderer
                        document={doc}
                        zoom={196 / 793.7}
                        showPageGuides={false}
                        isThumbnail
                      />
                    </div>
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void commitRename();
                          }}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="text"
                            aria-label="Rename cover letter"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            autoFocus
                            onBlur={() => void commitRename()}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                renameCancelledRef.current = true;
                                setRenamingId(null);
                              }
                            }}
                            className="flex-1 min-w-0 px-2 py-1 text-xs border border-[#1E40AF] rounded outline-none"
                          />
                        </form>
                      ) : (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-semibold text-zinc-900 truncate" title={doc.title}>
                            {doc.title}
                          </h3>
                          {isDocumentDraft(doc) && (
                            <span className="shrink-0 text-[10px] font-medium text-zinc-500 border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 rounded">
                              Draft
                            </span>
                          )}
                          {recoveredDraftIds.includes(doc.id) && (
                            <span className="shrink-0 text-[10px] font-medium text-[#1E40AF] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                              Recovered
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                        <span className="truncate">{tpl?.name || 'Custom Layout'}</span>
                        <span className="shrink-0 tabular-nums">{formatRelativeTime(doc.updatedAt)}</span>
                      </div>
                      {doc.coverLetter.companyName && (
                        <div className="text-[11px] text-zinc-600 truncate">
                          To: {doc.coverLetter.companyName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={() => openDocument(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3" />
                        Open
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          title="Rename"
                          aria-label={`Rename ${doc.title}`}
                          onClick={() => startRename(doc)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Duplicate"
                          aria-label={`Duplicate ${doc.title}`}
                          onClick={() => void duplicateDoc(doc.id)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Export PDF"
                          aria-label={`Export ${doc.title} as PDF`}
                          onClick={() => setExportTarget(doc)}
                          className="p-1.5 text-zinc-500 hover:text-[#1E40AF] hover:bg-blue-50 rounded cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Export JSON"
                          aria-label={`Export ${doc.title} as JSON`}
                          onClick={() => handleExportSingle(doc)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete"
                          aria-label={`Delete ${doc.title}`}
                          onClick={() => setDeleteTarget(doc)}
                          className="p-1.5 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Cover Letter Template Library */}
      <section
        ref={templatesSectionRef}
        aria-labelledby="cover-letter-templates-heading"
        className="space-y-6 pt-4 border-t border-zinc-200"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 id="cover-letter-templates-heading" className="font-display text-2xl font-bold text-zinc-900">
              Cover Letter Template Library
            </h2>
            <p className="text-sm text-zinc-600 mt-1 tabular-nums">
              {filteredTemplates.length} of {COVER_LETTER_TEMPLATES.length} templates · Preview any layout before starting.
            </p>
          </div>

          <div className="flex flex-col min-[420px]:flex-row sm:flex-wrap items-stretch min-[420px]:items-center gap-2 sm:gap-2.5">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search cover letter templates"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search layouts, styles…"
                className="w-full sm:w-56 pl-8 pr-3 py-2 text-xs bg-white border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
              />
            </div>

            <select
              aria-label="Sort cover letter templates"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="px-3 py-2 text-xs bg-white border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="single-col">Sort: Single-Column First</option>
              <option value="two-col">Sort: Two-Column First</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Cover letter categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 ff-no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => setCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              category === 'all'
                ? 'bg-zinc-900 text-white'
                : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            All ({COVER_LETTER_TEMPLATES.length})
          </button>
          {COVER_LETTER_CATEGORY_LIST.map((cat) => {
            const count = COVER_LETTER_TEMPLATES.filter((t) => t.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {filteredTemplates.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center space-y-2">
            <p className="text-sm font-medium text-zinc-800">No cover letter templates match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('all');
              }}
              className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5">
            {filteredTemplates.map((tpl) => {
              const isRecent = recentIds.has(tpl.id);
              const matchingResumeName = resumeNameById.get(tpl.matchingResumeId);
              return (
                <article
                  key={tpl.id}
                  className="bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col hover:border-zinc-300 hover:shadow-sm transition-all min-w-0"
                >
                  <button
                    type="button"
                    aria-label={`Preview ${tpl.name}`}
                    onClick={() => {
                      setPreviewUseBlank(false);
                      setPreviewTemplate(tpl);
                    }}
                    className="relative bg-zinc-100/80 border-b border-zinc-100 flex items-center justify-center p-1.5 sm:p-4 overflow-hidden cursor-pointer group"
                  >
                    <div className="w-full sm:w-[206px] shadow-sm border border-zinc-200/80 bg-white overflow-hidden transition-transform group-hover:scale-[1.02]">
                      <TemplatePreviewThumb template={tpl} type="cover-letter" fluid lazy />
                    </div>
                    <span className="hidden sm:inline-flex absolute bottom-2.5 right-2.5 items-center gap-1 px-2 py-1 text-[10px] font-medium bg-zinc-900/85 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-3 h-3" />
                      Preview
                    </span>
                  </button>

                  <div className="p-2 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
                    <div className="space-y-0.5 sm:space-y-1 min-w-0">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 leading-snug truncate">{tpl.name}</h3>
                        {isRecent && (
                          <span className="hidden sm:inline shrink-0 text-[10px] font-medium text-[#1E40AF]">Recent</span>
                        )}
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-medium text-zinc-500 truncate">
                        {tpl.category} · {tpl.design.columns === 2 ? 'Two-col' : '1-col'}
                      </div>
                      <p className="hidden sm:block text-[11px] text-zinc-600 line-clamp-2 leading-relaxed">
                        {tpl.description}
                      </p>
                      {matchingResumeName && (
                        <div className="hidden sm:flex items-center gap-1 text-[10px] text-zinc-500 pt-0.5 truncate">
                          <Sparkles className="w-3 h-3 text-zinc-400 shrink-0" />
                          <span className="truncate">Pairs with {matchingResumeName}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 sm:gap-2 pt-1.5 sm:pt-2 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={() => void handleCreate(tpl.id, true)}
                        className="flex-1 min-w-0 min-h-[32px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded cursor-pointer whitespace-nowrap"
                      >
                        <span className="sm:hidden">Use</span>
                        <span className="hidden sm:inline">Use Template</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Inspect ${tpl.name}`}
                        onClick={() => {
                          setPreviewUseBlank(false);
                          setPreviewTemplate(tpl);
                        }}
                        className="min-h-[32px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded cursor-pointer shrink-0 inline-flex items-center justify-center"
                      >
                        <Eye className="w-3.5 h-3.5 sm:hidden" />
                        <span className="hidden sm:inline">Preview</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewTemplate.name}`}
          className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-2 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setPreviewTemplate(null)}
        >
          <div
            className="ff-modal-panel bg-white rounded-lg shadow-2xl border border-zinc-200 max-w-4xl w-full max-h-[94dvh] sm:max-h-[92vh] flex flex-col lg:flex-row overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 bg-zinc-100 overflow-auto p-3 sm:p-6 flex items-start justify-center min-h-[220px] sm:min-h-[340px]">
              <div className="w-full max-w-[300px] sm:max-w-[460px] shadow-md border border-zinc-200 bg-white overflow-hidden">
                <TemplatePreviewThumb template={previewTemplate} type="cover-letter" fluid />
              </div>
            </div>

            <div className="w-full lg:w-80 max-h-[45dvh] lg:max-h-none overflow-y-auto border-t lg:border-t-0 lg:border-l border-zinc-200 p-4 sm:p-5 flex flex-col justify-between gap-4 sm:gap-5 bg-white shrink-0">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1E40AF]">
                      {previewTemplate.category}
                    </div>
                    <h3 className="font-display text-lg font-bold text-zinc-900 mt-0.5">
                      {previewTemplate.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Close preview"
                    onClick={() => setPreviewTemplate(null)}
                    className="p-1 text-zinc-500 hover:text-zinc-900 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed">
                  {previewTemplate.description}
                </p>

                <dl className="grid grid-cols-2 gap-3 text-[11px] border-t border-zinc-100 pt-3">
                  <div>
                    <dt className="text-zinc-400">Layout</dt>
                    <dd className="font-medium text-zinc-800 mt-0.5">
                      {previewTemplate.design.columns === 2 ? 'Two-column' : 'Single-column'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Header Style</dt>
                    <dd className="font-medium text-zinc-800 mt-0.5 capitalize">
                      {previewTemplate.design.headerStyle.replace(/-/g, ' ')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Accent Color</dt>
                    <dd className="flex items-center gap-1.5 font-medium text-zinc-800 mt-0.5">
                      <span
                        className="w-3 h-3 rounded-xs border border-zinc-200 inline-block"
                        style={{ backgroundColor: previewTemplate.design.accentColor }}
                      />
                      <span className="font-mono">{previewTemplate.design.accentColor}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Tags</dt>
                    <dd className="font-medium text-zinc-800 mt-0.5 leading-snug">
                      {previewTemplate.tags.join(', ')}
                    </dd>
                  </div>
                </dl>

                {resumeNameById.get(previewTemplate.matchingResumeId) && (
                  <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded text-[11px] text-zinc-700">
                    Matching resume:{' '}
                    <span className="font-semibold">
                      {resumeNameById.get(previewTemplate.matchingResumeId)}
                    </span>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={previewUseBlank}
                    onChange={(e) => setPreviewUseBlank(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  Start with blank fields instead of sample text
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = previewTemplate.id;
                    setPreviewTemplate(null);
                    void handleCreate(id, !previewUseBlank);
                  }}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md cursor-pointer"
                >
                  Use This Template
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="w-full py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 rounded-md cursor-pointer"
                >
                  Back to Library
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ExportModal
        open={Boolean(exportTarget)}
        doc={exportTarget}
        standalonePrint
        onClose={() => setExportTarget(null)}
      />
    </div>
  );
};
