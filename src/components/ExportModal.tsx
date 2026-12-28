import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import { FolioDocument, Orientation, PaperSize } from '../types/document';
import { getPageDimensionsMm } from '../utils/documentUtils';
import {
  createDefaultExportOptions,
  PdfExportOptions,
  validateDocumentForExport,
} from '../engine/exportValidation';
import { triggerDocumentPrint } from './PrintHost';
import { useAppStore } from '../store/useAppStore';

interface ExportModalProps {
  open: boolean;
  doc: FolioDocument | null;
  onClose: () => void;
  onFlushSave?: () => Promise<void>;
  onPrintPreview?: () => void;
  /** True when rendered outside EditorWorkspace (e.g. MyDocumentsPage or CoverLetterStudioPage) */
  standalonePrint?: boolean;
}

const PAPER_SIZE_OPTIONS: { value: PaperSize; label: string }[] = [
  { value: 'A4', label: 'A4 (210 × 297 mm)' },
  { value: 'LETTER', label: 'US Letter (215.9 × 279.4 mm)' },
  { value: 'LEGAL', label: 'Legal (215.9 × 355.6 mm)' },
  { value: 'CUSTOM', label: 'Custom Dimensions' },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  doc,
  onClose,
  onFlushSave,
  onPrintPreview,
  standalonePrint = false,
}) => {
  const showToast = useAppStore((s) => s.showToast);

  const [options, setOptions] = useState<PdfExportOptions | null>(null);
  const [exporting, setExporting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressStep, setProgressStep] = useState('');
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    if (open && doc) {
      setOptions(createDefaultExportOptions(doc));
      setExporting(false);
      setProgressPct(0);
      setProgressStep('');
      setRuntimeError(null);
    }
  }, [open, doc]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, exporting, onClose]);

  const report = useMemo(() => {
    if (!doc || !options) return null;
    return validateDocumentForExport(doc, options);
  }, [doc, options]);

  if (!open || !doc || !options || !report) return null;

  const dims = getPageDimensionsMm({
    ...doc.page,
    size: options.pageSize,
    orientation: options.orientation,
    customWidthMm: options.customWidthMm,
    customHeightMm: options.customHeightMm,
  });

  const docTypeLabel =
    doc.type === 'cover-letter'
      ? 'Cover Letter'
      : doc.type === 'cv'
      ? 'Curriculum Vitae (CV)'
      : 'Resume';

  const handleExportPdf = async () => {
    if (exporting || !report.valid) return;
    setRuntimeError(null);
    setExporting(true);
    setProgressPct(5);
    setProgressStep('Preparing export…');
    try {
      if (onFlushSave) await onFlushSave();
      setProgressStep('Loading PDF engine…');
      const { exportDocumentAsPdf } = await import('../engine/pdfExporter');
      await exportDocumentAsPdf(doc, {
        options,
        onProgress: (pct, step) => {
          setProgressPct(pct);
          setProgressStep(step);
        },
      });
      showToast(`${docTypeLabel} PDF exported successfully.`, 'success');
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate PDF. Try Browser Print / Save as PDF instead.';
      setRuntimeError(msg);
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    if (!report.valid) return;
    // Call synchronously inside user click gesture so browsers always open the print dialog.
    // PrintHost mounts the exact document at 1:1 scale outside #root (even from My Documents / Cover Letter Studio).
    void standalonePrint;
    triggerDocumentPrint(doc, options, () => {
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Export & Print ${docTypeLabel}`}
      className="no-print ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 sm:p-4 backdrop-blur-[1px]"
      onClick={() => {
        if (!exporting) onClose();
      }}
    >
      <div
        className="ff-modal-panel bg-white rounded-lg shadow-2xl border border-zinc-200 max-w-2xl w-full max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-3 px-3.5 sm:px-5 py-3 sm:py-4 border-b border-zinc-200 bg-zinc-50/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1E40AF]">
              <FileText className="w-3.5 h-3.5" />
              <span>Export &amp; Print · {docTypeLabel}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-zinc-900 mt-0.5 truncate">
              {doc.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close export settings"
            disabled={exporting}
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 rounded cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto ff-scroll p-3.5 sm:p-5 space-y-4 sm:space-y-5">
          {/* Page Geometry */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Page Setup
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-zinc-600">
                {dims.widthMm} × {dims.heightMm} mm
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="exp-page-size" className="block text-[11px] font-medium text-zinc-700 mb-1">
                  Page Size
                </label>
                <select
                  id="exp-page-size"
                  value={options.pageSize}
                  onChange={(e) => setOptions({ ...options, pageSize: e.target.value as PaperSize })}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
                >
                  {PAPER_SIZE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                  Orientation
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-0.5 bg-zinc-100 rounded-md">
                  {(['portrait', 'landscape'] as Orientation[]).map((orient) => (
                    <button
                      key={orient}
                      type="button"
                      onClick={() => setOptions({ ...options, orientation: orient })}
                      className={`py-1.5 text-xs font-medium capitalize rounded transition-colors cursor-pointer ${
                        options.orientation === orient
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {orient}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {options.pageSize === 'CUSTOM' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="exp-custom-w" className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Custom Width (mm)
                  </label>
                  <input
                    id="exp-custom-w"
                    type="number"
                    min={100}
                    max={500}
                    value={options.customWidthMm}
                    onChange={(e) =>
                      setOptions({ ...options, customWidthMm: Number(e.target.value) || 0 })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label htmlFor="exp-custom-h" className="block text-[11px] font-medium text-zinc-700 mb-1">
                    Custom Height (mm)
                  </label>
                  <input
                    id="exp-custom-h"
                    type="number"
                    min={100}
                    max={600}
                    value={options.customHeightMm}
                    onChange={(e) =>
                      setOptions({ ...options, customHeightMm: Number(e.target.value) || 0 })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="exp-page-range" className="block text-[11px] font-medium text-zinc-700 mb-1">
                Page Range (Vector PDF)
              </label>
              <input
                id="exp-page-range"
                type="text"
                value={options.pageRange}
                onChange={(e) => setOptions({ ...options, pageRange: e.target.value })}
                placeholder="all (or e.g. 1-2, 4)"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-zinc-200 rounded-md outline-none focus:border-[#1E40AF]"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Use <span className="font-mono">all</span> to export every page, or specific pages such as <span className="font-mono">1-2</span> or <span className="font-mono">1, 3</span>.
              </p>
            </div>
          </section>

          {/* Content & Appearance Toggles */}
          <section className="space-y-2.5 pt-3 border-t border-zinc-200">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Output Options
            </h3>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-xs text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includePageNumbers}
                  onChange={(e) => setOptions({ ...options, includePageNumbers: e.target.checked })}
                  className="mt-0.5 accent-[#1E40AF]"
                />
                <span>
                  <span className="font-medium block">Include page numbers</span>
                  <span className="text-[11px] text-zinc-500">
                    Adds configured page numbering in the document footer.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeHeadersFooters}
                  onChange={(e) => setOptions({ ...options, includeHeadersFooters: e.target.checked })}
                  className="mt-0.5 accent-[#1E40AF]"
                />
                <span>
                  <span className="font-medium block">Include running headers &amp; footers</span>
                  <span className="text-[11px] text-zinc-500">
                    Exports your configured header text, document title, footer note, and contact line.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeBackgroundGraphics}
                  onChange={(e) =>
                    setOptions({ ...options, includeBackgroundGraphics: e.target.checked })
                  }
                  className="mt-0.5 accent-[#1E40AF]"
                />
                <span>
                  <span className="font-medium block">Include background graphics &amp; fills</span>
                  <span className="text-[11px] text-zinc-500">
                    Turn off for ink-saving white pages while preserving text, rules, and borders.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* Font Handling Transparency */}
          <section className="space-y-2 pt-3 border-t border-zinc-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <Info className="w-3.5 h-3.5" />
              <span>Font Handling</span>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-md divide-y divide-zinc-200/80 text-[11px]">
              {report.fonts.map((f) => (
                <div key={f.role} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-semibold text-zinc-800">{f.role}: </span>
                    <span className="text-zinc-700">{f.requestedFamily}</span>
                    <span className="text-zinc-400 mx-1.5">→</span>
                    <span className="font-mono text-zinc-800">{f.pdfStandardFont}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              Vector PDF export creates searchable, selectable text with clickable links using standard PDF fonts (custom web fonts are not embedded). Choose <strong>Print / Save as PDF</strong> for exact browser font rendering.
            </p>
          </section>

          {/* Validation Summary */}
          {(report.errors.length > 0 || report.warnings.length > 0 || runtimeError) && (
            <section className="space-y-2 pt-3 border-t border-zinc-200">
              {runtimeError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-900"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{runtimeError}</span>
                </div>
              )}
              {report.errors.map((err) => (
                <div
                  key={err.code}
                  role="alert"
                  className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-900"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
                  <span>{err.message}</span>
                </div>
              ))}
              {report.warnings.map((warn) => (
                <div
                  key={warn.code}
                  className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-md text-[11px] text-amber-900"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>{warn.message}</span>
                </div>
              ))}
            </section>
          )}

          {report.valid && report.warnings.length === 0 && !runtimeError && (
            <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-[11px] text-emerald-900">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
              <span>Ready to export or print.</span>
            </div>
          )}

          {/* Export Progress Bar */}
          {exporting && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-[11px] text-zinc-700">
                <span>{progressStep || 'Exporting PDF…'}</span>
                <span className="font-mono tabular-nums">{progressPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E40AF] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <footer className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-3.5 sm:px-5 py-3 sm:py-3.5 border-t border-zinc-200 bg-zinc-50/70">
          <div className="flex items-center gap-2">
            {onPrintPreview && (
              <button
                type="button"
                disabled={exporting}
                onClick={() => {
                  onClose();
                  onPrintPreview();
                }}
                className="w-full sm:w-auto px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md hover:bg-zinc-100 cursor-pointer disabled:opacity-40"
              >
                Print Preview
              </button>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center gap-2">
            <button
              type="button"
              disabled={!report.valid || exporting}
              onClick={handlePrint}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              disabled={!report.valid || exporting}
              onClick={() => void handleExportPdf()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md cursor-pointer disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exporting ? 'Exporting…' : 'Export Vector PDF'}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
