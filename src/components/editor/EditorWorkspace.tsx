import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  Palette,
  PanelRight,
  Printer,
  Redo2,
  Settings2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  ALL_RESUME_CV_TEMPLATES,
  COVER_LETTER_CATEGORY_LIST,
  COVER_LETTER_TEMPLATES,
  findCoverLetterTemplate,
  findResumeTemplate,
  RESUME_CATEGORIES,
} from '../../data/templates';
import { triggerDocumentPrint } from '../PrintHost';
import { DocumentRenderer } from '../DocumentRenderer';
import { ExportModal } from '../ExportModal';
import { TemplatePreviewThumb } from '../TemplatePreviewThumb';
import { ContentPanel } from './ContentPanel';
import { DesignPanel } from './DesignPanel';
import { PageSetupPanel } from './PageSetupPanel';
import { MediaPanel } from './MediaPanel';
import { MediaCropModal } from '../MediaCropModal';
import { SignaturePadModal } from '../SignaturePadModal';
import { getPageDimensionsMm, makeId, mmToPx } from '../../utils/documentUtils';

type LeftTab = 'content' | 'templates';
type RightTab = 'design' | 'page' | 'media';
type MobileView = 'edit' | 'preview' | 'design';

export const EditorWorkspace: React.FC = () => {
  const {
    documents,
    activeDocumentId,
    saveStatus,
    saveError,
    lastSession,
    past,
    future,
    navigate,
    goBack,
    createDocument,
    updateActiveDocument,
    applyTemplate,
    resetDesignToDefaults,
    preferences,
    recordRecentColor,
    recordEditorSession,
    flushSave,
    retrySave,
    undo,
    redo,
    showToast,
  } = useAppStore();

  const doc = useMemo(
    () => documents.find((d) => d.id === activeDocumentId) ?? null,
    [documents, activeDocumentId]
  );

  const canvasScrollRef = useRef<HTMLDivElement | null>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>(
    lastSession?.lastDocumentId === activeDocumentId && lastSession.leftTab
      ? lastSession.leftTab
      : 'content'
  );
  const [rightTab, setRightTab] = useState<RightTab>(
    lastSession?.lastDocumentId === activeDocumentId && lastSession.rightTab
      ? lastSession.rightTab
      : 'design'
  );
  const [rightOpen, setRightOpen] = useState(true);
  const [zoom, setZoom] = useState(0.72);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(
    lastSession?.lastDocumentId === activeDocumentId && lastSession.currentPage
      ? lastSession.currentPage
      : 1
  );
  const [printPreview, setPrintPreview] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [mobileView, setMobileView] = useState<MobileView>('edit');
  const [tplCategory, setTplCategory] = useState<string>('All');
  const [tplAtsOnly, setTplAtsOnly] = useState(false);

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [sigModalOpen, setSigModalOpen] = useState(false);

  // Keyboard shortcuts for Undo / Redo / Manual Save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flushSave().then((ok) => {
          if (ok) showToast('Saved.', 'success');
        });
        return;
      }
      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (inEditable) return;
      if (e.key === 'Escape' && printPreview && !exportModalOpen && !photoModalOpen && !logoModalOpen && !sigModalOpen) {
        e.preventDefault();
        setPrintPreview(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, flushSave, showToast, printPreview, exportModalOpen, photoModalOpen, logoModalOpen, sigModalOpen]);

  // Persist lightweight editor session hints (active document, tabs, zoom)
  useEffect(() => {
    if (!doc) return;
    recordEditorSession({
      lastDocumentId: doc.id,
      lastDocumentType: doc.type,
      lastTemplateId: doc.templateId,
      leftTab,
      rightTab,
      zoom,
      currentPage,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id, doc?.type, doc?.templateId, leftTab, rightTab, zoom, currentPage]);

  // Responsive initial zoom & right sidebar state
  useEffect(() => {
    const w = window.innerWidth;
    if (w < 640) {
      setZoom(Math.max(0.32, Math.min(0.6, Number(((w - 28) / 793.7).toFixed(2)))));
      setRightOpen(false);
    } else if (w < 1280) {
      setZoom(0.62);
      setRightOpen(false);
    } else if (w < 1500) {
      setZoom(lastSession?.lastDocumentId === activeDocumentId && lastSession.zoom ? lastSession.zoom : 0.72);
      setRightOpen(true);
    } else {
      setZoom(lastSession?.lastDocumentId === activeDocumentId && lastSession.zoom ? lastSession.zoom : 0.82);
      setRightOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clamp current page if document shrinks
  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [pageCount, currentPage]);

  if (!doc) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <p className="text-zinc-700 font-medium mb-4">
          This document could not be found.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'documents' })}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-md cursor-pointer"
        >
          Back to My Documents
        </button>
      </div>
    );
  }

  const dims = getPageDimensionsMm(doc.page);
  const pageHeightPx = mmToPx(dims.heightMm);

  const goToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(pageCount, target));
    setCurrentPage(clamped);
    const scroller = canvasScrollRef.current;
    if (scroller) {
      const top = Math.max(0, (clamped - 1) * pageHeightPx * zoom);
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scroller.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const handleOpenExport = () => {
    setExportModalOpen(true);
  };

  const handlePrint = () => {
    triggerDocumentPrint(doc);
  };

  const filteredTemplates =
    doc.type === 'cover-letter'
      ? tplCategory === 'All'
        ? COVER_LETTER_TEMPLATES
        : COVER_LETTER_TEMPLATES.filter((t) => t.category === tplCategory)
      : ALL_RESUME_CV_TEMPLATES.filter((t) => {
          const typeOk =
            doc.type === 'cv'
              ? t.documentType === 'cv' || t.category === 'Academic' || t.category === 'Executive'
              : t.documentType === 'resume';
          const catOk = tplCategory === 'All' || t.category === tplCategory;
          const atsOk = !tplAtsOnly || t.atsFriendly;
          return typeOk && catOk && atsOk;
        });

  const leftTabs: { id: LeftTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'content', label: 'Content', icon: FileText },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  ];

  const rightTabs: { id: RightTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'design', label: 'Design', icon: Palette },
    { id: 'page', label: 'Page', icon: Settings2 },
    { id: 'media', label: 'Media', icon: ImageIcon },
  ];

  return (
    <div className="h-[100dvh] md:h-screen flex flex-col bg-[#EFEFEA] overflow-hidden">
      {/* Studio Top Bar */}
      <header className="no-print h-12 md:h-14 px-2 sm:px-4 bg-white border-b border-zinc-200 flex items-center justify-between gap-1.5 sm:gap-3 shrink-0 z-20">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              void flushSave();
              goBack({ page: 'documents' });
            }}
            aria-label="Go back"
            title="Back"
            className="p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]/35 rounded-md shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            type="text"
            aria-label="Document title"
            value={doc.title}
            onChange={(e) =>
              updateActiveDocument(
                (curr) => ({ ...curr, title: e.target.value }),
                true,
                'doc-title'
              )
            }
            className="text-sm font-semibold text-zinc-900 bg-transparent border border-transparent hover:border-zinc-200 focus:border-[#1E40AF] focus:bg-white rounded px-2 py-1 min-w-0 flex-1 max-w-xs outline-none truncate"
          />
          <button
            type="button"
            onClick={() => {
              if (saveStatus === 'error' || saveStatus === 'offline') {
                void retrySave().then((ok) => {
                  if (ok) showToast('Saved.', 'success');
                });
              } else {
                void flushSave().then((ok) => {
                  if (ok) showToast('Saved.', 'success');
                });
              }
            }}
            aria-live="polite"
            title={
              saveStatus === 'error'
                ? saveError || 'Save failed. Click to retry.'
                : saveStatus === 'offline'
                ? saveError || 'Storage unavailable. Click to retry.'
                : 'Save now (Ctrl+S)'
            }
            className="inline-flex items-center gap-1 text-xs whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-1 rounded hover:bg-zinc-100"
          >
            {saveStatus === 'saving' ? (
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span className="hidden sm:inline">Saving...</span>
              </span>
            ) : saveStatus === 'error' ? (
              <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Save failed</span>
              </span>
            ) : saveStatus === 'offline' ? (
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <CloudOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Storage unavailable</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Check className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">Saved</span>
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center border-r border-zinc-200 pr-1.5 mr-0.5 gap-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              aria-label="Undo"
              title={`Undo (Ctrl+Z)${past.length > 0 ? ` — ${past.length} steps` : ''}`}
              className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              aria-label="Redo"
              title={`Redo (Ctrl+Shift+Z)${future.length > 0 ? ` — ${future.length} steps` : ''}`}
              className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRightOpen((o) => !o)}
            aria-label={rightOpen ? 'Hide design panel' : 'Show design panel'}
            title={rightOpen ? 'Hide Design & Settings' : 'Show Design & Settings'}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
              rightOpen && !printPreview
                ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Design</span>
          </button>

          <button
            type="button"
            onClick={() => setPrintPreview((p) => !p)}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
              printPreview
                ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            {printPreview ? 'Exit Preview' : 'Print Preview'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            aria-label="Print document"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={handleOpenExport}
            aria-label="Export PDF"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span><span className="hidden sm:inline">Export </span>PDF</span>
          </button>
        </div>
      </header>

      {/* Mobile 3-way Panel Switcher + Quick Undo/Redo (or Exit Print Preview bar) */}
      {printPreview ? (
        <div className="no-print md:hidden flex items-center justify-between bg-white border-b border-zinc-200 px-3 py-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPrintPreview(false)}
            className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Editor</span>
          </button>
          <span className="text-xs font-medium text-zinc-500">Print Preview</span>
        </div>
      ) : (
        <div className="no-print md:hidden flex items-center bg-white border-b border-zinc-200 px-2.5 py-1.5 gap-1.5 shrink-0">
          <div className="flex-1 flex items-center gap-1">
            {([
              { id: 'edit', label: 'Content' },
              { id: 'preview', label: 'Preview' },
              { id: 'design', label: 'Design' },
            ] as { id: MobileView; label: string }[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMobileView(m.id)}
                className={`flex-1 min-h-[34px] py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                  mobileView === m.id ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-0.5 pl-1 border-l border-zinc-200 shrink-0">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              aria-label="Undo"
              className="min-w-[32px] min-h-[34px] inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 rounded disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              aria-label="Redo"
              className="min-w-[32px] min-h-[34px] inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 rounded disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3-Pane Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Content & Templates */}
        {!printPreview && (
          <aside
            className={`no-print ${
              mobileView === 'edit' ? 'flex' : 'hidden'
            } md:flex flex-col w-full md:w-[320px] lg:w-[350px] xl:w-[375px] bg-[#F8F8F6] border-r border-zinc-200 shrink-0 min-h-0`}
          >
            <nav
              className="flex items-center border-b border-zinc-200 bg-white px-1 shrink-0"
              aria-label="Content and templates"
            >
              {leftTabs.map((tab) => {
                const Icon = tab.icon;
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#1E40AF] text-[#1E40AF]'
                        : 'border-transparent text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto ff-scroll p-3 pb-24 md:pb-3">
              {leftTab === 'content' && (
                <ContentPanel
                  doc={doc}
                  onUpdate={updateActiveDocument}
                  onOpenSignature={() => setSigModalOpen(true)}
                  onOpenPhotoCrop={() => setPhotoModalOpen(true)}
                />
              )}

              {leftTab === 'templates' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-zinc-600">Content is kept.</span>
                      <select
                        aria-label="Filter templates by category"
                        value={tplCategory}
                        onChange={(e) => setTplCategory(e.target.value)}
                        className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded outline-none"
                      >
                        <option value="All">All Categories</option>
                        {(doc.type === 'cover-letter'
                          ? COVER_LETTER_CATEGORY_LIST
                          : RESUME_CATEGORIES
                        ).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    {doc.type !== 'cover-letter' && (
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tplAtsOnly}
                          onChange={(e) => setTplAtsOnly(e.target.checked)}
                          className="accent-[#1E40AF]"
                        />
                        ATS-friendly single-column only
                      </label>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (doc.type === 'cover-letter') {
                          const match = findResumeTemplate(
                            findCoverLetterTemplate(doc.templateId).matchingResumeId
                          );
                          void createDocument('resume', match.id, {
                            useSampleData: true,
                            title: `${doc.personal.fullName || 'Matched'} — Resume`,
                          });
                        } else {
                          const match = findCoverLetterTemplate(
                            findResumeTemplate(doc.templateId).matchingCoverLetterId
                          );
                          void createDocument('cover-letter', match.id, {
                            useSampleData: true,
                            title: `${doc.personal.fullName || 'Matched'} — Cover Letter`,
                          });
                        }
                      }}
                      className="w-full py-1.5 px-2.5 text-[11px] font-medium text-[#1E40AF] bg-blue-50/70 border border-blue-200 rounded hover:bg-blue-50 text-left cursor-pointer"
                    >
                      {doc.type === 'cover-letter'
                        ? 'Create matching Resume from this style →'
                        : 'Create matching Cover Letter from this style →'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {filteredTemplates.slice(0, 60).map((tpl) => {
                      const active = doc.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          aria-label={`Apply ${tpl.name} (${tpl.category})`}
                          onClick={() => applyTemplate(tpl.id)}
                          className={`group text-left bg-white rounded-md border overflow-hidden transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1E40AF] ring-2 ring-blue-100'
                              : 'border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          <div className="flex justify-center bg-zinc-50 p-1.5 border-b border-zinc-100">
                            <div className="w-full overflow-hidden bg-white">
                              <TemplatePreviewThumb
                                template={tpl}
                                type={doc.type === 'cover-letter' ? 'cover-letter' : doc.type}
                                fluid
                                lazy
                              />
                            </div>
                          </div>
                          <div className="px-2 py-1.5">
                            <div className="text-[11px] font-semibold text-zinc-900 truncate">
                              {tpl.name}
                            </div>
                            <div className="text-[10px] text-zinc-500 truncate">
                              {tpl.category}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTRAL LIVE DOCUMENT CANVAS */}
        <main
          className={`${
            mobileView === 'preview' || printPreview ? 'flex' : 'hidden'
          } md:flex flex-1 flex-col min-w-0 min-h-0 relative`}
        >
          <div className="no-print h-9 md:h-10 px-2 sm:px-4 bg-[#E7E7E1] border-b border-zinc-300/60 flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-zinc-600 shrink-0">
            <span className="truncate hidden sm:inline">
              {doc.type === 'cover-letter'
                ? 'Cover Letter'
                : doc.type === 'cv'
                ? 'Curriculum Vitae'
                : 'Resume'}{' '}
              · {doc.page.size} {doc.page.orientation}
            </span>

            {/* Page Navigation */}
            <div className="flex items-center gap-1 shrink-0" aria-label="Page navigation">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="p-1 hover:bg-zinc-200 rounded disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums text-[11px] px-1">
                Page {currentPage} of {pageCount}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= pageCount}
                onClick={() => goToPage(currentPage + 1)}
                className="p-1 hover:bg-zinc-200 rounded disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                className="p-1 hover:bg-zinc-200 rounded cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                className="p-1 hover:bg-zinc-200 rounded cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const w = window.innerWidth;
                  if (w < 640) {
                    setZoom(Math.max(0.32, Math.min(0.6, Number(((w - 28) / 793.7).toFixed(2)))));
                  } else {
                    setZoom(rightOpen && w >= 1280 ? 0.72 : 0.82);
                  }
                }}
                className="text-[11px] text-zinc-700 hover:underline pl-0.5 cursor-pointer"
              >
                <span className="sm:hidden">Fit</span>
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>

          {/* Scrollable Paper Surface */}
          <div
            ref={canvasScrollRef}
            onScroll={(e) => {
              const scroller = e.currentTarget;
              const estPage = Math.max(
                1,
                Math.min(pageCount, Math.floor((scroller.scrollTop + 120) / (pageHeightPx * zoom)) + 1)
              );
              if (estPage !== currentPage) setCurrentPage(estPage);
            }}
            className="print-only-container flex-1 overflow-auto ff-scroll p-3 sm:p-8 flex justify-center items-start"
          >
            <div
              className="print-scale-reset"
              style={{
                display: 'inline-block',
                transformOrigin: 'top center',
              }}
            >
              <DocumentRenderer
                document={doc}
                zoom={printPreview ? 1 : zoom}
                showPageGuides={!printPreview}
                onPageCountChange={setPageCount}
              />
            </div>
          </div>
        </main>

        {/* RIGHT SIDEBAR: Design, Page Setup & Media */}
        {!printPreview && (
          <aside
            className={`no-print ${
              mobileView === 'design'
                ? 'flex w-full'
                : rightOpen
                ? 'hidden md:flex md:w-[270px] lg:w-[290px] xl:w-[315px]'
                : 'hidden'
            } flex-col bg-[#F8F8F6] border-l border-zinc-200 shrink-0 min-h-0`}
          >
            <nav
              className="flex items-center border-b border-zinc-200 bg-white px-1 shrink-0"
              aria-label="Design and settings"
            >
              {rightTabs.map((tab) => {
                const Icon = tab.icon;
                const active = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRightTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-1 px-1.5 py-2.5 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#1E40AF] text-[#1E40AF]'
                        : 'border-transparent text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto ff-scroll p-3 pb-24 md:pb-3">
              {rightTab === 'design' && (
                <DesignPanel
                  doc={doc}
                  onUpdate={updateActiveDocument}
                  onResetDefaults={resetDesignToDefaults}
                  recentColors={preferences.recentColors ?? []}
                  onRecordRecentColor={(hex) => void recordRecentColor(hex)}
                />
              )}
              {rightTab === 'page' && (
                <PageSetupPanel
                  doc={doc}
                  onUpdate={updateActiveDocument}
                  onRecordRecentColor={(hex) => void recordRecentColor(hex)}
                />
              )}
              {rightTab === 'media' && (
                <MediaPanel
                  doc={doc}
                  onUpdate={updateActiveDocument}
                  onOpenPhotoCrop={() => setPhotoModalOpen(true)}
                  onOpenSignature={() => setSigModalOpen(true)}
                  onOpenLogoUpload={() => setLogoModalOpen(true)}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Modals */}
      <MediaCropModal
        open={photoModalOpen}
        title="Upload & Crop Profile Photo"
        initialShape={doc.personal.photo?.shape ?? 'circle'}
        initialAspectRatio={doc.personal.photo?.aspectRatio ?? '1:1'}
        onClose={() => setPhotoModalOpen(false)}
        onSave={(dataUrl, shape, aspectRatio) => {
          updateActiveDocument((curr) => ({
            ...curr,
            personal: {
              ...curr.personal,
              photo: {
                dataUrl,
                width: curr.personal.photo?.width ?? 76,
                offsetX: 0,
                offsetY: 0,
                shape,
                aspectRatio: aspectRatio ?? curr.personal.photo?.aspectRatio ?? '1:1',
                borderWidth: curr.personal.photo?.borderWidth,
                borderColor: curr.personal.photo?.borderColor,
                borderRadius: curr.personal.photo?.borderRadius,
              },
            },
            design: {
              ...curr.design,
              photoPlacement:
                curr.design.photoPlacement === 'none'
                  ? 'top-right'
                  : curr.design.photoPlacement,
            },
          }));
          showToast('Profile photo updated.', 'success');
        }}
      />

      <MediaCropModal
        open={logoModalOpen}
        title="Add Logo or Badge Image"
        allowShape={false}
        initialShape="square"
        onClose={() => setLogoModalOpen(false)}
        onSave={(dataUrl) => {
          updateActiveDocument((curr) => ({
            ...curr,
            extraMedia: [
              ...(curr.extraMedia ?? []),
              {
                id: makeId('media'),
                label: 'Uploaded Logo',
                placement: 'header-right',
                asset: { dataUrl, width: 54, offsetX: 0, offsetY: 0 },
              },
            ],
          }));
          showToast('Image added to document.', 'success');
        }}
      />

      <SignaturePadModal
        open={sigModalOpen}
        onClose={() => setSigModalOpen(false)}
        onSave={(dataUrl) => {
          updateActiveDocument((curr) => ({
            ...curr,
            signature: {
              dataUrl,
              width:
                curr.type === 'cover-letter'
                  ? curr.coverLetter.signatureWidth || 150
                  : 130,
              offsetX: 0,
              offsetY: 0,
            },
          }));
          showToast('Signature inserted.', 'success');
        }}
      />

      <ExportModal
        open={exportModalOpen}
        doc={doc}
        onClose={() => setExportModalOpen(false)}
        onFlushSave={async () => {
          await flushSave();
        }}
        onPrintPreview={() => setPrintPreview(true)}
      />
    </div>
  );
};
