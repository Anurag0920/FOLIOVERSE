export type DocumentType = 'resume' | 'cv' | 'cover-letter';

export type ResumeCategory =
  | 'ATS Friendly'
  | 'Minimal & Clean'
  | 'Professional'
  | 'Corporate'
  | 'Modern'
  | 'Creative'
  | 'Academic'
  | 'Executive'
  | 'Fresher & Student';

export type CoverLetterCategory =
  | 'ATS Friendly'
  | 'Minimal'
  | 'Professional'
  | 'Corporate'
  | 'Modern'
  | 'Creative'
  | 'Executive'
  | 'Academic'
  | 'Entry-Level';

export type LayoutArchetype =
  | 'classic-single'
  | 'centered-editorial'
  | 'sidebar-left'
  | 'sidebar-right'
  | 'split-banner'
  | 'swiss-grid'
  | 'timeline-modern'
  | 'executive-boxed'
  | 'compact-dense'
  | 'minimal-stripe'
  | 'creative-asymmetric'
  | 'academic-cv';

export type CoverLetterArchetype =
  | 'classic-business'
  | 'modern-split'
  | 'sidebar-letterhead'
  | 'editorial-centered'
  | 'banner-formal'
  | 'minimal-accent'
  | 'framed-letterhead'
  | 'two-column-meta'
  | 'ribbon-editorial';

export type HeaderStyle =
  | 'left'
  | 'centered'
  | 'split'
  | 'banner'
  | 'minimal'
  | 'stacked'
  | 'framed'
  | 'asymmetric'
  | 'inline-meta'
  | 'editorial-rule';

export type DividerStyle =
  | 'line'
  | 'double'
  | 'thick'
  | 'dotted'
  | 'accent-bar'
  | 'underline-short'
  | 'tinted-band'
  | 'none';

export type DatePlacement = 'right' | 'left-column' | 'below' | 'inline';
export type SkillDisplay = 'list' | 'tags' | 'grid' | 'bars' | 'dots' | 'grouped';
export type PhotoPlacement = 'none' | 'top-left' | 'top-right' | 'center' | 'sidebar';
export type PhotoShape = 'circle' | 'rounded' | 'square';
export type BorderStyle = 'none' | 'subtle' | 'double' | 'top-bar' | 'frame';
export type PaperSize = 'A4' | 'LETTER' | 'LEGAL' | 'CUSTOM';
export type Orientation = 'portrait' | 'landscape';
export type TextAlignMode = 'left' | 'center' | 'right' | 'justify';
export type AspectRatioPreset = '1:1' | '4:5' | '16:9' | 'free';
export type HeadingTransform = 'none' | 'uppercase' | 'capitalize';
export type SectionBorderStyle = 'none' | 'subtle' | 'solid' | 'dashed';

export type SectionType =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'languages'
  | 'publications'
  | 'volunteer'
  | 'internships'
  | 'courses'
  | 'references'
  | 'custom';

export interface MediaAsset {
  dataUrl: string;
  width: number; // rendered width in px
  height?: number;
  offsetX: number; // px nudge
  offsetY: number; // px nudge
  shape?: PhotoShape;
  align?: 'left' | 'center' | 'right';
  borderWidth?: number; // px
  borderColor?: string;
  borderRadius?: number; // px override
  aspectRatio?: AspectRatioPreset;
}

export interface PersonalInfo {
  fullName: string;
  professionalTitle: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  linkedin: string;
  github: string;
  portfolio?: string;
  photo?: MediaAsset | null;
}

export interface SectionEntry {
  id: string;
  title: string; // Job title, Degree, Project name, Award, Cert, Publication title
  subtitle: string; // Company, Institution, Issuer, Journal, Role
  location: string;
  startDate: string;
  endDate: string;
  current?: boolean;
  description: string; // Rich HTML
  link?: string;
  level?: number; // 1–5 for skills/languages
  group?: string; // e.g. "Languages", "Frameworks" or "Personal" / "Professional"
  fieldOfStudy?: string; // Education field of study / major
  grade?: string; // Education GPA / Grade / Honors
}

export interface DocumentSection {
  id: string;
  type: SectionType;
  title: string;
  visible: boolean;
  column: 'main' | 'sidebar';
  pageBreakBefore?: boolean;
  body?: string; // Rich HTML for summary / custom prose
  entries: SectionEntry[];
}

export type CoverLetterBlockKind = 'opening' | 'body' | 'closing' | 'custom';

export interface CoverLetterBlock {
  id: string;
  kind: CoverLetterBlockKind;
  label: string;
  html: string;
}

export interface CoverLetterData {
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  companyAddress: string;
  date: string;
  subject: string;
  greeting: string;
  body: string; // Rich HTML (kept in sync with blocks)
  blocks?: CoverLetterBlock[];
  closing: string;
  signatureText: string;
  signatureAlign: 'left' | 'center' | 'right';
  signatureWidth: number;
  showContactInHeader: boolean;
  includeTitle: boolean;
  linkedResumeId?: string;
}

export interface DesignSettings {
  fontFamily: string;
  headingFontFamily: string;
  fontSize: number; // base pt / px equivalent (e.g. 9.5–12pt)
  headingScale: number; // multiplier e.g. 1.0–1.5
  nameFontSize?: number; // explicit pt override for full name
  headingFontSize?: number; // explicit pt override for section headings
  bodyFontWeight?: 400 | 500 | 600;
  headingFontWeight?: 500 | 600 | 700 | 800;
  headingItalic?: boolean;
  headingUnderline?: boolean;
  headingTransform?: HeadingTransform;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  headingColor?: string;
  linkColor?: string;
  backgroundColor: string;
  sidebarBgColor: string;
  sidebarTextColor: string;
  headerBgColor: string;
  headerTextColor: string;
  borderColor?: string;
  dividerColor?: string;
  lineHeight: number; // 1.2–1.9
  letterSpacing: number; // em e.g. -0.02 to 0.1
  wordSpacing?: number; // em e.g. -0.02 to 0.15
  sectionSpacing: number; // px e.g. 10–30
  paragraphSpacing: number; // px e.g. 3–14
  headingSpacing?: number; // px below heading/divider
  dividerSpacing?: number; // px top/bottom breathing around divider
  columnGap?: number; // px between columns
  pagePaddingScale?: number; // multiplier e.g. 0.75–1.35
  borderStyle: BorderStyle;
  sectionBorderStyle?: SectionBorderStyle;
  verticalDivider?: boolean;
  borderThickness?: number; // px e.g. 0.5–4
  dividerStyle: DividerStyle;
  columns: 1 | 2;
  sidebarWidth: number; // % e.g. 28–38
  sidebarSide?: 'left' | 'right';
  headerStyle: HeaderStyle;
  datePlacement: DatePlacement;
  skillDisplay: SkillDisplay;
  photoPlacement: PhotoPlacement;
  textAlign: TextAlignMode;
  sectionAlign?: 'left' | 'center' | 'right';
  uppercaseHeadings: boolean;
  showIcons: boolean;
  showSkillLevels?: boolean;
}

export interface PageSettings {
  size: PaperSize;
  orientation: Orientation;
  customWidthMm: number;
  customHeightMm: number;
  marginTopMm: number;
  marginRightMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  headerSpacingMm: number;
  footerSpacingMm: number;
  showHeader?: boolean;
  showFooter?: boolean;
  headerText?: string;
  showTitleInHeader?: boolean;
  showContactInFooter?: boolean;
  showPageNumbers: boolean;
  pageNumberFormat: 'page-of-total' | 'numeric' | 'dash';
  footerText: string;
}

export interface ExtraMediaItem {
  id: string;
  label: string;
  asset: MediaAsset;
  placement: 'header-right' | 'header-left' | 'footer-left' | 'footer-right';
}

export interface FolioDocument {
  id: string;
  title: string;
  type: DocumentType;
  templateId: string;
  createdAt: number;
  updatedAt: number;
  personal: PersonalInfo;
  sections: DocumentSection[];
  coverLetter: CoverLetterData;
  signature?: MediaAsset | null;
  extraMedia: ExtraMediaItem[];
  design: DesignSettings;
  page: PageSettings;
}

export interface ResumeTemplate {
  id: string;
  name: string;
  documentType: 'resume' | 'cv';
  category: ResumeCategory;
  archetype: LayoutArchetype;
  description: string;
  tags: string[];
  atsFriendly: boolean;
  supportsPhoto: boolean;
  recommendedPages: 1 | 2 | 3;
  defaultSectionOrder: SectionType[];
  sidebarSectionTypes: SectionType[];
  matchingCoverLetterId: string;
  design: DesignSettings;
  defaultPage?: Partial<PageSettings>;
}

export interface CoverLetterTemplate {
  id: string;
  name: string;
  category: CoverLetterCategory;
  archetype: CoverLetterArchetype;
  description: string;
  tags: string[];
  matchingResumeId: string;
  design: DesignSettings;
}

export interface WorkspacePreferences {
  id: 'default';
  defaultPaperSize: PaperSize;
  defaultMarginMm: number;
  defaultFontFamily: string;
  defaultAccentColor: string;
  defaultResumeTemplateId: string;
  defaultCvTemplateId: string;
  defaultCoverLetterTemplateId: string;
  recentTemplateIds?: string[];
  recentColors?: string[];
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'templates'; filterType?: DocumentType | 'all'; filterCategory?: ResumeCategory | 'all' }
  | { page: 'resume-builder' }
  | { page: 'cv-builder' }
  | { page: 'cover-letter-builder' }
  | { page: 'editor'; documentId: string }
  | { page: 'documents' }
  | { page: 'settings' }
  | { page: 'help' }
  | { page: 'about' }
  | { page: 'not-found'; path: string };
