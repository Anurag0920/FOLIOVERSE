import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { flushSync } from 'react-dom';
import { FolioDocument } from '../types/document';
import { getPageDimensionsMm, sanitizeFilename } from '../utils/documentUtils';
import { applyExportOptionsToDocument, PdfExportOptions } from '../engine/exportValidation';
import { DocumentRenderer } from './DocumentRenderer';

interface PrintJob {
  doc: FolioDocument;
  options?: PdfExportOptions;
}

type Listener = (job: PrintJob | null) => void;

let currentJob: PrintJob | null = null;
let listeners = new Set<Listener>();
let activePrintLock = false;
let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

function notify(job: PrintJob | null) {
  currentJob = job;
  for (const fn of listeners) fn(job);
}

function clearPrintStyles() {
  const body = document.body;
  body.classList.remove(
    'ff-printing',
    'ff-print-no-bg',
    'ff-print-no-hf',
    'ff-print-no-pagenums'
  );
  if (fallbackTimer) {
    clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
}

/**
 * Reliable browser-native print launcher.
 * Mounts the exact target document at 1:1 scale inside a dedicated body portal
 * outside #root so toolbars, modals, overflow clipping, and mobile hidden tabs
 * never interfere with printed output.
 */
export function triggerDocumentPrint(
  doc: FolioDocument,
  options?: PdfExportOptions,
  onAfterPrint?: () => void
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (activePrintLock) return;
  activePrintLock = true;

  const effectiveDoc = options ? applyExportOptionsToDocument(doc, options) : doc;
  const dims = getPageDimensionsMm(effectiveDoc.page);

  const styleId = 'ff-dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: ${dims.widthMm}mm ${dims.heightMm}mm; margin: 0; } }`;

  // Flush React portal synchronously so the full document DOM exists before window.print()
  flushSync(() => {
    notify({ doc: effectiveDoc, options });
  });

  const body = document.body;
  body.classList.add('ff-printing');
  if (options && !options.includeBackgroundGraphics) body.classList.add('ff-print-no-bg');
  if (options && !options.includeHeadersFooters) body.classList.add('ff-print-no-hf');
  if (options && !options.includePageNumbers) body.classList.add('ff-print-no-pagenums');

  const previousTitle = document.title;
  const printableTitle = sanitizeFilename(doc.title || doc.personal.fullName || 'folioverse-document');
  if (printableTitle) {
    document.title = printableTitle;
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('afterprint', cleanup);
    document.title = previousTitle;
    clearPrintStyles();
    notify(null);
    activePrintLock = false;
    onAfterPrint?.();
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  const invokePrint = () => {
    try {
      window.print();
    } finally {
      // Safety net only if a headless/sandboxed browser never dispatches afterprint
      fallbackTimer = setTimeout(cleanup, 60_000);
    }
  };

  const portal = document.getElementById('ff-print-portal');
  const pendingImgs = portal
    ? Array.from(portal.querySelectorAll('img')).filter((img) => !img.complete)
    : [];

  if (pendingImgs.length === 0) {
    // Call synchronously inside the user gesture whenever images are already ready
    invokePrint();
  } else {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      invokePrint();
    };
    const capTimer = setTimeout(go, 1200);
    Promise.all(
      pendingImgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          })
      )
    ).finally(() => {
      clearTimeout(capTimer);
      go();
    });
  }
}

export const PrintHost: React.FC = () => {
  const [job, setJob] = useState<PrintJob | null>(currentJob);

  useEffect(() => {
    const listener: Listener = (next) => setJob(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  if (typeof document === 'undefined' || !job) return null;

  return createPortal(
    <div id="ff-print-portal" aria-hidden="true">
      <DocumentRenderer
        document={job.doc}
        zoom={1}
        showPageGuides={false}
      />
    </div>,
    document.body
  );
};
