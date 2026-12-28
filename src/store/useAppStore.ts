import { create } from 'zustand';
import {
  AppRoute,
  DocumentType,
  FolioDocument,
  ResumeCategory,
  WorkspacePreferences,
} from '../types/document';
import {
  clearAllStorage,
  DEFAULT_PREFERENCES,
  deleteDocumentFromDb,
  getAllDocuments,
  getPreferences,
  saveDocumentToDb,
  savePreferences,
} from '../db/database';
import {
  createDocumentFromTemplate,
  duplicateDocument,
  parseRouteFromHash,
  routeToHash,
} from '../utils/documentUtils';
import {
  createInitialNavHistory,
  NavHistoryState,
  pushNavHistory,
  resolveBackAction,
  syncNavHistoryOnHashChange,
} from '../utils/navigationHistory';
import {
  resetDocumentToTemplateDefaults,
  switchTemplatePreservingContent,
} from '../engine/templateEngine';

import {
  clearEditorSession,
  clearEmergencyDrafts,
  EditorSessionSnapshot,
  isIndexedDbAvailable,
  isLocalStorageAvailable,
  isStorageUnavailableError,
  isValidDocumentShape,
  loadEditorSession,
  loadEmergencyDrafts,
  nextMonotonicTimestamp,
  reconcileDrafts,
  removeEmergencyDraft,
  saveEditorSession,
  saveEmergencyDraft,
  SaveStatus,
  shouldQueueDraft,
} from '../utils/draftRecovery';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const MAX_HISTORY = 50;
const HISTORY_COALESCE_MS = 700;
const AUTOSAVE_DEBOUNCE_MS = 400;
const RETRY_DELAY_MS = 5000;

const pendingSaveMap = new Map<string, FolioDocument>();
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
const inFlightIds = new Set<string>();
const deletedIds = new Set<string>();
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let lastHistoryGroup: string | null = null;
let lastHistoryTimestamp = 0;

function isOfflineOrUnavailableError(err: unknown): boolean {
  return isStorageUnavailableError(err);
}

function formatStorageError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'QuotaExceededError') {
    return 'Storage is full. Remove large images or unused documents, or export a JSON backup.';
  }
  if (err instanceof Error && err.message.includes('Document data is invalid')) {
    return 'Document data is invalid and could not be saved. Your current edits remain open.';
  }
  if (!isIndexedDbAvailable() || name === 'SecurityError') {
    return 'Storage is unavailable in this browser session. Export a JSON backup to keep your work.';
  }
  return 'Could not save changes. Your edits remain open in memory—retry or export a JSON backup.';
}

interface AppState {
  route: AppRoute;
  navHistory: NavHistoryState;
  documents: FolioDocument[];
  activeDocumentId: string | null;
  preferences: WorkspacePreferences;
  initialized: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  recoveredDraftIds: string[];
  lastSession: EditorSessionSnapshot | null;
  past: FolioDocument[];
  future: FolioDocument[];
  toast: ToastMessage | null;

  // Actions
  init: () => Promise<void>;
  navigate: (route: AppRoute, options?: { replace?: boolean }) => void;
  syncRouteFromHash: (route: AppRoute) => void;
  goBack: (fallback?: AppRoute) => void;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
  dismissRecoveredBanner: () => void;
  recordEditorSession: (partial: Partial<EditorSessionSnapshot>) => void;
  setConnectivityStatus: (online: boolean) => void;

  createDocument: (
    type: DocumentType,
    templateId?: string,
    options?: { useSampleData?: boolean; title?: string; openAfter?: boolean }
  ) => Promise<FolioDocument>;
  openDocument: (id: string) => void;
  updateActiveDocument: (
    updater: (doc: FolioDocument) => FolioDocument,
    recordHistory?: boolean,
    historyGroup?: string
  ) => void;
  applyTemplate: (templateId: string, options?: { applySectionOrder?: boolean }) => void;
  resetDesignToDefaults: () => void;
  recordRecentTemplate: (templateId: string) => Promise<void>;
  recordRecentColor: (hex: string) => Promise<void>;
  undo: () => void;
  redo: () => void;
  renameDocument: (id: string, title: string) => Promise<void>;
  duplicateDoc: (id: string) => Promise<FolioDocument | null>;
  deleteDoc: (id: string) => Promise<void>;
  importDocuments: (docs: FolioDocument[]) => Promise<number>;
  updatePreferences: (partial: Partial<WorkspacePreferences>) => Promise<void>;
  resetAllData: () => Promise<void>;
  flushSave: (options?: { silent?: boolean }) => Promise<boolean>;
  retrySave: () => Promise<boolean>;
  hasPendingChanges: () => boolean;
}

function clearRetryTimer() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function scheduleRetry(retryFn: () => Promise<boolean>) {
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (pendingSaveMap.size > 0) {
      void retryFn();
    }
  }, RETRY_DELAY_MS);
}

async function persistDocument(
  doc: FolioDocument,
  setState: (partial: Partial<AppState>) => void,
  getState: () => AppState,
  options?: { silent?: boolean }
): Promise<boolean> {
  if (deletedIds.has(doc.id)) {
    pendingSaveMap.delete(doc.id);
    removeEmergencyDraft(doc.id);
    return true;
  }

  if (!isValidDocumentShape(doc)) {
    const msg = 'Document data is invalid and could not be saved. Your current edits remain open.';
    setState({ saveStatus: 'error', saveError: msg });
    if (!options?.silent) getState().showToast(msg, 'error');
    return false;
  }

  if (inFlightIds.has(doc.id)) {
    const existing = pendingSaveMap.get(doc.id);
    if (shouldQueueDraft(existing, doc)) {
      pendingSaveMap.set(doc.id, doc);
    }
    return true;
  }

  inFlightIds.add(doc.id);
  let ok = true;
  try {
    await saveDocumentToDb(doc);

    // If the document was deleted while this write was in flight, clean it up instead of resurrecting it.
    if (deletedIds.has(doc.id)) {
      pendingSaveMap.delete(doc.id);
      removeEmergencyDraft(doc.id);
      try {
        await deleteDocumentFromDb(doc.id);
      } catch {
        // Ignore cleanup failure after deletion
      }
      return true;
    }

    removeEmergencyDraft(doc.id, doc.updatedAt);

    const queued = pendingSaveMap.get(doc.id);
    if (queued && queued.updatedAt <= doc.updatedAt) {
      pendingSaveMap.delete(doc.id);
    }

    if (pendingSaveMap.size === 0 && saveTimers.size === 0) {
      clearRetryTimer();
      setState({
        saveStatus: isIndexedDbAvailable() ? 'saved' : 'offline',
        saveError: null,
        lastSavedAt: Date.now(),
      });
    } else if (queued && queued.updatedAt > doc.updatedAt) {
      setState({ saveStatus: 'saving', saveError: null });
    }
  } catch (err) {
    ok = false;
    if (!deletedIds.has(doc.id)) {
      const existing = pendingSaveMap.get(doc.id);
      const latest = shouldQueueDraft(existing, doc) ? doc : existing!;
      pendingSaveMap.set(doc.id, latest);
      saveEmergencyDraft(latest);
      const msg = formatStorageError(err);
      const status: SaveStatus = isOfflineOrUnavailableError(err) ? 'offline' : 'error';
      setState({ saveStatus: status, saveError: msg });
      if (!options?.silent) getState().showToast(msg, 'error');
      scheduleRetry(() => getState().flushSave({ silent: true }));
    }
  } finally {
    inFlightIds.delete(doc.id);
    const nextQueued = pendingSaveMap.get(doc.id);
    if (ok && nextQueued && !deletedIds.has(doc.id) && nextQueued.updatedAt > doc.updatedAt) {
      void persistDocument(nextQueued, setState, getState, options);
    }
  }
  return ok;
}

function scheduleAutosave(
  doc: FolioDocument,
  setState: (partial: Partial<AppState>) => void,
  getState: () => AppState
) {
  if (deletedIds.has(doc.id)) return;
  const existing = pendingSaveMap.get(doc.id);
  if (shouldQueueDraft(existing, doc)) {
    pendingSaveMap.set(doc.id, doc);
    // Best-effort synchronous crash snapshot before debounce expires.
    saveEmergencyDraft(doc);
  }

  const existingTimer = saveTimers.get(doc.id);
  if (existingTimer) clearTimeout(existingTimer);

  setState({ saveStatus: 'saving', saveError: null });

  const timer = setTimeout(() => {
    saveTimers.delete(doc.id);
    const toSave = pendingSaveMap.get(doc.id);
    if (!toSave) return;
    void persistDocument(toSave, setState, getState);
  }, AUTOSAVE_DEBOUNCE_MS);
  saveTimers.set(doc.id, timer);
}

function migrateUnmodifiedSampleDoc(doc: FolioDocument): FolioDocument | null {
  const isUnmodifiedSamplePerson =
    doc.personal.fullName === 'Maya Linwood' &&
    doc.personal.email === 'maya.linwood@example.com';
  if (!isUnmodifiedSamplePerson) return null;

  const nextPersonal = { ...doc.personal };
  nextPersonal.fullName = 'Jane Doe';
  nextPersonal.email = 'jane.doe@example.com';
  if (nextPersonal.website === 'mayalinwood.design') nextPersonal.website = 'janedoe.design';
  if (nextPersonal.linkedin === 'linkedin.com/in/mayalinwood') nextPersonal.linkedin = 'linkedin.com/in/janedoe';
  if (nextPersonal.github === 'github.com/mayalinwood') nextPersonal.github = 'github.com/janedoe';

  const nextTitle =
    doc.title === 'Maya Linwood — Product Designer Resume'
      ? 'Jane Doe — Product Designer Resume'
      : doc.title;

  const nextSections = doc.sections.map((section) => {
    let sectionChanged = false;
    const rawBody = section.body ?? '';
    const nextBody = rawBody
      .replaceAll('Advisor: Prof. H. Lindqvist.', '')
      .replaceAll('Linwood M.', 'Doe J.');
    if (nextBody !== rawBody) sectionChanged = true;

    const nextEntries = section.entries.map((entry) => {
      let entryChanged = false;
      const next = { ...entry };
      if (next.link === 'github.com/mayalinwood/tokenbridge') {
        next.link = 'github.com/janedoe/tokenbridge';
        entryChanged = true;
      }
      if (next.title === 'Prof. Henrik Lindqvist') {
        next.title = 'Available upon request';
        next.subtitle = 'Academic & Professional References';
        next.location = '';
        next.description = '<p>Academic and professional references provided on request.</p>';
        entryChanged = true;
      }
      if (next.description && next.description.includes('Linwood M.')) {
        next.description = next.description.replaceAll('Linwood M.', 'Doe J.');
        entryChanged = true;
      }
      if (next.description && next.description.includes('Advisor: Prof. H. Lindqvist.')) {
        next.description = next.description.replaceAll('Advisor: Prof. H. Lindqvist.', '');
        entryChanged = true;
      }
      if (entryChanged) sectionChanged = true;
      return entryChanged ? next : entry;
    });

    if (!sectionChanged) return section;
    return {
      ...section,
      ...(section.body !== undefined ? { body: nextBody } : {}),
      entries: nextEntries,
    };
  });

  const nextCoverLetter = { ...doc.coverLetter };
  if (nextCoverLetter.recipientName === 'Daniel Mercer') nextCoverLetter.recipientName = 'Hiring Manager';
  if (nextCoverLetter.greeting === 'Dear Mr. Mercer,') nextCoverLetter.greeting = 'Dear Hiring Manager,';
  if (nextCoverLetter.signatureText === 'Maya Linwood') nextCoverLetter.signatureText = 'Jane Doe';

  return {
    ...doc,
    title: nextTitle,
    personal: nextPersonal,
    sections: nextSections,
    coverLetter: nextCoverLetter,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  route: parseRouteFromHash(typeof window !== 'undefined' ? window.location.hash : ''),
  navHistory: createInitialNavHistory(),
  documents: [],
  activeDocumentId: null,
  preferences: DEFAULT_PREFERENCES,
  initialized: false,
  saveStatus: 'saved',
  saveError: null,
  lastSavedAt: null,
  recoveredDraftIds: [],
  lastSession: null,
  past: [],
  future: [],
  toast: null,

  init: async () => {
    if (get().initialized) return;
    const savedSession = loadEditorSession();
    const storageReady = isIndexedDbAvailable();
    const emergencyDrafts = loadEmergencyDrafts();

    try {
      const [docs, prefs] = storageReady
        ? await Promise.all([getAllDocuments(), getPreferences()])
        : [[], DEFAULT_PREFERENCES];

      // Reconcile any newer emergency drafts saved before a crash or failed write
      const { mergedDocs, recoveredIds, toPersist, staleEmergencyIds } = reconcileDrafts(
        docs,
        emergencyDrafts
      );
      for (const staleId of staleEmergencyIds) {
        removeEmergencyDraft(staleId);
      }

      let seededDocs = mergedDocs;
      // Seed one sample resume and one sample cover letter on very first load
      if (seededDocs.length === 0) {
        const starterResume = createDocumentFromTemplate('resume', prefs.defaultResumeTemplateId, {
          useSampleData: true,
          title: 'Jane Doe — Product Designer Resume',
          defaultPaperSize: prefs.defaultPaperSize,
          defaultMarginMm: prefs.defaultMarginMm,
        });
        const starterCover = createDocumentFromTemplate('cover-letter', prefs.defaultCoverLetterTemplateId, {
          useSampleData: true,
          title: 'Redwood Software — Cover Letter',
          defaultPaperSize: prefs.defaultPaperSize,
          defaultMarginMm: prefs.defaultMarginMm,
        });
        if (storageReady) {
          await saveDocumentToDb(starterResume);
          await saveDocumentToDb(starterCover);
        }
        seededDocs = [starterResume, starterCover];
      } else {
        // Persist any recovered drafts and safely migrate unmodified built-in sample documents
        const finalized: FolioDocument[] = [];
        for (const doc of seededDocs) {
          const migrated = migrateUnmodifiedSampleDoc(doc);
          const candidate = migrated ?? doc;
          const needsPersist = Boolean(migrated) || toPersist.some((r) => r.id === doc.id);
          if (needsPersist && storageReady) {
            try {
              await saveDocumentToDb(candidate);
              removeEmergencyDraft(candidate.id, candidate.updatedAt);
            } catch {
              pendingSaveMap.set(candidate.id, candidate);
            }
          }
          finalized.push(candidate);
        }
        seededDocs = finalized;
      }

      const route = parseRouteFromHash(window.location.hash);
      const preferredId =
        route.page === 'editor' && seededDocs.some((d) => d.id === route.documentId)
          ? route.documentId
          : savedSession?.lastDocumentId && seededDocs.some((d) => d.id === savedSession.lastDocumentId)
          ? savedSession.lastDocumentId
          : seededDocs[0]?.id ?? null;

      const initialStatus: SaveStatus = !storageReady
        ? 'offline'
        : pendingSaveMap.size > 0
        ? 'error'
        : 'saved';

      set({
        documents: seededDocs,
        preferences: prefs,
        activeDocumentId: preferredId,
        route,
        initialized: true,
        saveStatus: initialStatus,
        saveError: !storageReady
          ? 'Storage is unavailable in this browser session. Export a JSON backup to keep your work.'
          : null,
        recoveredDraftIds: recoveredIds,
        lastSession: savedSession,
        lastSavedAt: seededDocs[0]?.updatedAt ?? null,
      });

      if (recoveredIds.length > 0) {
        get().showToast(
          recoveredIds.length === 1
            ? 'Recovered unsaved draft changes.'
            : `Recovered ${recoveredIds.length} unsaved drafts.`,
          'info'
        );
      } else if (!storageReady) {
        get().showToast(
          'Storage is unavailable in this browser session. Export a JSON backup to keep your work.',
          'error'
        );
      }
    } catch (err) {
      // Fallback: still expose any valid emergency drafts in memory so user work is recoverable
      const { mergedDocs, recoveredIds } = reconcileDrafts([], emergencyDrafts);
      const route = parseRouteFromHash(window.location.hash);
      const msg = formatStorageError(err);
      set({
        documents: mergedDocs,
        activeDocumentId: mergedDocs[0]?.id ?? null,
        route,
        initialized: true,
        recoveredDraftIds: recoveredIds,
        lastSession: savedSession,
        saveStatus: isOfflineOrUnavailableError(err) ? 'offline' : 'error',
        saveError: msg,
      });
      get().showToast(msg, 'error');
    }
  },

  navigate: (route, options) => {
    if (pendingSaveMap.size > 0) {
      void get().flushSave({ silent: true });
    }
    const currentRoute = get().route;
    const hash = routeToHash(route);
    const nextHistory = options?.replace
      ? get().navHistory
      : pushNavHistory(get().navHistory, currentRoute, route);

    if (typeof window !== 'undefined' && window.location.hash !== hash) {
      if (options?.replace) {
        window.history.replaceState(null, '', hash);
      } else {
        window.location.hash = hash;
      }
    }
    const nextState: Partial<AppState> = { route, navHistory: nextHistory };
    if (route.page === 'editor') {
      nextState.activeDocumentId = route.documentId;
      nextState.past = [];
      nextState.future = [];
      lastHistoryGroup = null;
      lastHistoryTimestamp = 0;

      const doc = get().documents.find((d) => d.id === route.documentId);
      if (doc) {
        const snapshot: EditorSessionSnapshot = {
          ...(get().lastSession ?? {
            lastDocumentId: doc.id,
            lastDocumentType: doc.type,
            lastTemplateId: doc.templateId,
            lastOpenedAt: Date.now(),
          }),
          lastDocumentId: doc.id,
          lastDocumentType: doc.type,
          lastTemplateId: doc.templateId,
          lastOpenedAt: Date.now(),
        };
        saveEditorSession(snapshot);
        nextState.lastSession = snapshot;
      }
    }
    set(nextState);
    if (typeof window !== 'undefined' && routeToHash(currentRoute) !== hash) {
      window.scrollTo({ top: 0 });
    }
  },

  syncRouteFromHash: (route) => {
    const currentRoute = get().route;
    if (routeToHash(currentRoute) === routeToHash(route)) {
      return;
    }
    if (pendingSaveMap.size > 0) {
      void get().flushSave({ silent: true });
    }
    const nextHistory = syncNavHistoryOnHashChange(get().navHistory, currentRoute, route);
    const nextState: Partial<AppState> = { route, navHistory: nextHistory };
    if (route.page === 'editor') {
      nextState.activeDocumentId = route.documentId;
      nextState.past = [];
      nextState.future = [];
      lastHistoryGroup = null;
      lastHistoryTimestamp = 0;
    }
    set(nextState);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  },

  goBack: (fallback) => {
    if (pendingSaveMap.size > 0) {
      void get().flushSave({ silent: true });
    }
    const action = resolveBackAction(get().navHistory, get().route, fallback);
    if (action.type === 'history-back' && typeof window !== 'undefined') {
      window.history.back();
      return;
    }
    const target = action.type === 'fallback' ? action.target : fallback ?? { page: 'home' };
    get().navigate(target);
  },

  showToast: (message, tone = 'info') => {
    const id = String(Date.now());
    set({ toast: { id, message, tone } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3600);
  },

  dismissToast: () => set({ toast: null }),

  dismissRecoveredBanner: () => set({ recoveredDraftIds: [] }),

  recordEditorSession: (partial) => {
    const { lastSession, activeDocumentId, documents } = get();
    const activeDoc = activeDocumentId
      ? documents.find((d) => d.id === activeDocumentId) ?? null
      : null;
    const base: EditorSessionSnapshot = lastSession ?? {
      lastDocumentId: activeDoc?.id ?? null,
      lastDocumentType: activeDoc?.type ?? 'resume',
      lastTemplateId: activeDoc?.templateId ?? '',
      lastOpenedAt: Date.now(),
    };
    const next: EditorSessionSnapshot = {
      ...base,
      ...partial,
      lastOpenedAt: Date.now(),
    };
    saveEditorSession(next);
    set({ lastSession: next });
  },

  setConnectivityStatus: (online) => {
    // Browser storage remains usable offline; only mark unavailable when IndexedDB itself is missing.
    if (!isIndexedDbAvailable()) {
      set({ saveStatus: 'offline' });
      return;
    }
    if (online && pendingSaveMap.size > 0) {
      void get().flushSave({ silent: true });
    }
  },

  createDocument: async (type, templateId, options = {}) => {
    const { preferences, documents } = get();
    const chosenTemplateId =
      templateId ??
      (type === 'resume'
        ? preferences.defaultResumeTemplateId
        : type === 'cv'
        ? preferences.defaultCvTemplateId
        : preferences.defaultCoverLetterTemplateId);

    const doc = createDocumentFromTemplate(type, chosenTemplateId, {
      useSampleData: options.useSampleData ?? true,
      title: options.title,
      defaultPaperSize: preferences.defaultPaperSize,
      defaultMarginMm: preferences.defaultMarginMm,
    });

    const nextDocs = [doc, ...documents];
    try {
      await saveDocumentToDb(doc);
      removeEmergencyDraft(doc.id, doc.updatedAt);
      set({
        documents: nextDocs,
        activeDocumentId: doc.id,
        past: [],
        future: [],
        saveStatus: pendingSaveMap.size === 0 ? 'saved' : 'saving',
        saveError: null,
        lastSavedAt: Date.now(),
      });
    } catch (err) {
      pendingSaveMap.set(doc.id, doc);
      saveEmergencyDraft(doc);
      const msg = formatStorageError(err);
      set({
        documents: nextDocs,
        activeDocumentId: doc.id,
        past: [],
        future: [],
        saveStatus: isOfflineOrUnavailableError(err) ? 'offline' : 'error',
        saveError: msg,
      });
      get().showToast(msg, 'error');
    }

    void get().recordRecentTemplate(chosenTemplateId);

    if (options.openAfter !== false) {
      get().navigate({ page: 'editor', documentId: doc.id });
    }
    return doc;
  },

  openDocument: (id) => {
    const exists = get().documents.some((d) => d.id === id);
    if (!exists) return;
    get().navigate({ page: 'editor', documentId: id });
  },

  updateActiveDocument: (updater, recordHistory = true, historyGroup) => {
    const { activeDocumentId, documents, past } = get();
    if (!activeDocumentId) return;
    const current = documents.find((d) => d.id === activeDocumentId);
    if (!current) return;

    const now = Date.now();
    const updatedAt = nextMonotonicTimestamp(current.updatedAt, now);
    const updated = updater(current);
    const stamped: FolioDocument = { ...updated, updatedAt };
    const nextDocs = documents.map((d) => (d.id === activeDocumentId ? stamped : d));

    let nextPast = past;
    if (recordHistory) {
      const canCoalesce =
        Boolean(historyGroup) &&
        historyGroup === lastHistoryGroup &&
        now - lastHistoryTimestamp < HISTORY_COALESCE_MS &&
        past.length > 0;
      if (!canCoalesce) {
        nextPast = [...past.slice(-(MAX_HISTORY - 1)), current];
      }
      lastHistoryGroup = historyGroup ?? null;
      lastHistoryTimestamp = now;
    }

    set({
      documents: nextDocs,
      past: nextPast,
      future: recordHistory ? [] : get().future,
    });

    if (stamped.templateId !== current.templateId) {
      get().recordEditorSession({
        lastDocumentId: stamped.id,
        lastDocumentType: stamped.type,
        lastTemplateId: stamped.templateId,
      });
    }

    scheduleAutosave(stamped, (partial) => set(partial), get);
  },

  applyTemplate: (templateId, options) => {
    const { activeDocumentId, documents } = get();
    if (!activeDocumentId) return;
    const current = documents.find((d) => d.id === activeDocumentId);
    if (!current) return;
    get().updateActiveDocument(
      (doc) => switchTemplatePreservingContent(doc, templateId, options),
      true
    );
    void get().recordRecentTemplate(templateId);
    get().showToast('Template applied.', 'success');
  },

  resetDesignToDefaults: () => {
    const { activeDocumentId, documents } = get();
    if (!activeDocumentId) return;
    const current = documents.find((d) => d.id === activeDocumentId);
    if (!current) return;
    get().updateActiveDocument((doc) => resetDocumentToTemplateDefaults(doc), true);
    get().showToast('Design reset to template defaults.', 'info');
  },

  recordRecentTemplate: async (templateId) => {
    const prefs = get().preferences;
    const prev = prefs.recentTemplateIds ?? [];
    const next = [templateId, ...prev.filter((id) => id !== templateId)].slice(0, 8);
    const updated = { ...prefs, recentTemplateIds: next };
    set({ preferences: updated });
    try {
      await savePreferences(updated);
    } catch {
      // Non-critical preference cache
    }
  },

  recordRecentColor: async (hex) => {
    const clean = (hex || '').trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(clean)) return;
    const prefs = get().preferences;
    const prev = prefs.recentColors ?? [];
    const next = [clean, ...prev.filter((c) => c.toUpperCase() !== clean)].slice(0, 10);
    const updated = { ...prefs, recentColors: next };
    set({ preferences: updated });
    try {
      await savePreferences(updated);
    } catch {
      // Non-critical preference cache
    }
  },

  undo: () => {
    const { past, future, activeDocumentId, documents } = get();
    if (past.length === 0 || !activeDocumentId) return;
    const current = documents.find((d) => d.id === activeDocumentId);
    const previous = past[past.length - 1];
    if (!current || !previous) return;

    const restored: FolioDocument = {
      ...previous,
      updatedAt: nextMonotonicTimestamp(current.updatedAt),
    };
    lastHistoryGroup = null;
    lastHistoryTimestamp = 0;
    set({
      documents: documents.map((d) => (d.id === activeDocumentId ? restored : d)),
      past: past.slice(0, -1),
      future: [current, ...future.slice(0, MAX_HISTORY - 1)],
    });
    scheduleAutosave(restored, (partial) => set(partial), get);
  },

  redo: () => {
    const { past, future, activeDocumentId, documents } = get();
    if (future.length === 0 || !activeDocumentId) return;
    const current = documents.find((d) => d.id === activeDocumentId);
    const next = future[0];
    if (!current || !next) return;

    const restored: FolioDocument = {
      ...next,
      updatedAt: nextMonotonicTimestamp(current.updatedAt),
    };
    lastHistoryGroup = null;
    lastHistoryTimestamp = 0;
    set({
      documents: documents.map((d) => (d.id === activeDocumentId ? restored : d)),
      past: [...past.slice(-(MAX_HISTORY - 1)), current],
      future: future.slice(1),
    });
    scheduleAutosave(restored, (partial) => set(partial), get);
  },

  renameDocument: async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const nextDocs = get().documents.map((d) =>
      d.id === id ? { ...d, title: trimmed, updatedAt: nextMonotonicTimestamp(d.updatedAt) } : d
    );
    const target = nextDocs.find((d) => d.id === id);
    set({ documents: nextDocs });
    if (target) {
      pendingSaveMap.set(target.id, target);
      saveEmergencyDraft(target);
      await persistDocument(target, (partial) => set(partial), get);
    }
  },

  duplicateDoc: async (id) => {
    const orig = get().documents.find((d) => d.id === id);
    if (!orig) return null;
    const copy = duplicateDocument(orig);
    set({ documents: [copy, ...get().documents] });
    pendingSaveMap.set(copy.id, copy);
    saveEmergencyDraft(copy);
    const ok = await persistDocument(copy, (partial) => set(partial), get);
    if (ok) {
      get().showToast(`Duplicated "${orig.title}".`, 'success');
    }
    return copy;
  },

  deleteDoc: async (id) => {
    deletedIds.add(id);
    const remaining = get().documents.filter((d) => d.id !== id);
    const timer = saveTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      saveTimers.delete(id);
    }
    pendingSaveMap.delete(id);
    removeEmergencyDraft(id);
    try {
      await deleteDocumentFromDb(id);
    } catch (err) {
      deletedIds.delete(id);
      get().showToast(formatStorageError(err), 'error');
      return;
    }
    const nextActive = get().activeDocumentId === id ? remaining[0]?.id ?? null : get().activeDocumentId;
    if (get().lastSession?.lastDocumentId === id) {
      clearEditorSession();
    }
    set({
      documents: remaining,
      activeDocumentId: nextActive,
      recoveredDraftIds: get().recoveredDraftIds.filter((rid) => rid !== id),
      lastSession: get().lastSession?.lastDocumentId === id ? null : get().lastSession,
    });
    if (get().route.page === 'editor' && (get().route as { documentId: string }).documentId === id) {
      get().navigate({ page: 'documents' });
    }
    get().showToast('Document deleted.', 'info');
  },

  importDocuments: async (docs) => {
    let added = 0;
    const existing = [...get().documents];
    try {
      const usedIds = new Set(existing.map((d) => d.id));
      for (const incoming of docs) {
        if (!isValidDocumentShape(incoming)) continue;
        const hasCollision = usedIds.has(incoming.id);
        const safeIncoming = hasCollision
          ? {
              ...incoming,
              id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
              title: incoming.title.endsWith('(Imported)')
                ? incoming.title
                : `${incoming.title} (Imported)`,
            }
          : incoming;
        await saveDocumentToDb(safeIncoming);
        usedIds.add(safeIncoming.id);
        removeEmergencyDraft(safeIncoming.id, safeIncoming.updatedAt);
        existing.unshift(safeIncoming);
        added++;
      }
      existing.sort((a, b) => b.updatedAt - a.updatedAt);
      set({
        documents: existing,
        saveStatus: pendingSaveMap.size === 0 && saveTimers.size === 0 ? 'saved' : 'saving',
        saveError: null,
      });
    } catch (err) {
      existing.sort((a, b) => b.updatedAt - a.updatedAt);
      const msg = formatStorageError(err);
      set({
        documents: existing,
        saveStatus: isOfflineOrUnavailableError(err) ? 'offline' : 'error',
        saveError: msg,
      });
      get().showToast(msg, 'error');
    }
    return added;
  },

  updatePreferences: async (partial) => {
    const next = { ...get().preferences, ...partial };
    set({ preferences: next });
    try {
      await savePreferences(next);
      get().showToast('Preferences saved.', 'success');
    } catch (err) {
      get().showToast(formatStorageError(err), 'error');
    }
  },

  resetAllData: async () => {
    for (const timer of saveTimers.values()) clearTimeout(timer);
    saveTimers.clear();
    pendingSaveMap.clear();
    deletedIds.clear();
    clearRetryTimer();
    clearEmergencyDrafts();
    clearEditorSession();
    try {
      await clearAllStorage();
      set({
        documents: [],
        activeDocumentId: null,
        preferences: DEFAULT_PREFERENCES,
        past: [],
        future: [],
        recoveredDraftIds: [],
        lastSession: null,
        saveStatus: isLocalStorageAvailable() || isIndexedDbAvailable() ? 'saved' : 'offline',
        saveError: null,
      });
      get().showToast('All saved data cleared.', 'info');
    } catch (err) {
      get().showToast(formatStorageError(err), 'error');
    }
  },

  flushSave: async (options) => {
    for (const timer of saveTimers.values()) clearTimeout(timer);
    saveTimers.clear();

    const targets =
      pendingSaveMap.size > 0
        ? Array.from(pendingSaveMap.values())
        : options?.silent
        ? []
        : (() => {
            const { activeDocumentId, documents } = get();
            const active = activeDocumentId
              ? documents.find((d) => d.id === activeDocumentId) ?? null
              : null;
            return active ? [active] : [];
          })();

    if (targets.length === 0) return true;
    set({ saveStatus: 'saving', saveError: null });

    let allOk = true;
    for (const doc of targets) {
      saveEmergencyDraft(doc);
      const ok = await persistDocument(doc, (partial) => set(partial), get, options);
      if (!ok) allOk = false;
    }
    return allOk;
  },

  retrySave: async () => {
    return get().flushSave({ silent: false });
  },

  hasPendingChanges: () => pendingSaveMap.size > 0 || saveTimers.size > 0,
}));

export type TemplatesFilter = {
  filterType?: DocumentType | 'all';
  filterCategory?: ResumeCategory | 'all';
};
