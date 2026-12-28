import {
  CoverLetterCategory,
  CoverLetterTemplate,
  DocumentSection,
  FolioDocument,
  LayoutArchetype,
  ResumeCategory,
  ResumeTemplate,
  SectionType,
} from '../types/document';
import {
  COVER_LETTER_TEMPLATES,
  CV_TEMPLATES,
  findCoverLetterTemplate,
  findResumeTemplate,
  RESUME_TEMPLATES,
} from '../data/templates';
import { DEFAULT_PAGE_SETTINGS } from '../data/sampleData';

export const ARCHETYPE_LABELS: Record<LayoutArchetype, string> = {
  'classic-single': 'Single Column',
  'centered-editorial': 'Centered Editorial',
  'sidebar-left': 'Left Sidebar',
  'sidebar-right': 'Right Rail',
  'split-banner': 'Header Banner',
  'swiss-grid': 'Swiss Grid',
  'timeline-modern': 'Timeline',
  'executive-boxed': 'Executive Framed',
  'compact-dense': 'Compact Dense',
  'minimal-stripe': 'Minimal Typography',
  'creative-asymmetric': 'Creative Asymmetric',
  'academic-cv': 'Academic CV',
};

export const RESUME_CATEGORY_COUNTS: Record<ResumeCategory, number> = {
  'ATS Friendly': 20,
  'Minimal & Clean': 20,
  'Professional': 20,
  'Corporate': 20,
  'Modern': 20,
  'Creative': 15,
  'Academic': 10,
  'Executive': 10,
  'Fresher & Student': 15,
};

export const COVER_LETTER_CATEGORIES: CoverLetterCategory[] = [
  'ATS Friendly',
  'Minimal',
  'Professional',
  'Corporate',
  'Modern',
  'Creative',
  'Executive',
  'Academic',
  'Entry-Level',
];

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

/**
 * Generates a structural configuration signature used to verify every template
 * in the library has a genuinely distinct combination of layout, styling, and hierarchy.
 */
export function getTemplateConfigSignature(
  tpl: ResumeTemplate | CoverLetterTemplate
): string {
  const d = tpl.design;
  const order = 'defaultSectionOrder' in tpl ? tpl.defaultSectionOrder.join(',') : 'letter';
  const sidebar = 'sidebarSectionTypes' in tpl ? tpl.sidebarSectionTypes.join(',') : '';
  return [
    tpl.archetype,
    d.columns,
    d.sidebarWidth,
    d.headerStyle,
    d.dividerStyle,
    d.borderStyle,
    d.datePlacement,
    d.skillDisplay,
    d.photoPlacement,
    d.headingFontFamily,
    d.fontFamily,
    d.accentColor,
    d.fontSize,
    d.sectionSpacing,
    d.uppercaseHeadings ? 'U' : 'T',
    d.showIcons ? 'I' : 'N',
    order,
    sidebar,
  ].join('|');
}

/**
 * Reorders document sections to match a template's defaultSectionOrder while
 * strictly preserving any extra or custom sections not listed in the template.
 */
export function arrangeSectionsForTemplate(
  sections: DocumentSection[],
  template: ResumeTemplate
): DocumentSection[] {
  const orderMap = new Map<SectionType, number>();
  template.defaultSectionOrder.forEach((secType, idx) => {
    orderMap.set(secType, idx);
  });

  const sorted = [...sections].sort((a, b) => {
    const ai = orderMap.has(a.type) ? (orderMap.get(a.type) as number) : 999;
    const bi = orderMap.has(b.type) ? (orderMap.get(b.type) as number) : 999;
    return ai - bi;
  });

  return sorted.map((sec) => ({
    ...sec,
    column:
      template.design.columns === 2 && template.sidebarSectionTypes.includes(sec.type)
        ? 'sidebar'
        : 'main',
  }));
}

/**
 * Switches a document to a new template while preserving 100% of user content:
 * personal info, experience, education, skills, projects, custom sections,
 * uploaded photos, logos, and signatures.
 */
export function switchTemplatePreservingContent(
  doc: FolioDocument,
  templateId: string,
  options?: { applySectionOrder?: boolean }
): FolioDocument {
  if (doc.type === 'cover-letter') {
    const tpl = findCoverLetterTemplate(templateId);
    return {
      ...doc,
      templateId: tpl.id,
      design: clone(tpl.design),
      updatedAt: Date.now(),
    };
  }

  const tpl = findResumeTemplate(templateId);
  const nextSections: DocumentSection[] = options?.applySectionOrder
    ? arrangeSectionsForTemplate(doc.sections, tpl)
    : doc.sections.map((sec) => ({
        ...sec,
        column:
          tpl.design.columns === 2 && tpl.sidebarSectionTypes.includes(sec.type)
            ? ('sidebar' as const)
            : ('main' as const),
      }));

  return {
    ...doc,
    templateId: tpl.id,
    design: clone(tpl.design),
    sections: nextSections,
    updatedAt: Date.now(),
  };
}

/**
 * Resets a document's visual design settings and page margins back to the active
 * template's original defaults without changing any user text, sections, or media.
 */
export function resetDocumentToTemplateDefaults(doc: FolioDocument): FolioDocument {
  if (doc.type === 'cover-letter') {
    const tpl = findCoverLetterTemplate(doc.templateId);
    return {
      ...doc,
      design: clone(tpl.design),
      page: {
        ...DEFAULT_PAGE_SETTINGS,
        marginTopMm: 18,
        marginBottomMm: 18,
        marginLeftMm: 18,
        marginRightMm: 18,
      },
      updatedAt: Date.now(),
    };
  }

  const tpl = findResumeTemplate(doc.templateId);
  return {
    ...doc,
    design: clone(tpl.design),
    page: {
      ...DEFAULT_PAGE_SETTINGS,
      ...(tpl.defaultPage ?? {}),
    },
    sections: arrangeSectionsForTemplate(doc.sections, tpl),
    updatedAt: Date.now(),
  };
}

export function getMatchingCoverLetterForResume(resumeTemplateId: string): CoverLetterTemplate {
  const res = findResumeTemplate(resumeTemplateId);
  return findCoverLetterTemplate(res.matchingCoverLetterId);
}

export function getMatchingResumeForCoverLetter(coverLetterTemplateId: string): ResumeTemplate {
  const cl = findCoverLetterTemplate(coverLetterTemplateId);
  return findResumeTemplate(cl.matchingResumeId);
}

export function findAnyTemplate(id: string): ResumeTemplate | CoverLetterTemplate | undefined {
  return (
    RESUME_TEMPLATES.find((t) => t.id === id) ??
    CV_TEMPLATES.find((t) => t.id === id) ??
    COVER_LETTER_TEMPLATES.find((t) => t.id === id)
  );
}
