import Dexie, { Table } from 'dexie';
import { FolioDocument, WorkspacePreferences } from '../types/document';
import { isValidDocumentShape } from '../utils/draftRecovery';

class FolioForgeDB extends Dexie {
  documents!: Table<FolioDocument, string>;
  preferences!: Table<WorkspacePreferences, string>;

  constructor() {
    // Intentionally keep the legacy IndexedDB name so existing users retain saved documents.
    super('folioforge-local-db');
    this.version(1).stores({
      documents: 'id, title, type, templateId, updatedAt, createdAt',
      preferences: 'id',
    });
  }
}

export const db = new FolioForgeDB();

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  id: 'default',
  defaultPaperSize: 'A4',
  defaultMarginMm: 14,
  defaultFontFamily: '"DM Sans", sans-serif',
  defaultAccentColor: '#1E40AF',
  defaultResumeTemplateId: 'res-modern-02',
  defaultCvTemplateId: 'cv-01',
  defaultCoverLetterTemplateId: 'cl-02',
  recentTemplateIds: [],
  recentColors: [],
};

export async function getAllDocuments(): Promise<FolioDocument[]> {
  return db.documents.orderBy('updatedAt').reverse().toArray();
}

export async function saveDocumentToDb(doc: FolioDocument): Promise<void> {
  if (!isValidDocumentShape(doc)) {
    throw new Error('Document data is invalid and could not be saved.');
  }
  await db.documents.put(doc);
}

export async function deleteDocumentFromDb(id: string): Promise<void> {
  await db.documents.delete(id);
}

export async function getPreferences(): Promise<WorkspacePreferences> {
  const existing = await db.preferences.get('default');
  if (existing) return existing;
  await db.preferences.put(DEFAULT_PREFERENCES);
  return DEFAULT_PREFERENCES;
}

export async function savePreferences(prefs: WorkspacePreferences): Promise<void> {
  await db.preferences.put(prefs);
}

export async function clearAllStorage(): Promise<void> {
  await db.documents.clear();
  await db.preferences.clear();
}

export async function getStorageStats(): Promise<{ count: number; approxBytes: number }> {
  const docs = await db.documents.toArray();
  const serialized = JSON.stringify(docs);
  return {
    count: docs.length,
    approxBytes: new Blob([serialized]).size,
  };
}
