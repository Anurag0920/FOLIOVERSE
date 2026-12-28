import {
  CoverLetterArchetype,
  CoverLetterCategory,
  CoverLetterTemplate,
  DatePlacement,
  DesignSettings,
  DividerStyle,
  HeaderStyle,
  LayoutArchetype,
  PhotoPlacement,
  ResumeCategory,
  ResumeTemplate,
  SectionType,
  SkillDisplay,
} from '../types/document';

export const RESUME_CATEGORIES: ResumeCategory[] = [
  'ATS Friendly',
  'Minimal & Clean',
  'Professional',
  'Corporate',
  'Modern',
  'Creative',
  'Academic',
  'Executive',
  'Fresher & Student',
];

export const COVER_LETTER_CATEGORY_LIST: CoverLetterCategory[] = [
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

export const FONT_OPTIONS: { label: string; value: string; category: 'sans' | 'serif' | 'mono' }[] = [
  { label: 'DM Sans', value: '"DM Sans", sans-serif', category: 'sans' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif', category: 'sans' },
  { label: 'Source Serif 4', value: '"Source Serif 4", Georgia, serif', category: 'serif' },
  { label: 'Lora', value: '"Lora", Georgia, serif', category: 'serif' },
  { label: 'Merriweather', value: '"Merriweather", Georgia, serif', category: 'serif' },
  { label: 'IBM Plex Serif', value: '"IBM Plex Serif", Georgia, serif', category: 'serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif', category: 'serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace', category: 'mono' },
  { label: 'Georgia (System)', value: 'Georgia, "Times New Roman", serif', category: 'serif' },
  { label: 'Helvetica / Arial (ATS)', value: 'Arial, Helvetica, sans-serif', category: 'sans' },
];

interface Palette {
  name: string;
  accent: string;
  text: string;
  muted: string;
  sidebarBg: string;
  sidebarText: string;
  headerBg: string;
  headerText: string;
  pageBg: string;
}

const PALETTES: Palette[] = [
  { name: 'Cobalt Ink', accent: '#1E40AF', text: '#18181B', muted: '#52525B', sidebarBg: '#F4F6FA', sidebarText: '#1E293B', headerBg: '#1E3A8A', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Graphite', accent: '#27272A', text: '#18181B', muted: '#52525B', sidebarBg: '#F4F4F5', sidebarText: '#18181B', headerBg: '#18181B', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Deep Navy', accent: '#0F2942', text: '#0F172A', muted: '#475569', sidebarBg: '#0F2942', sidebarText: '#F1F5F9', headerBg: '#0F2942', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Slate Steel', accent: '#334155', text: '#0F172A', muted: '#64748B', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#1E293B', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Forest Pine', accent: '#14532D', text: '#14261C', muted: '#4B5E53', sidebarBg: '#F2F6F3', sidebarText: '#14261C', headerBg: '#14532D', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Burgundy', accent: '#7F1D1D', text: '#1F1A1A', muted: '#57534E', sidebarBg: '#FAF5F5', sidebarText: '#291E1E', headerBg: '#6B1D1D', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Petrol Teal', accent: '#0F766E', text: '#132624', muted: '#4D5E5C', sidebarBg: '#134E4A', sidebarText: '#F0FDFA', headerBg: '#115E59', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Midnight Indigo', accent: '#312E81', text: '#1E1B4B', muted: '#4B5563', sidebarBg: '#F5F5FC', sidebarText: '#1E1B4B', headerBg: '#312E81', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Espresso', accent: '#451A03', text: '#1C1917', muted: '#57534E', sidebarBg: '#F8F6F4', sidebarText: '#292524', headerBg: '#3B1E10', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Oxford Blue', accent: '#1D4E89', text: '#111827', muted: '#4B5563', sidebarBg: '#1D4E89', sidebarText: '#F8FAFC', headerBg: '#163A66', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Charcoal Rose', accent: '#881337', text: '#18181B', muted: '#52525B', sidebarBg: '#FDF2F5', sidebarText: '#27171C', headerBg: '#27272A', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Nordic Slate', accent: '#0369A1', text: '#0F172A', muted: '#475569', sidebarBg: '#F0F7FB', sidebarText: '#0F172A', headerBg: '#0C4A6E', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Bronze Charcoal', accent: '#78350F', text: '#1C1917', muted: '#57534E', sidebarBg: '#292524', sidebarText: '#FAFAF9', headerBg: '#292524', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Monochrome Print', accent: '#000000', text: '#111111', muted: '#525252', sidebarBg: '#F7F7F7', sidebarText: '#111111', headerBg: '#111111', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Ivory Classic', accent: '#2C3E50', text: '#1F2933', muted: '#52606D', sidebarBg: '#F9F8F5', sidebarText: '#1F2933', headerBg: '#2C3E50', headerText: '#FFFFFF', pageBg: '#FEFEFC' },
  { name: 'Marine Ink', accent: '#155E75', text: '#083344', muted: '#4B636E', sidebarBg: '#ECFEFF', sidebarText: '#083344', headerBg: '#155E75', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Olive Charcoal', accent: '#365314', text: '#1A2013', muted: '#545E4A', sidebarBg: '#F4F7EF', sidebarText: '#1A2013', headerBg: '#365314', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
  { name: 'Plum Slate', accent: '#581C87', text: '#1F1B24', muted: '#5B5563', sidebarBg: '#F8F4FC', sidebarText: '#1F1B24', headerBg: '#4C1D95', headerText: '#FFFFFF', pageBg: '#FFFFFF' },
];

const FONT_PAIRINGS: { heading: string; body: string; label: string }[] = [
  { heading: '"Plus Jakarta Sans", sans-serif', body: '"DM Sans", sans-serif', label: 'Modern Sans' },
  { heading: '"Source Serif 4", Georgia, serif', body: '"DM Sans", sans-serif', label: 'Editorial Pair' },
  { heading: '"Lora", Georgia, serif', body: '"Lora", Georgia, serif', label: 'Academic Serif' },
  { heading: '"Playfair Display", Georgia, serif', body: '"DM Sans", sans-serif', label: 'Executive Display' },
  { heading: '"IBM Plex Serif", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', label: 'Crisp Technical' },
  { heading: '"Merriweather", Georgia, serif', body: '"DM Sans", sans-serif', label: 'Scholarly Classic' },
  { heading: 'Arial, Helvetica, sans-serif', body: 'Arial, Helvetica, sans-serif', label: 'Pure ATS Sans' },
  { heading: 'Georgia, "Times New Roman", serif', body: 'Georgia, "Times New Roman", serif', label: 'Traditional Serif' },
  { heading: '"Plus Jakarta Sans", sans-serif', body: '"Source Serif 4", Georgia, serif', label: 'Studio Contrast' },
  { heading: '"DM Sans", sans-serif', body: '"DM Sans", sans-serif', label: 'Minimalist Sans' },
  { heading: '"IBM Plex Serif", Georgia, serif', body: '"IBM Plex Serif", Georgia, serif', label: 'Monograph Serif' },
  { heading: '"JetBrains Mono", monospace', body: '"DM Sans", sans-serif', label: 'Tech Mono Header' },
];

interface ArchetypeBlueprint {
  archetype: LayoutArchetype;
  columns: 1 | 2;
  headerStyle: HeaderStyle;
  dividerStyle: DividerStyle;
  datePlacement: DatePlacement;
  skillDisplay: SkillDisplay;
  photoPlacement: PhotoPlacement;
  sidebarWidth: number;
  borderStyle: DesignSettings['borderStyle'];
  uppercaseHeadings: boolean;
  showIcons: boolean;
  sidebarSections: SectionType[];
  defaultSectionOrder: SectionType[];
  label: string;
}

const ARCHETYPE_BLUEPRINTS: Record<LayoutArchetype, ArchetypeBlueprint> = {
  'classic-single': {
    archetype: 'classic-single',
    columns: 1,
    headerStyle: 'left',
    dividerStyle: 'line',
    datePlacement: 'right',
    skillDisplay: 'list',
    photoPlacement: 'none',
    sidebarWidth: 30,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: false,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'awards', 'languages', 'publications', 'volunteer', 'references', 'custom'],
    label: 'Single Column Classic',
  },
  'centered-editorial': {
    archetype: 'centered-editorial',
    columns: 1,
    headerStyle: 'centered',
    dividerStyle: 'double',
    datePlacement: 'right',
    skillDisplay: 'list',
    photoPlacement: 'center',
    sidebarWidth: 30,
    borderStyle: 'subtle',
    uppercaseHeadings: true,
    showIcons: false,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'education', 'awards', 'skills', 'publications', 'certifications', 'languages', 'volunteer', 'references', 'custom'],
    label: 'Centered Editorial',
  },
  'sidebar-left': {
    archetype: 'sidebar-left',
    columns: 2,
    headerStyle: 'stacked',
    dividerStyle: 'underline-short',
    datePlacement: 'right',
    skillDisplay: 'bars',
    photoPlacement: 'sidebar',
    sidebarWidth: 33,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: true,
    sidebarSections: ['skills', 'education', 'certifications', 'languages', 'awards'],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'education', 'skills', 'certifications', 'languages', 'awards', 'volunteer', 'publications', 'references', 'custom'],
    label: 'Left Sidebar Split',
  },
  'sidebar-right': {
    archetype: 'sidebar-right',
    columns: 2,
    headerStyle: 'split',
    dividerStyle: 'line',
    datePlacement: 'right',
    skillDisplay: 'tags',
    photoPlacement: 'top-right',
    sidebarWidth: 31,
    borderStyle: 'top-bar',
    uppercaseHeadings: true,
    showIcons: true,
    sidebarSections: ['skills', 'education', 'languages', 'certifications', 'volunteer'],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'publications', 'skills', 'education', 'certifications', 'languages', 'awards', 'volunteer', 'references', 'custom'],
    label: 'Right Metadata Rail',
  },
  'split-banner': {
    archetype: 'split-banner',
    columns: 2,
    headerStyle: 'banner',
    dividerStyle: 'accent-bar',
    datePlacement: 'below',
    skillDisplay: 'dots',
    photoPlacement: 'top-left',
    sidebarWidth: 32,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: true,
    sidebarSections: ['education', 'skills', 'certifications', 'languages'],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'education', 'skills', 'certifications', 'languages', 'awards', 'publications', 'volunteer', 'references', 'custom'],
    label: 'Header Banner',
  },
  'swiss-grid': {
    archetype: 'swiss-grid',
    columns: 1,
    headerStyle: 'inline-meta',
    dividerStyle: 'line',
    datePlacement: 'left-column',
    skillDisplay: 'grouped',
    photoPlacement: 'top-right',
    sidebarWidth: 28,
    borderStyle: 'top-bar',
    uppercaseHeadings: false,
    showIcons: false,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'education', 'skills', 'publications', 'awards', 'certifications', 'languages', 'volunteer', 'references', 'custom'],
    label: 'Swiss Grid',
  },
  'timeline-modern': {
    archetype: 'timeline-modern',
    columns: 1,
    headerStyle: 'split',
    dividerStyle: 'underline-short',
    datePlacement: 'left-column',
    skillDisplay: 'tags',
    photoPlacement: 'top-left',
    sidebarWidth: 30,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: true,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'experience', 'education', 'projects', 'skills', 'certifications', 'awards', 'languages', 'volunteer', 'publications', 'references', 'custom'],
    label: 'Timeline Layout',
  },
  'executive-boxed': {
    archetype: 'executive-boxed',
    columns: 2,
    headerStyle: 'framed',
    dividerStyle: 'thick',
    datePlacement: 'right',
    skillDisplay: 'grid',
    photoPlacement: 'top-right',
    sidebarWidth: 34,
    borderStyle: 'double',
    uppercaseHeadings: true,
    showIcons: false,
    sidebarSections: ['education', 'awards', 'certifications', 'skills', 'languages'],
    defaultSectionOrder: ['summary', 'experience', 'awards', 'education', 'skills', 'certifications', 'projects', 'languages', 'publications', 'volunteer', 'references', 'custom'],
    label: 'Executive Framed',
  },
  'compact-dense': {
    archetype: 'compact-dense',
    columns: 2,
    headerStyle: 'inline-meta',
    dividerStyle: 'tinted-band',
    datePlacement: 'right',
    skillDisplay: 'grouped',
    photoPlacement: 'none',
    sidebarWidth: 32,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: false,
    sidebarSections: ['skills', 'education', 'certifications', 'languages'],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'languages', 'awards', 'publications', 'volunteer', 'references', 'custom'],
    label: 'Compact Dense',
  },
  'minimal-stripe': {
    archetype: 'minimal-stripe',
    columns: 1,
    headerStyle: 'minimal',
    dividerStyle: 'dotted',
    datePlacement: 'right',
    skillDisplay: 'list',
    photoPlacement: 'none',
    sidebarWidth: 30,
    borderStyle: 'top-bar',
    uppercaseHeadings: false,
    showIcons: false,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'languages', 'certifications', 'awards', 'publications', 'volunteer', 'references', 'custom'],
    label: 'Minimal Typography',
  },
  'creative-asymmetric': {
    archetype: 'creative-asymmetric',
    columns: 2,
    headerStyle: 'asymmetric',
    dividerStyle: 'accent-bar',
    datePlacement: 'below',
    skillDisplay: 'tags',
    photoPlacement: 'top-left',
    sidebarWidth: 35,
    borderStyle: 'frame',
    uppercaseHeadings: false,
    showIcons: true,
    sidebarSections: ['skills', 'education', 'languages', 'awards', 'projects'],
    defaultSectionOrder: ['summary', 'experience', 'projects', 'skills', 'education', 'awards', 'languages', 'certifications', 'volunteer', 'publications', 'references', 'custom'],
    label: 'Creative Portfolio',
  },
  'academic-cv': {
    archetype: 'academic-cv',
    columns: 1,
    headerStyle: 'editorial-rule',
    dividerStyle: 'line',
    datePlacement: 'left-column',
    skillDisplay: 'grouped',
    photoPlacement: 'none',
    sidebarWidth: 28,
    borderStyle: 'none',
    uppercaseHeadings: true,
    showIcons: false,
    sidebarSections: [],
    defaultSectionOrder: ['summary', 'education', 'experience', 'publications', 'awards', 'projects', 'volunteer', 'certifications', 'skills', 'languages', 'references', 'custom'],
    label: 'Academic CV',
  },
};

const CATEGORY_ARCHETYPE_POOL: Record<ResumeCategory, LayoutArchetype[]> = {
  'ATS Friendly': ['classic-single', 'minimal-stripe', 'swiss-grid', 'academic-cv', 'timeline-modern'],
  'Minimal & Clean': ['minimal-stripe', 'swiss-grid', 'classic-single', 'centered-editorial', 'timeline-modern'],
  'Professional': ['sidebar-right', 'classic-single', 'split-banner', 'executive-boxed', 'sidebar-left'],
  'Corporate': ['executive-boxed', 'classic-single', 'split-banner', 'compact-dense', 'sidebar-right'],
  'Modern': ['timeline-modern', 'sidebar-left', 'split-banner', 'creative-asymmetric', 'swiss-grid'],
  'Creative': ['creative-asymmetric', 'sidebar-left', 'split-banner', 'timeline-modern', 'sidebar-right'],
  'Academic': ['academic-cv', 'centered-editorial', 'swiss-grid', 'classic-single', 'compact-dense'],
  'Executive': ['executive-boxed', 'centered-editorial', 'split-banner', 'sidebar-right', 'classic-single'],
  'Fresher & Student': ['classic-single', 'minimal-stripe', 'sidebar-left', 'timeline-modern', 'compact-dense'],
};

// EXACT Phase 02 distribution: 20 + 20 + 20 + 20 + 20 + 15 + 10 + 10 + 15 = 150
const CATEGORY_NAMES: Record<ResumeCategory, string[]> = {
  'ATS Friendly': [
    'Clean Ledger', 'Direct Parse', 'Standard Serif', 'Clear Path', 'Linear Pro',
    'Meridian ATS', 'Baseline One', 'Plaintext Pro', 'Crisp Record', 'Vector Single',
    'Exact Grid', 'Structured CV', 'Aperture ATS', 'Civic Standard', 'Pure Column',
    'Parser First', 'Simple Folio', 'Harbor ATS', 'Readable Line', 'Neutral Script',
  ],
  'Minimal & Clean': [
    'Quiet Rule', 'Paper Margin', 'Nordic Line', 'Airy Sans', 'Monograph',
    'Stillwater', 'Draftsman', 'White Space', 'Fine Hairline', 'Solstice',
    'Alabaster', 'Sora Light', 'Calm Grid', 'Ink & Bond', 'Folio One',
    'Crisp Margin', 'Breathing Room', 'Gallery White', 'Feather Rule', 'Pure Editorial',
  ],
  'Professional': [
    'Keystone', 'Harbor Pro', 'Bridgeway', 'Summit Desk', 'Sterling',
    'Redwood', 'Compass', 'Beacon', 'Vanguard', 'Anchor Point',
    'Cornerstone', 'Linden', 'Broadsheet', 'Pinnacle', 'Halcyon',
    'Belvedere', 'Crestline', 'Landmark', 'Northgate', 'Wayfarer',
  ],
  'Corporate': [
    'Boardroom', 'Charter', 'Capital Grid', 'Citadel', 'Mercantile',
    'Herald', 'Bourse', 'Counsel', 'Alder House', 'Sovereign',
    'Garrison', 'Clearwater', 'Directorate', 'Exchange', 'Veritas',
    'Steward', 'Bankers Rule', 'Fiduciary', 'Equity Sheet', 'Concord',
  ],
  'Modern': [
    'Kinetic', 'Axis Split', 'Chronicle', 'Vector Edge', 'Gridline',
    'Helios', 'Modular', 'Tempo', 'Strata', 'Parallax',
    'Cadence', 'Vertex', 'Linear Duo', 'Atelier', 'Horizon',
    'Relay', 'Signal Grid', 'Prism Split', 'Vector Flow', 'Contour',
  ],
  'Creative': [
    'Editorial Cut', 'Studio Poster', 'Gallery Rail', 'Collage Form', 'Typehouse',
    'Printshop', 'Asymmetry', 'Monocle', 'Artisan', 'Bauhaus Split',
    'Lookbook', 'Zine Grid', 'Canvas Left', 'Drafting Table', 'Pressroom',
  ],
  'Academic': [
    'Oxford Dossier', 'Symposium', 'Faculty Record', 'Archival', 'Thesis Grid',
    'Colloquium', 'Fellowship', 'Curricula', 'Bibliograph', 'Seminar',
  ],
  'Executive': [
    'Chairman', 'Principal', 'Managing Dir.', 'Board Brief', 'Chancellor',
    'Senatorial', 'Legacy Rule', 'Crown Folio', 'Cabinet', 'Provost',
  ],
  'Fresher & Student': [
    'First Step', 'Launchpad', 'Campus One', 'Entry Grid', 'Bright Start',
    'Early Career', 'Intern Ready', 'Honors Sheet', 'Lab Assistant', 'Scholar One',
    'Dean List', 'Co-op Format', 'Study Rail', 'Capstone', 'Graduate Sans',
  ],
};

const HEADER_ROTATION: HeaderStyle[] = [
  'left', 'centered', 'split', 'banner', 'minimal', 'stacked', 'framed', 'asymmetric', 'inline-meta', 'editorial-rule',
];
const DIVIDER_ROTATION: DividerStyle[] = [
  'line', 'double', 'thick', 'dotted', 'accent-bar', 'underline-short', 'tinted-band', 'none',
];
const SKILL_ROTATION: SkillDisplay[] = ['list', 'tags', 'grid', 'bars', 'dots', 'grouped'];
const DATE_ROTATION: DatePlacement[] = ['right', 'left-column', 'below', 'inline'];

function slugify(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const SECTION_ORDER_VARIANTS: SectionType[][] = [
  ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'awards', 'languages', 'publications', 'volunteer', 'references', 'custom'],
  ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'languages', 'awards', 'publications', 'volunteer', 'references', 'custom'],
  ['summary', 'education', 'experience', 'projects', 'skills', 'awards', 'certifications', 'languages', 'volunteer', 'publications', 'references', 'custom'],
  ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages', 'awards', 'publications', 'volunteer', 'references', 'custom'],
  ['summary', 'experience', 'awards', 'education', 'publications', 'projects', 'skills', 'certifications', 'languages', 'volunteer', 'references', 'custom'],
];

function buildResumeTemplates(): ResumeTemplate[] {
  const templates: ResumeTemplate[] = [];
  let globalIdx = 0;

  RESUME_CATEGORIES.forEach((category, catIdx) => {
    const names = CATEGORY_NAMES[category];
    const pool = CATEGORY_ARCHETYPE_POOL[category];

    names.forEach((name, idx) => {
      const archetype = pool[idx % pool.length];
      const base = ARCHETYPE_BLUEPRINTS[archetype];
      const palette = PALETTES[(globalIdx * 5 + catIdx) % PALETTES.length];
      const pairing = FONT_PAIRINGS[(globalIdx * 7 + idx) % FONT_PAIRINGS.length];

      const isAts = category === 'ATS Friendly' || (category === 'Fresher & Student' && base.columns === 1 && idx % 3 === 0);
      const headerStyle: HeaderStyle = isAts
        ? (idx % 4 === 0 ? 'left' : idx % 4 === 1 ? 'centered' : idx % 4 === 2 ? 'inline-meta' : 'editorial-rule')
        : HEADER_ROTATION[(globalIdx + idx) % HEADER_ROTATION.length];
      const dividerStyle: DividerStyle = isAts
        ? (idx % 3 === 0 ? 'line' : idx % 3 === 1 ? 'thick' : 'double')
        : DIVIDER_ROTATION[(globalIdx + catIdx) % DIVIDER_ROTATION.length];
      const skillDisplay: SkillDisplay = isAts
        ? (idx % 3 === 0 ? 'list' : idx % 3 === 1 ? 'grouped' : 'grid')
        : SKILL_ROTATION[(globalIdx + idx * 2) % SKILL_ROTATION.length];
      const datePlacement: DatePlacement =
        archetype === 'timeline-modern' || archetype === 'swiss-grid' || archetype === 'academic-cv'
          ? 'left-column'
          : isAts
          ? (idx % 2 === 0 ? 'right' : 'inline')
          : DATE_ROTATION[(globalIdx + idx) % DATE_ROTATION.length];

      const isStackedSidebar = headerStyle === 'stacked' || headerStyle === 'asymmetric' || archetype === 'sidebar-left';
      const columns: 1 | 2 = isAts ? 1 : (isStackedSidebar ? 2 : base.columns);
      const isDarkSidebar = columns === 2 && archetype === 'sidebar-left' && idx % 2 === 1 && !isAts;
      const isBanner = headerStyle === 'banner';
      const supportsPhoto = !isAts && archetype !== 'compact-dense' && (idx % 2 === 0 || base.photoPlacement !== 'none');
      const photoPlacement: PhotoPlacement = supportsPhoto
        ? (base.photoPlacement === 'none' ? (idx % 2 === 0 ? 'top-right' : 'top-left') : base.photoPlacement)
        : 'none';

      const baseFontSize = Number((archetype === 'compact-dense' ? 8.8 + (idx % 3) * 0.2 : 9.2 + (idx % 4) * 0.25).toFixed(2));
      const sectionSpacing = 12 + (globalIdx % 5) * 2;
      const sidebarWidth = Math.max(27, Math.min(37, base.sidebarWidth + ((idx % 5) - 2)));
      const sidebarBg = isDarkSidebar
        ? palette.sidebarBg
        : palette.sidebarBg.startsWith('#0') || palette.sidebarBg.startsWith('#1') || palette.sidebarBg.startsWith('#2')
        ? '#F4F5F7'
        : palette.sidebarBg;
      const sidebarText = isDarkSidebar ? palette.sidebarText : palette.text;

      // Fresher & Student prioritize Education before Experience on half the layouts
      const sectionOrder =
        category === 'Fresher & Student' && idx % 2 === 0
          ? SECTION_ORDER_VARIANTS[2]
          : category === 'Academic'
          ? SECTION_ORDER_VARIANTS[4]
          : SECTION_ORDER_VARIANTS[(catIdx + idx) % SECTION_ORDER_VARIANTS.length];

      const recommendedPages: 1 | 2 | 3 =
        category === 'Academic'
          ? (idx % 2 === 0 ? 3 : 2)
          : category === 'Executive'
          ? 2
          : (idx % 5 === 4 ? 2 : 1);

      const useNeutralAccent = isAts && idx % 4 === 0;
      const design: DesignSettings = {
        fontFamily: pairing.body,
        headingFontFamily: pairing.heading,
        fontSize: baseFontSize,
        headingScale: Number((1.05 + (idx % 5) * 0.06).toFixed(2)),
        textColor: palette.text,
        mutedColor: palette.muted,
        accentColor: useNeutralAccent ? '#18181B' : palette.accent,
        backgroundColor: palette.pageBg,
        sidebarBgColor: isAts ? '#FFFFFF' : sidebarBg,
        sidebarTextColor: isAts ? palette.text : sidebarText,
        headerBgColor: isBanner ? palette.headerBg : '#FFFFFF',
        headerTextColor: isBanner ? palette.headerText : palette.text,
        lineHeight: archetype === 'compact-dense' ? 1.32 : Number((1.38 + (idx % 4) * 0.05).toFixed(2)),
        letterSpacing: idx % 5 === 0 ? 0.01 : 0,
        sectionSpacing,
        paragraphSpacing: 3 + (idx % 3),
        borderStyle: isAts ? 'none' : (idx % 4 === 0 ? 'top-bar' : base.borderStyle),
        dividerStyle,
        columns,
        sidebarWidth,
        headerStyle,
        datePlacement,
        skillDisplay,
        photoPlacement,
        textAlign: 'left',
        uppercaseHeadings: idx % 3 !== 2 ? base.uppercaseHeadings : !base.uppercaseHeadings,
        showIcons: isAts ? false : (idx % 2 === 0 ? base.showIcons : !base.showIcons),
      };

      const id = `res-${slugify(category)}-${String(idx + 1).padStart(2, '0')}`;
      const matchingCoverLetterId = `cl-${String((globalIdx % 30) + 1).padStart(2, '0')}`;

      templates.push({
        id,
        name,
        documentType: 'resume',
        category,
        archetype,
        description: `${base.label} · ${pairing.label} · ${useNeutralAccent ? 'Charcoal Neutral' : palette.name}`,
        tags: [
          category,
          base.label,
          columns === 2 ? 'Two-Column' : 'Single-Column',
          isAts ? 'ATS Safe' : 'Visual',
          recommendedPages === 1 ? '1-Page' : 'Multi-Page',
        ],
        atsFriendly: isAts,
        supportsPhoto,
        recommendedPages,
        defaultSectionOrder: sectionOrder,
        sidebarSectionTypes: columns === 2 ? (base.sidebarSections.length > 0 ? base.sidebarSections : ['skills', 'education', 'certifications', 'languages']) : [],
        matchingCoverLetterId,
        design,
        defaultPage: {
          marginTopMm: archetype === 'compact-dense' ? 10 : category === 'Academic' ? 16 : 13 + (idx % 3),
          marginBottomMm: archetype === 'compact-dense' ? 10 : category === 'Academic' ? 16 : 13 + (idx % 3),
          marginLeftMm: archetype === 'compact-dense' ? 11 : category === 'Academic' ? 16 : 14 + (idx % 2),
          marginRightMm: archetype === 'compact-dense' ? 11 : category === 'Academic' ? 16 : 14 + (idx % 2),
          showPageNumbers: recommendedPages > 1,
        },
      });

      globalIdx++;
    });
  });

  return templates;
}

const CV_PRESETS: { name: string; category: ResumeCategory; archetype: LayoutArchetype; desc: string }[] = [
  { name: 'Oxford Scholarly Vitae', category: 'Academic', archetype: 'academic-cv', desc: 'Multi-page faculty CV with publication numbering and wide scholarly margins' },
  { name: 'Research Fellow Dossier', category: 'Academic', archetype: 'swiss-grid', desc: 'Left-date Swiss grid ideal for laboratory appointments and grants' },
  { name: 'Medical & Clinical CV', category: 'Professional', archetype: 'classic-single', desc: 'Clear clinical training, licensure, and peer-reviewed publications flow' },
  { name: 'Executive Board Vitae', category: 'Executive', archetype: 'executive-boxed', desc: 'Framed board-level credentials with dual-column competencies' },
  { name: 'Principal Scientist CV', category: 'Academic', archetype: 'centered-editorial', desc: 'Centered serif masthead built for multi-page grant committees' },
  { name: 'Legal Counsel Dossier', category: 'Corporate', archetype: 'classic-single', desc: 'Traditional serif typography with bar admissions and case history' },
  { name: 'Architectural Practice CV', category: 'Creative', archetype: 'creative-asymmetric', desc: 'Asymmetric studio header with project archive and exhibitions' },
  { name: 'University Dean Profile', category: 'Academic', archetype: 'split-banner', desc: 'Full-width institutional banner with committee service rail' },
  { name: 'Engineering Ph.D. Vitae', category: 'Modern', archetype: 'compact-dense', desc: 'High-density technical CV balancing patents, code, and papers' },
  { name: 'Postdoctoral Application', category: 'Academic', archetype: 'minimal-stripe', desc: 'Airy minimalist CV highlighting teaching, fellowships, and awards' },
  { name: 'Biomedical Investigator', category: 'Academic', archetype: 'sidebar-right', desc: 'Main publication stream with grants and honors in right rail' },
  { name: 'Senior Economist CV', category: 'Corporate', archetype: 'swiss-grid', desc: 'Structured policy briefs, working papers, and institutional roles' },
  { name: 'Museum Curator Vitae', category: 'Creative', archetype: 'centered-editorial', desc: 'Refined editorial monograph layout for exhibitions and catalogs' },
  { name: 'Global Executive Dossier', category: 'Executive', archetype: 'sidebar-left', desc: 'Deep navy left column with leadership tenure and board seats' },
  { name: 'Humanities Faculty CV', category: 'Academic', archetype: 'academic-cv', desc: 'Traditional book, chapter, and symposium citation hierarchy' },
  { name: 'Tech Research Lead CV', category: 'Modern', archetype: 'timeline-modern', desc: 'Chronological timeline spine linking patents, papers, and systems' },
  { name: 'Policy & NGO Director CV', category: 'Professional', archetype: 'split-banner', desc: 'International fieldwork summary with languages and funding rail' },
  { name: 'Graduate Thesis CV', category: 'Fresher & Student', archetype: 'classic-single', desc: 'Clean single-column foundation for doctoral program applications' },
  { name: 'Clinical Trial Lead CV', category: 'Corporate', archetype: 'executive-boxed', desc: 'Structured regulatory milestones, certifications, and publications' },
  { name: 'Design Director Dossier', category: 'Creative', archetype: 'minimal-stripe', desc: 'Editorial typography showcasing talks, jury service, and awards' },
];

function buildCvTemplates(): ResumeTemplate[] {
  return CV_PRESETS.map((preset, idx) => {
    const base = ARCHETYPE_BLUEPRINTS[preset.archetype];
    const palette = PALETTES[(idx + 2) % PALETTES.length];
    const pairing = FONT_PAIRINGS[(idx + 1) % FONT_PAIRINGS.length];
    const isDarkSidebar = preset.archetype === 'sidebar-left';
    const isBanner = base.headerStyle === 'banner';
    const isAts = preset.archetype === 'classic-single' || preset.archetype === 'academic-cv';

    return {
      id: `cv-${String(idx + 1).padStart(2, '0')}`,
      name: preset.name,
      documentType: 'cv',
      category: preset.category,
      archetype: preset.archetype,
      description: preset.desc,
      tags: ['CV', 'Multi-Page', preset.category, base.label],
      atsFriendly: isAts,
      supportsPhoto: preset.archetype !== 'academic-cv' && preset.archetype !== 'compact-dense',
      recommendedPages: idx % 3 === 0 ? 3 : 2,
      defaultSectionOrder: base.defaultSectionOrder,
      sidebarSectionTypes: base.sidebarSections,
      matchingCoverLetterId: `cl-${String((idx % 36) + 1).padStart(2, '0')}`,
      defaultPage: {
        showPageNumbers: true,
        pageNumberFormat: 'page-of-total',
        marginTopMm: 16,
        marginBottomMm: 16,
        marginLeftMm: 16,
        marginRightMm: 16,
      },
      design: {
        fontFamily: pairing.body,
        headingFontFamily: pairing.heading,
        fontSize: Number((9.3 + (idx % 3) * 0.2).toFixed(2)),
        headingScale: 1.15,
        textColor: palette.text,
        mutedColor: palette.muted,
        accentColor: palette.accent,
        backgroundColor: palette.pageBg,
        sidebarBgColor: isDarkSidebar ? palette.sidebarBg : '#F5F6F8',
        sidebarTextColor: isDarkSidebar ? palette.sidebarText : palette.text,
        headerBgColor: isBanner ? palette.headerBg : '#FFFFFF',
        headerTextColor: isBanner ? palette.headerText : palette.text,
        lineHeight: 1.48,
        letterSpacing: 0,
        sectionSpacing: 16 + (idx % 2) * 2,
        paragraphSpacing: 5,
        borderStyle: base.borderStyle,
        dividerStyle: base.dividerStyle,
        columns: base.columns,
        sidebarWidth: base.sidebarWidth,
        headerStyle: base.headerStyle,
        datePlacement: base.datePlacement,
        skillDisplay: base.skillDisplay,
        photoPlacement: base.photoPlacement,
        textAlign: 'left',
        uppercaseHeadings: base.uppercaseHeadings,
        showIcons: base.showIcons,
      },
    };
  });
}

const COVER_ARCHETYPES: { archetype: CoverLetterArchetype; headerStyle: HeaderStyle; label: string }[] = [
  { archetype: 'classic-business', headerStyle: 'left', label: 'Classic Business' },
  { archetype: 'modern-split', headerStyle: 'split', label: 'Split Letterhead' },
  { archetype: 'sidebar-letterhead', headerStyle: 'stacked', label: 'Sidebar Contact' },
  { archetype: 'editorial-centered', headerStyle: 'centered', label: 'Centered Editorial' },
  { archetype: 'banner-formal', headerStyle: 'banner', label: 'Contrast Banner' },
  { archetype: 'minimal-accent', headerStyle: 'minimal', label: 'Minimal Top-Rule' },
  { archetype: 'framed-letterhead', headerStyle: 'framed', label: 'Framed Letterhead' },
  { archetype: 'two-column-meta', headerStyle: 'inline-meta', label: 'Two-Column Meta' },
  { archetype: 'ribbon-editorial', headerStyle: 'editorial-rule', label: 'Ribbon Editorial' },
];

const COVER_NAMES: Record<CoverLetterCategory, string[]> = {
  'ATS Friendly': ['Plain Ledger Letter', 'Clean Standard Cover', 'Direct Application', 'Simple Correspondence'],
  Minimal: ['Quiet Rule Letter', 'Paper Margin Note', 'Nordic Correspondence', 'Fine Hairline Cover'],
  Professional: ['Keystone Cover', 'Meridian Formal', 'Harbor Intro', 'Sterling Letter'],
  Corporate: ['Boardroom Cover', 'Capital Introduction', 'Charter Formal', 'Fiduciary Cover'],
  Modern: ['Kinetic Cover', 'Axis Split Letter', 'Gridline Intro', 'Horizon Formal'],
  Creative: ['Studio Introduction', 'Atelier Letter', 'Editorial Note', 'Monograph Letter'],
  Executive: ['Executive Correspondence', 'Oxford Letterhead', 'Principal Brief', 'Vanguard Formal'],
  Academic: ['Faculty Cover Letter', 'Research Statement Intro', 'Fellowship Application', 'Colloquium Letter'],
  'Entry-Level': ['Graduate Intro Letter', 'First Role Cover', 'Campus Application', 'Emerging Talent Note'],
};

function buildCoverLetterTemplates(resumeTemplates: ResumeTemplate[]): CoverLetterTemplate[] {
  const result: CoverLetterTemplate[] = [];
  let idx = 0;

  COVER_LETTER_CATEGORY_LIST.forEach((category, catIdx) => {
    const names = COVER_NAMES[category];
    names.forEach((name, itemIdx) => {
      const config =
        category === 'ATS Friendly' && itemIdx === 0
          ? COVER_ARCHETYPES[0]
          : COVER_ARCHETYPES[(catIdx * 2 + itemIdx) % COVER_ARCHETYPES.length];
      const palette =
        category === 'ATS Friendly'
          ? PALETTES[itemIdx % 2 === 0 ? 13 : 1]
          : PALETTES[(idx * 3 + catIdx) % PALETTES.length];
      const pairing =
        category === 'ATS Friendly'
          ? FONT_PAIRINGS[6]
          : category === 'Academic'
          ? FONT_PAIRINGS[(2 + itemIdx) % FONT_PAIRINGS.length]
          : FONT_PAIRINGS[(idx * 2 + itemIdx) % FONT_PAIRINGS.length];
      const isBanner = config.headerStyle === 'banner';
      const isSidebar = config.archetype === 'sidebar-letterhead';
      const isMetaSplit = config.archetype === 'two-column-meta';
      const isFramed = config.archetype === 'framed-letterhead';
      const isRibbon = config.archetype === 'ribbon-editorial';
      const matchedResume = resumeTemplates[(idx * 4) % resumeTemplates.length];

      result.push({
        id: `cl-${String(idx + 1).padStart(2, '0')}`,
        name,
        category,
        archetype: config.archetype,
        description: `${config.label} · ${pairing.label} · ${palette.name}`,
        tags: [
          category,
          config.label,
          isSidebar || isMetaSplit ? 'Two-Column' : 'Single-Column',
          ...(category === 'ATS Friendly' ? ['ATS-Safe'] : []),
        ],
        matchingResumeId: matchedResume.id,
        design: {
          fontFamily: pairing.body,
          headingFontFamily: pairing.heading,
          fontSize: Number((9.75 + (itemIdx % 3) * 0.25).toFixed(2)),
          headingScale: Number((1.12 + (catIdx % 4) * 0.06).toFixed(2)),
          textColor: palette.text,
          mutedColor: palette.muted,
          accentColor: palette.accent,
          backgroundColor: palette.pageBg,
          sidebarBgColor: isSidebar && itemIdx % 2 === 1 ? palette.sidebarBg : '#F4F6FA',
          sidebarTextColor: isSidebar && itemIdx % 2 === 1 ? palette.sidebarText : palette.text,
          headerBgColor: isBanner ? palette.headerBg : '#FFFFFF',
          headerTextColor: isBanner ? palette.headerText : palette.text,
          lineHeight: Number((1.48 + (itemIdx % 4) * 0.04).toFixed(2)),
          letterSpacing: isRibbon ? 0.01 : 0,
          sectionSpacing: 15 + (itemIdx % 3) * 2,
          paragraphSpacing: 8 + (catIdx % 4),
          borderStyle:
            config.archetype === 'minimal-accent' || isRibbon
              ? 'top-bar'
              : isFramed
              ? 'frame'
              : config.archetype === 'editorial-centered'
              ? 'subtle'
              : 'none',
          dividerStyle:
            config.archetype === 'editorial-centered'
              ? 'double'
              : isRibbon
              ? 'accent-bar'
              : isFramed
              ? 'underline-short'
              : idx % 2 === 0
              ? 'line'
              : 'thick',
          columns: isSidebar ? 2 : 1,
          sidebarWidth: isSidebar ? 29 + (itemIdx % 3) * 2 : 30,
          headerStyle: config.headerStyle,
          datePlacement: 'right',
          skillDisplay: 'list',
          photoPlacement: 'none',
          textAlign: category === 'ATS Friendly' ? 'left' : idx % 3 === 0 ? 'justify' : 'left',
          uppercaseHeadings: itemIdx % 2 === 0,
          showIcons: category !== 'ATS Friendly' && idx % 2 === 0,
        },
      });
      idx++;
    });
  });

  return result;
}

export const RESUME_TEMPLATES: ResumeTemplate[] = buildResumeTemplates();
export const CV_TEMPLATES: ResumeTemplate[] = buildCvTemplates();
export const COVER_LETTER_TEMPLATES: CoverLetterTemplate[] = buildCoverLetterTemplates(RESUME_TEMPLATES);
export const ALL_RESUME_CV_TEMPLATES: ResumeTemplate[] = [...RESUME_TEMPLATES, ...CV_TEMPLATES];

export function findResumeTemplate(id: string): ResumeTemplate {
  return ALL_RESUME_CV_TEMPLATES.find((t) => t.id === id) ?? RESUME_TEMPLATES[0];
}

export function findCoverLetterTemplate(id: string): CoverLetterTemplate {
  return COVER_LETTER_TEMPLATES.find((t) => t.id === id) ?? COVER_LETTER_TEMPLATES[0];
}
