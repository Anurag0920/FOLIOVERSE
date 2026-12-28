import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Copy,
  Download,
  FileDown,
  FilePlus2,
  FolderOpen,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DocumentType, FolioDocument } from '../types/document';
import { ExportModal } from '../components/ExportModal';
import {
  downloadBlob,
  exportDocumentsJson,
  formatRelativeTime,
  parseImportedJson,
  sanitizeFilename,
} from '../utils/documentUtils';
import { isDocumentDraft } from '../utils/draftRecovery';
import { BackButton } from '../components/BackButton';

export const MyDocumentsPage: React.FC = () => {
  const {
    documents,
    saveStatus,
    saveError,
    recoveredDraftIds,
    lastSession,
    dismissRecoveredBanner,
    retrySave,
    createDocument,
    openDocument,
    renameDocument,
    duplicateDoc,
    deleteDoc,
    importDocuments,
    showToast,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<DocumentType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'type'>('updated');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FolioDocument | null>(null);
  const [exportTarget, setExportTarget] = useState<FolioDocument | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const renameCancelledRef = useRef(false);

  useEffect(() => {
    if (!deleteTarget) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [deleteTarget]);

  const resumeTarget = useMemo(() => {
    if (recoveredDraftIds.length > 0) {
      return documents.find((d) => d.id === recoveredDraftIds[0]) ?? null;
    }
    if (lastSession?.lastDocumentId) {
      return documents.find((d) => d.id === lastSession.lastDocumentId) ?? null;
    }
    return null;
  }, [documents, recoveredDraftIds, lastSession]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...documents]
      .filter((doc) => {
        if (typeFilter !== 'all' && doc.type !== typeFilter) return false;
        if (q) {
          const hay = `${doc.title} ${doc.personal.fullName} ${doc.type}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'type') return a.type.localeCompare(b.type);
        return b.updatedAt - a.updatedAt;
      });
  }, [documents, search, typeFilter, sortBy]);

  const handleExportAll = () => {
    if (documents.length === 0) {
      showToast('No documents to export yet.', 'info');
      return;
    }
    const json = exportDocumentsJson(documents);
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, `folioverse-backup-${new Date().toISOString().slice(0, 10)}.json`);
    showToast(`Exported ${documents.length} document(s) as JSON backup.`, 'success');
  };

  const handleExportSingle = (doc: FolioDocument) => {
    const json = exportDocumentsJson([doc]);
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, `${sanitizeFilename(doc.title)}.json`);
    showToast(`Exported "${doc.title}"`, 'success');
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
        showToast('Could not save imported documents.', 'error');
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
      await renameDocument(renamingId, renameValue);
      showToast('Document renamed.', 'success');
    }
    setRenamingId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-4 sm:space-y-6">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-bold text-zinc-900">
            My Documents
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-0.5 sm:mt-1 tabular-nums">
            {documents.length} saved · Changes save automatically.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Backup All (JSON)
          </button>
          <button
            type="button"
            onClick={() => void createDocument('resume', undefined, { useSampleData: true })}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Resume
          </button>
        </div>
      </div>

      {/* Save Failure Notice */}
      {(saveStatus === 'error' || saveStatus === 'offline') && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{saveError || 'Changes could not be saved. Retry or export a JSON backup.'}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-red-300 rounded font-medium text-red-800 hover:bg-red-100 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => void retrySave()}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-red-300 rounded font-medium text-red-800 hover:bg-red-100 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Retry Save
            </button>
          </div>
        </div>
      )}

      {/* Recovered Draft / Continue Editing Bar */}
      {resumeTarget && recoveredDraftIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-950">
          <div className="min-w-0">
            <span className="font-semibold">Unsaved draft recovered: </span>
            <span className="truncate">{resumeTarget.title}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                dismissRecoveredBanner();
                openDocument(resumeTarget.id);
              }}
              className="px-3 py-1.5 bg-[#1E40AF] text-white font-medium rounded hover:bg-[#1D4ED8] cursor-pointer"
            >
              Continue Editing
            </button>
            <button
              type="button"
              aria-label="Dismiss recovery notice"
              onClick={dismissRecoveredBanner}
              className="p-1 text-blue-700 hover:bg-blue-100 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="bg-white border border-zinc-200 rounded-lg p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-md overflow-x-auto ff-no-scrollbar">
          {([
            { id: 'all', label: 'All' },
            { id: 'resume', label: 'Resumes' },
            { id: 'cv', label: 'CVs' },
            { id: 'cover-letter', label: 'Cover Letters' },
          ] as { id: DocumentType | 'all'; label: string }[]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === tab.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search documents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents…"
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-zinc-200 rounded outline-none focus:border-[#1E40AF]"
            />
          </div>
          <select
            aria-label="Sort documents"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'title' | 'type')}
            className="px-2.5 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded outline-none"
          >
            <option value="updated">Last Modified</option>
            <option value="title">Title (A–Z)</option>
            <option value="type">Type</option>
          </select>
        </div>
      </div>

      {/* Document List / Table */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-12 text-center space-y-4">
          <FolderOpen className="w-8 h-8 text-zinc-300 mx-auto" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              {documents.length === 0 ? 'No saved documents yet' : 'No matching documents'}
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              {documents.length === 0
                ? 'Create a resume, CV, or cover letter — or import an existing JSON backup.'
                : 'Try adjusting your search query or type filter.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void createDocument('resume', undefined, { useSampleData: true })}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md cursor-pointer"
            >
              Create Resume
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cv', undefined, { useSampleData: true })}
              className="px-4 py-2 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
            >
              Create CV
            </button>
            <button
              type="button"
              onClick={() => void createDocument('cover-letter', undefined, { useSampleData: true })}
              className="px-4 py-2 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
            >
              Create Cover Letter
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Compact Mobile Card List */}
          <div className="sm:hidden space-y-2.5">
            {filtered.map((doc) => {
              const typeLabel = doc.type === 'cover-letter' ? 'Cover Letter' : doc.type === 'cv' ? 'CV' : 'Resume';
              return (
                <article
                  key={`m-${doc.id}`}
                  className="bg-white border border-zinc-200 rounded-lg p-3 space-y-2.5"
                >
                  {renamingId === doc.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void commitRename();
                      }}
                    >
                      <input
                        type="text"
                        autoFocus
                        value={renameValue}
                        aria-label="New document name"
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => void commitRename()}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            renameCancelledRef.current = true;
                            setRenamingId(null);
                          }
                        }}
                        className="px-2.5 py-1.5 text-sm border border-[#1E40AF] rounded outline-none w-full"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openDocument(doc.id)}
                      className="w-full text-left cursor-pointer space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2">
                          {doc.title}
                        </h3>
                        <span className="shrink-0 text-[10px] font-medium text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded">
                          {typeLabel}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[11px] text-zinc-500">
                        <span className="truncate max-w-[140px]">{doc.personal.fullName || 'Untitled'}</span>
                        <span>·</span>
                        <span className="tabular-nums">{formatRelativeTime(doc.updatedAt)}</span>
                        {isDocumentDraft(doc) && (
                          <span className="text-[10px] font-medium text-zinc-500 border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 rounded">
                            Draft
                          </span>
                        )}
                        {recoveredDraftIds.includes(doc.id) && (
                          <span className="text-[10px] font-medium text-[#1E40AF] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                            Recovered
                          </span>
                        )}
                      </div>
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => openDocument(doc.id)}
                      className="px-3 min-h-[34px] text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded cursor-pointer"
                    >
                      Open
                    </button>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Rename ${doc.title}`}
                        onClick={() => startRename(doc)}
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Duplicate ${doc.title}`}
                        onClick={() => void duplicateDoc(doc.id)}
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Export ${doc.title} as PDF`}
                        onClick={() => setExportTarget(doc)}
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-zinc-500 hover:text-[#1E40AF] hover:bg-blue-50 rounded cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Export ${doc.title} as JSON`}
                        onClick={() => handleExportSingle(doc)}
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${doc.title}`}
                        onClick={() => setDeleteTarget(doc)}
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (unchanged) */}
          <div className="hidden sm:block bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold text-zinc-500">
                  <th className="py-2.5 px-3 lg:px-4">Document</th>
                  <th className="py-2.5 px-3 lg:px-4 hidden sm:table-cell">Type</th>
                  <th className="py-2.5 px-3 lg:px-4 hidden lg:table-cell">Page</th>
                  <th className="py-2.5 px-3 lg:px-4 hidden md:table-cell">Last Modified</th>
                  <th className="py-2.5 px-3 lg:px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-zinc-50/60 transition-colors">
                    <td className="py-3 px-3 lg:px-4 min-w-[140px]">
                      {renamingId === doc.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void commitRename();
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            aria-label="New document name"
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => void commitRename()}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                renameCancelledRef.current = true;
                                setRenamingId(null);
                              }
                            }}
                            className="px-2 py-1 text-sm border border-[#1E40AF] rounded outline-none w-full max-w-xs"
                          />
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openDocument(doc.id)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-zinc-900 group-hover:text-[#1E40AF] transition-colors">
                              {doc.title}
                            </span>
                            {isDocumentDraft(doc) && (
                              <span className="text-[11px] font-medium text-zinc-500 border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 rounded">
                                Draft
                              </span>
                            )}
                            {recoveredDraftIds.includes(doc.id) && (
                              <span className="text-[11px] font-medium text-[#1E40AF] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                                Recovered
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">
                            {doc.personal.fullName || 'Untitled'}
                          </div>
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 lg:px-4 text-xs text-zinc-600 whitespace-nowrap hidden sm:table-cell">
                      {doc.type === 'cover-letter' ? 'Cover Letter' : doc.type === 'cv' ? 'CV' : 'Resume'}
                    </td>
                    <td className="py-3 px-3 lg:px-4 text-xs text-zinc-600 font-mono tabular-nums whitespace-nowrap hidden lg:table-cell">
                      {doc.page.size} · {doc.page.orientation}
                    </td>
                    <td className="py-3 px-3 lg:px-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap hidden md:table-cell">
                      {formatRelativeTime(doc.updatedAt)}
                    </td>
                    <td className="py-3 px-3 lg:px-4">
                      <div className="flex items-center justify-end gap-0.5 lg:gap-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDocument(doc.id)}
                          className="px-2.5 py-1 text-xs font-medium text-[#1E40AF] hover:bg-blue-50 rounded cursor-pointer"
                        >
                          Open
                        </button>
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm document deletion"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="ff-modal-panel bg-white rounded-lg border border-zinc-200 max-w-sm w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-zinc-900">Delete document?</h2>
            <p className="text-sm text-zinc-600">
              “{deleteTarget.title}” will be removed permanently. Export a JSON backup first if you may need it later.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = deleteTarget.id;
                  setDeleteTarget(null);
                  await deleteDoc(id);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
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
