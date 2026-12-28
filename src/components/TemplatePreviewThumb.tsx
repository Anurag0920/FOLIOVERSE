import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CoverLetterTemplate, DocumentSection, FolioDocument, ResumeTemplate } from '../types/document';
import { DocumentRenderer } from './DocumentRenderer';
import {
  DEFAULT_PAGE_SETTINGS,
  SAMPLE_COVER_LETTER,
  SAMPLE_CV_SECTIONS,
  SAMPLE_PERSONAL_INFO,
  SAMPLE_RESUME_SECTIONS,
} from '../data/sampleData';

const SAMPLE_CONTINUATION_SECTIONS: DocumentSection[] = [
  {
    id: 'p2-exp',
    type: 'experience',
    title: 'Earlier Experience',
    visible: true,
    column: 'main',
    entries: [
      {
        id: 'p2-exp-1',
        title: 'Interaction Design Intern',
        subtitle: 'Signalworks Studio',
        location: 'Seattle, WA',
        startDate: '2017',
        endDate: '2018',
        description:
          '<ul><li>Built interactive Figma and HTML/CSS prototypes for enterprise dashboard navigation studies.</li><li>Documented keyboard focus order and color-contrast checklists adopted across the design team.</li></ul>',
      },
      {
        id: 'p2-exp-2',
        title: 'Undergraduate Teaching Assistant',
        subtitle: 'University of Washington · HCDE',
        location: 'Seattle, WA',
        startDate: '2016',
        endDate: '2017',
        description:
          '<ul><li>Led weekly critique labs for 36 students in typography, information architecture, and usability evaluation.</li></ul>',
      },
    ],
  },
  {
    id: 'p2-pubs',
    type: 'publications',
    title: 'Publications & Speaking',
    visible: true,
    column: 'main',
    entries: [
      {
        id: 'p2-pub-1',
        title: 'Scaling Multi-Brand Design Tokens Without Slowing Delivery',
        subtitle: 'Config Community Talk · San Francisco',
        location: '',
        startDate: '2025',
        endDate: '',
        description:
          '<p>Practical rollout patterns for W3C token pipelines, automated contrast gates, and incremental component migrations.</p>',
      },
      {
        id: 'p2-pub-2',
        title: 'Accessible Data Tables for High-Density Analytics',
        subtitle: 'Smashing Magazine · Feature Article',
        location: '',
        startDate: '2023',
        endDate: '',
        description:
          '<p>Deep dive on keyboard navigation, sticky headers, focus traps, and screen-reader announcements in web apps.</p>',
      },
    ],
  },
  {
    id: 'p2-awards',
    type: 'awards',
    title: 'Honors & Awards',
    visible: true,
    column: 'main',
    entries: [
      {
        id: 'p2-aw-1',
        title: 'Design Systems Craft Award',
        subtitle: 'Northstar Annual Product Summit',
        location: '',
        startDate: '2024',
        endDate: '',
        description: '',
      },
      {
        id: 'p2-aw-2',
        title: 'Civic Technology Innovation Recognition',
        subtitle: 'City of Portland Digital Services',
        location: '',
        startDate: '2019',
        endDate: '',
        description: '',
      },
    ],
  },
  {
    id: 'p2-volunteer',
    type: 'volunteer',
    title: 'Community & Mentoring',
    visible: true,
    column: 'main',
    entries: [
      {
        id: 'p2-vol-1',
        title: 'Portfolio Reviewer & Mentor',
        subtitle: 'AIGA Seattle · Emerging Designers Program',
        location: '',
        startDate: '2021',
        endDate: 'Present',
        current: true,
        description: '<p>Mentor 8 early-career designers annually on case study storytelling and accessibility fundamentals.</p>',
      },
    ],
  },
  {
    id: 'p2-refs',
    type: 'references',
    title: 'References',
    visible: true,
    column: 'main',
    entries: [
      {
        id: 'p2-ref-1',
        title: 'Available upon request',
        subtitle: 'Former engineering directors, staff designers, and product leaders at Northstar Workspace and Kestrel Analytics.',
        location: '',
        startDate: '',
        endDate: '',
        description: '',
      },
    ],
  },
];

interface TemplatePreviewThumbProps {
  template: ResumeTemplate | CoverLetterTemplate;
  type: 'resume' | 'cv' | 'cover-letter';
  width?: number;
  fluid?: boolean;
  lazy?: boolean;
  pageNumber?: 1 | 2;
  useExtendedSample?: boolean;
}

export const TemplatePreviewThumb: React.FC<TemplatePreviewThumbProps> = React.memo(({
  template,
  type,
  width = 240,
  fluid = false,
  lazy = false,
  pageNumber = 1,
  useExtendedSample = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(!lazy);
  const [measuredWidth, setMeasuredWidth] = useState<number>(width);

  useEffect(() => {
    if (!fluid) return;
    const node = hostRef.current;
    if (!node) return;
    const update = () => {
      const next = Math.round(node.getBoundingClientRect().width);
      if (next > 0) setMeasuredWidth(next);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, [fluid]);

  useEffect(() => {
    if (!lazy || visible) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [lazy, visible]);

  const previewDoc: FolioDocument = useMemo(() => {
    const isCover = type === 'cover-letter';
    const isResumeTpl = !isCover && 'sidebarSectionTypes' in template;
    const isPage2 = pageNumber === 2 && !isCover;
    const baseSections = isPage2
      ? SAMPLE_CONTINUATION_SECTIONS
      : type === 'cv' || useExtendedSample
      ? SAMPLE_CV_SECTIONS
      : SAMPLE_RESUME_SECTIONS;

    return {
      id: `preview-${template.id}-p${pageNumber}`,
      title: template.name,
      type,
      templateId: template.id,
      createdAt: 0,
      updatedAt: 0,
      personal: isPage2
        ? {
            ...SAMPLE_PERSONAL_INFO,
            professionalTitle: `${SAMPLE_PERSONAL_INFO.professionalTitle} — Page 2`,
          }
        : SAMPLE_PERSONAL_INFO,
      sections: isCover
        ? []
        : baseSections.map((s) => ({
            ...s,
            column:
              isResumeTpl &&
              template.design.columns === 2 &&
              template.sidebarSectionTypes.includes(s.type)
                ? ('sidebar' as const)
                : ('main' as const),
          })),
      coverLetter: SAMPLE_COVER_LETTER,
      signature: null,
      extraMedia: [],
      design: template.design,
      page: {
        ...DEFAULT_PAGE_SETTINGS,
        ...(isResumeTpl && template.defaultPage ? template.defaultPage : {}),
        ...(isPage2
          ? { showPageNumbers: true, footerText: `${SAMPLE_PERSONAL_INFO.fullName} · Continuation Sheet` }
          : {}),
        ...(isCover
          ? { marginTopMm: 16, marginBottomMm: 16, marginLeftMm: 16, marginRightMm: 16 }
          : {}),
      },
    };
  }, [template, type, pageNumber, useExtendedSample]);

  // A4 width at 96dpi is ~793.7px, height is ~1122.5px
  const renderWidth = fluid ? measuredWidth : width;
  const zoom = renderWidth / 793.7;
  const height = Math.round(1122.5 * zoom);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`relative overflow-hidden bg-white select-none pointer-events-none ${
        fluid ? 'w-full aspect-[210/297]' : ''
      }`}
      style={fluid ? undefined : { width, height }}
    >
      {visible ? (
        <DocumentRenderer
          document={previewDoc}
          zoom={zoom}
          showPageGuides={false}
          isThumbnail={pageNumber === 1}
        />
      ) : (
        <div className="w-full h-full bg-zinc-50 flex flex-col p-4 gap-2">
          <div className="h-3 w-2/3 bg-zinc-200 rounded-xs" />
          <div className="h-2 w-1/2 bg-zinc-100 rounded-xs" />
          <div className="h-px w-full bg-zinc-200 my-1" />
          <div className="h-2 w-full bg-zinc-100 rounded-xs" />
          <div className="h-2 w-5/6 bg-zinc-100 rounded-xs" />
          <div className="h-2 w-4/6 bg-zinc-100 rounded-xs" />
        </div>
      )}
    </div>
  );
});
