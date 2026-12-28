import { DocumentType, FolioDocument } from '../types/document';

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error' | 'offline';

export const EDITOR_SESSION_KEY = 'folioverse-editor-session';
export const EMERGENCY_DRAFTS_KEY = 'folioverse-emergency-drafts';
// Keep emergency localStorage snapshots bounded so media-heavy docs never exhaust quota.
const MAX_EMERGENCY_JSON_BYTES = 1_500_000;

export interface EditorSessionSnapshot {
  lastDocumentId: string | null;
  lastDocumentType: DocumentType;
  lastTemplateId: string;
  lastOpenedAt: number;
  leftTab?: 'content' | 'templates';
  rightTab?: 'design' | 'page' | 'media';
  zoom?: number;
  currentPage?: number;
}

export interface EmergencyDraftRecord {
  documentId: string;
  updatedAt: number;
  document: FolioDocument;
}

export interface ReconcileResult {
  mergedDocs: FolioDocument[];
  recoveredIds: string[];
  toPersist: FolioDocument[];
  staleEmergencyIds: string[];
}

export function isValidDocumentShape(val: unknown): val is FolioDocument {
  if (!val || typeof val !== 'object') return false;
  const doc = val as Partial<FolioDocument>;
  if (typeof doc.id !== 'string' || doc.id.trim().length === 0) return false;
  if (!doc.type || !['resume', 'cv', 'cover-letter'].includes(doc.type)) return false;
  if (typeof doc.title !== 'string') return false;
  if (typeof doc.templateId !== 'string' || doc.templateId.trim().length === 0) return false;
  if (typeof doc.updatedAt !== 'number' || !Number.isFinite(doc.updatedAt)) return false;
  if (!doc.personal || typeof doc.personal !== 'object') return false;
  if (!Array.isArray(doc.sections)) return false;
  if (!doc.coverLetter || typeof doc.coverLetter !== 'object') return false;
  if (!doc.design || typeof doc.design !== 'object') return false;
  if (!doc.page || typeof doc.page !== 'object') return false;
  return true;
}

export function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__folioverse_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

export function loadEditorSession(): EditorSessionSnapshot | null {
  try {
    if (!isLocalStorageAvailable()) return null;
    const raw = window.localStorage.getItem(EDITOR_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EditorSessionSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.lastDocumentType || !['resume', 'cv', 'cover-letter'].includes(parsed.lastDocumentType)) {
      return null;
    }
    return {
      lastDocumentId: typeof parsed.lastDocumentId === 'string' ? parsed.lastDocumentId : null,
      lastDocumentType: parsed.lastDocumentType,
      lastTemplateId: typeof parsed.lastTemplateId === 'string' ? parsed.lastTemplateId : '',
      lastOpenedAt: typeof parsed.lastOpenedAt === 'number' ? parsed.lastOpenedAt : Date.now(),
      leftTab: parsed.leftTab === 'templates' ? 'templates' : 'content',
      rightTab:
        parsed.rightTab === 'page' || parsed.rightTab === 'media' ? parsed.rightTab : 'design',
      zoom:
        typeof parsed.zoom === 'number' && Number.isFinite(parsed.zoom)
          ? Math.min(1.4, Math.max(0.35, parsed.zoom))
          : undefined,
      currentPage:
        typeof parsed.currentPage === 'number' && Number.isFinite(parsed.currentPage) && parsed.currentPage >= 1
          ? Math.floor(parsed.currentPage)
          : 1,
    };
  } catch {
    return null;
  }
}

export function saveEditorSession(snapshot: EditorSessionSnapshot): void {
  try {
    if (!isLocalStorageAvailable()) return;
    window.localStorage.setItem(EDITOR_SESSION_KEY, JSON.stringify(snapshot));
  } catch {
    // Non-fatal: session restoration hint only
  }
}

export function clearEditorSession(): void {
  try {
    if (!isLocalStorageAvailable()) return;
    window.localStorage.removeItem(EDITOR_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function loadEmergencyDrafts(): Record<string, EmergencyDraftRecord> {
  try {
    if (!isLocalStorageAvailable()) return {};
    const raw = window.localStorage.getItem(EMERGENCY_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, EmergencyDraftRecord> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue;
      const rec = value as Partial<EmergencyDraftRecord>;
      if (
        typeof rec.documentId === 'string' &&
        typeof rec.updatedAt === 'number' &&
        isValidDocumentShape(rec.document) &&
        rec.document.id === key
      ) {
        clean[key] = {
          documentId: rec.documentId,
          updatedAt: rec.updatedAt,
          document: rec.document,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveEmergencyDraft(doc: FolioDocument): boolean {
  try {
    if (!isLocalStorageAvailable() || !isValidDocumentShape(doc)) return false;
    const all = loadEmergencyDrafts();
    const record: EmergencyDraftRecord = {
      documentId: doc.id,
      updatedAt: doc.updatedAt,
      document: doc,
    };
    const next = { ...all, [doc.id]: record };
    const serialized = JSON.stringify(next);
    if (serialized.length > MAX_EMERGENCY_JSON_BYTES) {
      // Try storing only this document so recovery stays focused on the active edit
      const single = JSON.stringify({ [doc.id]: record });
      if (single.length > MAX_EMERGENCY_JSON_BYTES) return false;
      window.localStorage.setItem(EMERGENCY_DRAFTS_KEY, single);
      return true;
    }
    window.localStorage.setItem(EMERGENCY_DRAFTS_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function removeEmergencyDraft(documentId: string, upToTimestamp?: number): void {
  try {
    if (!isLocalStorageAvailable()) return;
    const all = loadEmergencyDrafts();
    const existing = all[documentId];
    if (!existing) return;
    if (upToTimestamp !== undefined && existing.updatedAt > upToTimestamp) {
      return; // A newer unsaved draft arrived while saving; keep it.
    }
    delete all[documentId];
    if (Object.keys(all).length === 0) {
      window.localStorage.removeItem(EMERGENCY_DRAFTS_KEY);
    } else {
      window.localStorage.setItem(EMERGENCY_DRAFTS_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignore
  }
}

export function clearEmergencyDrafts(): void {
  try {
    if (!isLocalStorageAvailable()) return;
    window.localStorage.removeItem(EMERGENCY_DRAFTS_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Reconciles IndexedDB documents with any emergency drafts written during a crash,
 * abrupt tab close, or temporary storage failure.
 * - Never creates duplicate documents (matched strictly by `doc.id`).
 * - Never overwrites a newer version with an older draft.
 */
export function reconcileDrafts(
  dbDocs: FolioDocument[],
  emergencyDrafts: Record<string, EmergencyDraftRecord>
): ReconcileResult {
  const byId = new Map<string, FolioDocument>();
  for (const doc of dbDocs) {
    if (!isValidDocumentShape(doc)) continue;
    const existing = byId.get(doc.id);
    if (!existing || doc.updatedAt >= existing.updatedAt) {
      byId.set(doc.id, doc);
    }
  }

  const recoveredIds: string[] = [];
  const toPersist: FolioDocument[] = [];
  const staleEmergencyIds: string[] = [];

  for (const [id, rec] of Object.entries(emergencyDrafts)) {
    if (!isValidDocumentShape(rec.document)) {
      staleEmergencyIds.push(id);
      continue;
    }
    const existing = byId.get(id);
    if (!existing || rec.document.updatedAt > existing.updatedAt) {
      byId.set(id, rec.document);
      recoveredIds.push(id);
      toPersist.push(rec.document);
    } else {
      staleEmergencyIds.push(id);
    }
  }

  const mergedDocs = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  return { mergedDocs, recoveredIds, toPersist, staleEmergencyIds };
}

/**
 * Identifies unfinished documents so My Documents can label drafts accurately
 * without storing redundant flags or creating false duplicates.
 */
export function isDocumentDraft(doc: FolioDocument): boolean {
  const titleLower = (doc.title || '').trim().toLowerCase();
  if (titleLower.startsWith('untitled') || titleLower === 'new cover letter' || titleLower === 'new resume' || titleLower === 'new cv') {
    return true;
  }
  const hasName = (doc.personal?.fullName || '').trim().length > 0;
  if (!hasName) return true;

  if (doc.type === 'cover-letter') {
    const plainBody = (doc.coverLetter?.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return plainBody.length < 40;
  }

  const hasContent = doc.sections.some((s) => {
    const bodyText = (s.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (bodyText.length > 0) return true;
    return s.entries.some(
      (e) =>
        (e.title || '').trim().length > 0 ||
        (e.subtitle || '').trim().length > 0 ||
        (e.description || '').replace(/<[^>]+>/g, ' ').trim().length > 0
    );
  });
  return !hasContent;
}

/**
 * Guarantees strictly increasing timestamps even when rapid edits happen
 * within the same millisecond so newer edits never tie with older writes.
 */
export function nextMonotonicTimestamp(prevUpdatedAt: number, now = Date.now()): number {
  const safePrev = Number.isFinite(prevUpdatedAt) ? prevUpdatedAt : 0;
  return Math.max(now, safePrev + 1);
}

/**
 * Prevents an older save or flush operation from overwriting a newer queued draft.
 */
export function shouldQueueDraft(
  existing: FolioDocument | undefined,
  incoming: FolioDocument
): boolean {
  if (!existing) return true;
  return incoming.updatedAt >= existing.updatedAt;
}

/**
 * Distinguishes genuine browser storage unavailability from normal network offline state.
 */
export function isStorageUnavailableError(err: unknown): boolean {
  if (!isIndexedDbAvailable()) return true;
  const name = err instanceof Error ? err.name : '';
  return name === 'SecurityError' || name === 'InvalidStateError' || name === 'UnknownError';
}

