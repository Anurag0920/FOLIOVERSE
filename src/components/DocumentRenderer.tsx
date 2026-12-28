import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Globe,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  DesignSettings,
  DocumentSection,
  FolioDocument,
  SectionEntry,
} from '../types/document';
import { computePageCountFromHeight, getPageDimensionsMm, mmToPx, sanitizeHtml } from '../utils/documentUtils';

interface DocumentRendererProps {
  document: FolioDocument;
  zoom?: number;
  showPageGuides?: boolean;
  isThumbnail?: boolean;
  className?: string;
  onPageCountChange?: (count: number) => void;
}

function getBorderWrapperStyle(design: DesignSettings): React.CSSProperties {
  const thickness = design.borderThickness ?? 1.5;
  const color = design.borderColor || design.accentColor;
  switch (design.borderStyle) {
    case 'top-bar':
      return { borderTop: `${Math.max(3, thickness * 4)}px solid ${color}` };
    case 'subtle':
      return { boxShadow: `inset 0 0 0 ${Math.max(0.75, thickness)}px ${design.borderColor || 'rgba(0,0,0,0.08)'}` };
    case 'frame':
      return { boxShadow: `inset 0 0 0 ${thickness}px ${color}` };
    case 'double':
      return {
        outline: `${Math.max(1, thickness)}px solid ${color}`,
        outlineOffset: '-10px',
      };
    default:
      return {};
  }
}

function DividerLine({ design, colorOverride }: { design: DesignSettings; colorOverride?: string }) {
  const divColor = colorOverride || design.dividerColor || design.accentColor;
  const mt = design.dividerSpacing !== undefined ? Math.max(0, Math.round(design.dividerSpacing * 0.6)) : 3;
  const mb = design.dividerSpacing !== undefined ? design.dividerSpacing : design.headingSpacing ?? 6;
  const thickness = design.borderThickness ?? 1;
  switch (design.dividerStyle) {
    case 'none':
      return <div style={{ height: design.headingSpacing ?? 3 }} />;
    case 'thick':
      return <div style={{ height: Math.max(2, thickness * 1.5), backgroundColor: divColor, marginTop: mt, marginBottom: mb }} />;
    case 'double':
      return (
        <div
          style={{
            borderTop: `${Math.max(1.25, thickness)}px solid ${divColor}`,
            borderBottom: `${Math.max(0.75, thickness * 0.5)}px solid ${divColor}`,
            height: 4,
            marginTop: mt,
            marginBottom: mb,
          }}
        />
      );
    case 'dotted':
      return <div style={{ borderTop: `${Math.max(1, thickness)}px dotted ${colorOverride || design.dividerColor || design.mutedColor}`, marginTop: mt, marginBottom: mb }} />;
    case 'accent-bar':
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: mt, marginBottom: mb }}>
          <span style={{ width: 22, height: Math.max(2.5, thickness * 2), backgroundColor: divColor, display: 'inline-block' }} />
          <span style={{ flex: 1, height: 1, backgroundColor: colorOverride ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.12)', display: 'inline-block' }} />
        </div>
      );
    case 'underline-short':
      return <div style={{ width: 32, height: Math.max(2, thickness * 1.5), backgroundColor: divColor, marginTop: mt, marginBottom: mb }} />;
    case 'tinted-band':
      return null;
    default:
      return <div style={{ height: Math.max(1, thickness), backgroundColor: colorOverride ? 'rgba(255,255,255,0.35)' : divColor, opacity: colorOverride ? 1 : design.dividerColor ? 0.9 : 0.65, marginTop: mt, marginBottom: mb }} />;
  }
}

function PhotoFrame({
  doc,
  sizeOverride,
}: {
  doc: FolioDocument;
  sizeOverride?: number;
}) {
  const photo = doc.personal.photo;
  if (!photo?.dataUrl) return null;
  const shape = photo.shape ?? 'circle';
  const radius =
    photo.borderRadius !== undefined
      ? `${photo.borderRadius}px`
      : shape === 'circle'
      ? '9999px'
      : shape === 'rounded'
      ? '10px'
      : '2px';
  const w = photo.width || sizeOverride || 76;
  const h =
    photo.aspectRatio === '4:5'
      ? Math.round(w * 1.25)
      : photo.aspectRatio === '16:9'
      ? Math.round(w * 0.5625)
      : w;
  const bw = photo.borderWidth ?? 2;
  const bc = photo.borderColor || `${doc.design.accentColor}22`;

  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        overflow: 'hidden',
        flexShrink: 0,
        transform: `translate(${photo.offsetX || 0}px, ${photo.offsetY || 0}px)`,
        border: bw > 0 ? `${bw}px solid ${bc}` : 'none',
      }}
    >
      <img
        src={photo.dataUrl}
        alt={doc.personal.fullName || 'Profile photo'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  );
}

function ContactItems({
  doc,
  color,
  align = 'left',
  stacked = false,
}: {
  doc: FolioDocument;
  color: string;
  align?: 'left' | 'center' | 'right';
  stacked?: boolean;
}) {
  const p = doc.personal;
  const items = [
    { icon: Mail, value: p.email },
    { icon: Phone, value: p.phone },
    { icon: MapPin, value: p.address },
    { icon: Globe, value: p.website },
    { icon: Linkedin, value: p.linkedin },
    { icon: Github, value: p.github },
    { icon: Briefcase, value: p.portfolio || '' },
  ].filter((i) => Boolean(i.value));

  if (items.length === 0) return null;
  const showIcons = doc.design.showIcons;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: stacked ? 'column' : 'row',
        flexWrap: stacked ? 'nowrap' : 'wrap',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        gap: stacked ? '4px' : '4px 12px',
        fontSize: `${Math.max(8, doc.design.fontSize - 1.2)}pt`,
        color,
        lineHeight: 1.35,
      }}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        return (
          <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {showIcons && <Icon style={{ width: 10, height: 10, flexShrink: 0, opacity: 0.8 }} />}
            <span style={{ wordBreak: 'break-word' }}>{item.value}</span>
          </span>
        );
      })}
    </div>
  );
}

function SkillsRenderer({
  entries,
  design,
  inSidebar,
  isDarkSidebar,
  isLanguage = false,
}: {
  entries: SectionEntry[];
  design: DesignSettings;
  inSidebar: boolean;
  isDarkSidebar: boolean;
  isLanguage?: boolean;
}) {
  const textColor = inSidebar && isDarkSidebar ? design.sidebarTextColor : design.textColor;
  const mutedColor = inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.72)' : design.mutedColor;
  const barTrack = inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.08)';
  const barFill = inSidebar && isDarkSidebar ? '#FFFFFF' : design.accentColor;

  if (design.skillDisplay === 'tags') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {entries.map((e) => (
          <span
            key={e.id}
            style={{
              fontSize: `${Math.max(7.5, design.fontSize - 1)}pt`,
              padding: '2px 7px',
              borderRadius: 3,
              backgroundColor: inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.14)' : `${design.accentColor}12`,
              color: textColor,
              border: `1px solid ${inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.25)' : `${design.accentColor}2A`}`,
            }}
          >
            {e.title}
          </span>
        ))}
      </div>
    );
  }

  if (design.skillDisplay === 'bars') {
    const showLevel = design.showSkillLevels !== false;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {entries.map((e) => {
          const pct = Math.max(20, Math.min(100, ((e.level ?? 4) / 5) * 100));
          return (
            <div key={e.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: `${design.fontSize - 0.8}pt`, color: textColor, marginBottom: showLevel ? 2 : 0 }}>
                <span style={{ fontWeight: 500 }}>{e.title}</span>
                {e.subtitle && <span style={{ color: mutedColor }}>{e.subtitle}</span>}
              </div>
              {showLevel && (
                <div style={{ height: 4, width: '100%', backgroundColor: barTrack, borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, backgroundColor: barFill, borderRadius: 2 }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (design.skillDisplay === 'dots') {
    const showLevel = design.showSkillLevels !== false;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {entries.map((e) => (
          <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: `${design.fontSize - 0.6}pt`, color: textColor }}>
            <span>{e.title}</span>
            {showLevel && (
              <span style={{ display: 'inline-flex', gap: 3 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '9999px',
                      backgroundColor: n <= (e.level ?? 4) ? barFill : barTrack,
                      display: 'inline-block',
                    }}
                  />
                ))}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (design.skillDisplay === 'grouped') {
    if (isLanguage) {
      return (
        <div style={{ fontSize: `${design.fontSize - 0.35}pt`, color: textColor, lineHeight: design.lineHeight }}>
          {entries
            .map((e) => (e.subtitle ? `${e.title} (${e.subtitle})` : e.title))
            .filter(Boolean)
            .join('  ·  ')}
        </div>
      );
    }
    const groups = new Map<string, SectionEntry[]>();
    entries.forEach((e) => {
      const g = e.group?.trim() || 'Core Competencies';
      const list = groups.get(g) ?? [];
      list.push(e);
      groups.set(g, list);
    });
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {Array.from(groups.entries()).map(([groupName, list]) => (
          <div key={groupName} style={{ fontSize: `${design.fontSize - 0.4}pt`, color: textColor, lineHeight: design.lineHeight }}>
            <span style={{ fontWeight: 700 }}>{groupName}: </span>
            <span style={{ color: mutedColor }}>{list.map((i) => i.title).filter(Boolean).join(', ')}</span>
          </div>
        ))}
      </div>
    );
  }

  if (design.skillDisplay === 'grid') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: inSidebar ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: '3px 10px' }}>
        {entries.map((e) => (
          <div key={e.id} style={{ fontSize: `${design.fontSize - 0.5}pt`, color: textColor }}>
            · {e.title}{e.subtitle ? ` (${e.subtitle})` : ''}
          </div>
        ))}
      </div>
    );
  }

  // list (ATS default)
  return (
    <div style={{ fontSize: `${design.fontSize - 0.3}pt`, color: textColor, lineHeight: design.lineHeight }}>
      {entries.map((e) => (e.subtitle ? `${e.title} (${e.subtitle})` : e.title)).filter(Boolean).join('  ·  ')}
    </div>
  );
}

function SectionBlock({
  section,
  design,
  inSidebar = false,
  isDarkSidebar = false,
}: {
  section: DocumentSection;
  design: DesignSettings;
  inSidebar?: boolean;
  isDarkSidebar?: boolean;
}) {
  const textColor = inSidebar && isDarkSidebar ? design.sidebarTextColor : design.textColor;
  const mutedColor = inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.72)' : design.mutedColor;
  const headingColor = inSidebar && isDarkSidebar ? '#FFFFFF' : design.headingColor || design.accentColor;
  const isTinted = design.dividerStyle === 'tinted-band';
  const isLeftDate = !inSidebar && design.datePlacement === 'left-column';
  const headingTransform = design.headingTransform ?? (design.uppercaseHeadings ? 'uppercase' : 'none');
  const headingPt = design.headingFontSize ?? Math.max(9, design.fontSize * design.headingScale * 0.94);
  const borderWidth = design.borderThickness ?? 1;
  const secBorderColor = design.borderColor || 'rgba(0,0,0,0.12)';
  const secBorderWrapper: React.CSSProperties =
    design.sectionBorderStyle === 'solid'
      ? { border: `${borderWidth}px solid ${secBorderColor}`, padding: '10px 12px', borderRadius: 3 }
      : design.sectionBorderStyle === 'dashed'
      ? { border: `${borderWidth}px dashed ${secBorderColor}`, padding: '10px 12px', borderRadius: 3 }
      : design.sectionBorderStyle === 'subtle'
      ? { border: `${Math.max(0.75, borderWidth)}px solid ${design.borderColor || 'rgba(0,0,0,0.08)'}`, padding: '9px 11px', borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.012)' }
      : {};

  const headingStyle: React.CSSProperties = {
    fontFamily: design.headingFontFamily,
    fontSize: `${headingPt}pt`,
    fontWeight: design.headingFontWeight ?? 700,
    fontStyle: design.headingItalic ? 'italic' : 'normal',
    textDecoration: design.headingUnderline ? 'underline' : 'none',
    color: headingColor,
    textTransform: headingTransform,
    textAlign: design.sectionAlign ?? 'left',
    letterSpacing: headingTransform === 'uppercase' ? '0.07em' : `${design.letterSpacing}em`,
    wordSpacing: design.wordSpacing ? `${design.wordSpacing}em` : undefined,
    margin: 0,
    marginBottom: isTinted ? design.headingSpacing ?? 6 : 0,
    lineHeight: 1.25,
    ...(isTinted
      ? {
          backgroundColor: inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.12)' : `${design.accentColor}12`,
          padding: '3px 7px',
          borderRadius: 2,
        }
      : {}),
  };

  return (
    <section
      style={{
        marginBottom: design.sectionSpacing,
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
        fontWeight: design.bodyFontWeight ?? 400,
        wordSpacing: design.wordSpacing ? `${design.wordSpacing}em` : undefined,
        ...(section.pageBreakBefore ? { breakBefore: 'page', pageBreakBefore: 'always' } : {}),
        ...secBorderWrapper,
      }}
    >
      <h3 style={headingStyle}>{section.title}</h3>
      {!isTinted && <DividerLine design={design} colorOverride={inSidebar && isDarkSidebar ? 'rgba(255,255,255,0.75)' : undefined} />}

      {(section.type === 'summary' || section.type === 'custom') && section.body && (
        <div
          className="doc-rich-text"
          style={{
            fontSize: `${design.fontSize}pt`,
            lineHeight: design.lineHeight,
            color: textColor,
            textAlign: design.textAlign,
            letterSpacing: `${design.letterSpacing}em`,
            wordSpacing: design.wordSpacing ? `${design.wordSpacing}em` : undefined,
            fontWeight: design.bodyFontWeight ?? 400,
          }}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(section.body) }}
        />
      )}

      {(section.type === 'skills' || section.type === 'languages') && section.entries.length > 0 && (
        <SkillsRenderer
          entries={section.entries}
          design={design}
          inSidebar={inSidebar}
          isDarkSidebar={isDarkSidebar}
          isLanguage={section.type === 'languages'}
        />
      )}

      {section.type !== 'skills' && section.type !== 'languages' && section.entries.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: Math.max(4, design.paragraphSpacing * 1.4) }}>
          {section.entries.map((entry) => {
            const dateRange = [entry.startDate, entry.current ? 'Present' : entry.endDate]
              .filter(Boolean)
              .join(' – ');
            const displayTitle =
              section.type === 'education' && entry.fieldOfStudy
                ? `${entry.title}${entry.title ? ' — ' : ''}${entry.fieldOfStudy}`
                : entry.title;
            const subMeta = [
              section.type === 'projects' && entry.group ? entry.group : '',
              entry.subtitle,
              entry.location,
              section.type === 'education' && entry.grade ? `GPA/Grade: ${entry.grade}` : '',
            ]
              .filter(Boolean)
              .join(' · ');

            if (isLeftDate) {
              return (
                <div
                  key={entry.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '86px minmax(0, 1fr)',
                    gap: 14,
                    alignItems: 'stretch',
                  }}
                >
                  <div
                    style={{
                      fontSize: `${Math.max(7.5, design.fontSize - 1)}pt`,
                      color: mutedColor,
                      fontVariantNumeric: 'tabular-nums',
                      lineHeight: 1.35,
                      textAlign: 'right',
                      paddingRight: 2,
                    }}
                  >
                    {dateRange}
                  </div>
                  <div
                    style={{
                      position: 'relative',
                      paddingLeft: 14,
                      borderLeft: `1.5px solid ${design.accentColor}30`,
                      minWidth: 0,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: -4,
                        top: 4,
                        width: 6.5,
                        height: 6.5,
                        borderRadius: '9999px',
                        backgroundColor: design.accentColor,
                      }}
                    />
                    <div style={{ fontWeight: 700, fontSize: `${design.fontSize + 0.4}pt`, color: textColor, lineHeight: 1.3 }}>
                      {displayTitle}
                    </div>
                    {subMeta && (
                      <div style={{ fontSize: `${design.fontSize - 0.5}pt`, color: mutedColor, fontStyle: 'italic', marginBottom: 2 }}>
                        {subMeta}
                      </div>
                    )}
                    {entry.description && (
                      <div
                        className="doc-rich-text"
                        style={{
                          fontSize: `${design.fontSize - 0.3}pt`,
                          lineHeight: design.lineHeight,
                          color: textColor,
                          textAlign: design.textAlign,
                        }}
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(entry.description) }}
                      />
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={entry.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: `${design.fontSize + 0.35}pt`, color: textColor, lineHeight: 1.3 }}>
                    {displayTitle}
                    {design.datePlacement === 'inline' && dateRange && (
                      <span style={{ fontWeight: 400, color: mutedColor, fontSize: `${design.fontSize - 0.8}pt`, marginLeft: 8 }}>
                        ({dateRange})
                      </span>
                    )}
                  </div>
                  {design.datePlacement === 'right' && dateRange && (
                    <div
                      style={{
                        fontSize: `${Math.max(7.5, design.fontSize - 1)}pt`,
                        color: mutedColor,
                        whiteSpace: 'nowrap',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {dateRange}
                    </div>
                  )}
                </div>
                {(subMeta || (design.datePlacement === 'below' && dateRange)) && (
                  <div style={{ fontSize: `${design.fontSize - 0.5}pt`, color: mutedColor, marginTop: 1, marginBottom: 2 }}>
                    {subMeta}
                    {design.datePlacement === 'below' && dateRange ? `${subMeta ? '  ·  ' : ''}${dateRange}` : ''}
                  </div>
                )}
                {entry.link && (
                  <div style={{ fontSize: `${design.fontSize - 1.1}pt`, color: inSidebar && isDarkSidebar ? '#FFFFFF' : design.linkColor || design.accentColor, marginBottom: 2 }}>
                    {entry.link}
                  </div>
                )}
                {entry.description && (
                  <div
                    className="doc-rich-text"
                    style={{
                      fontSize: `${design.fontSize - 0.3}pt`,
                      lineHeight: design.lineHeight,
                      color: textColor,
                      textAlign: design.textAlign,
                      letterSpacing: `${design.letterSpacing}em`,
                    }}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(entry.description) }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function isColorDark(hex: string): boolean {
  const clean = (hex || '#ffffff').replace('#', '');
  if (clean.length < 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 140;
}

export const DocumentRenderer: React.FC<DocumentRendererProps> = ({
  document: doc,
  zoom = 1,
  showPageGuides = true,
  isThumbnail = false,
  className = '',
  onPageCountChange,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);

  const dims = useMemo(() => getPageDimensionsMm(doc.page), [doc.page]);
  const widthPx = mmToPx(dims.widthMm);
  const heightPx = mmToPx(dims.heightMm);
  const { design } = doc;
  const padScale = design.pagePaddingScale ?? 1;
  const headerClearance = doc.page.showHeader ? Math.max(12, mmToPx(doc.page.headerSpacingMm) * 0.5) : 0;
  const footerClearance =
    doc.page.showFooter !== false &&
    (doc.page.showPageNumbers || doc.page.footerText || doc.page.showContactInFooter)
      ? Math.max(10, mmToPx(doc.page.footerSpacingMm) * 0.4)
      : 0;
  const padT = Math.max(mmToPx(doc.page.marginTopMm) * padScale, headerClearance ? mmToPx(doc.page.marginTopMm) * padScale + headerClearance * 0.65 : 0);
  const padR = mmToPx(doc.page.marginRightMm) * padScale;
  const padB = Math.max(mmToPx(doc.page.marginBottomMm) * padScale, footerClearance ? mmToPx(doc.page.marginBottomMm) * padScale + footerClearance * 0.5 : 0);
  const padL = mmToPx(doc.page.marginLeftMm) * padScale;
  const isDarkSidebar = isColorDark(design.sidebarBgColor);
  const borderStyle = getBorderWrapperStyle(design);

  useEffect(() => {
    if (isThumbnail) return;
    const node = sheetRef.current;
    if (!node) return;
    const measure = () => {
      const nextCount = computePageCountFromHeight(node.scrollHeight, heightPx);
      setPageCount(nextCount);
      onPageCountChange?.(nextCount);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [heightPx, isThumbnail, onPageCountChange, doc.sections, doc.design, doc.page, doc.coverLetter, doc.personal.photo, doc.signature]);

  const visibleSections = doc.sections.filter((s) => s.visible);
  const mainSections = visibleSections.filter((s) => s.column !== 'sidebar');
  const sideSections = visibleSections.filter((s) => s.column === 'sidebar');

  const nameFontSize = design.nameFontSize ?? Math.round(21 * design.headingScale);
  const headerIsBanner = design.headerStyle === 'banner';
  const headerIsCentered = design.headerStyle === 'centered' || design.headerStyle === 'editorial-rule';
  const headerIsSplit = design.headerStyle === 'split';
  const headerIsFramed = design.headerStyle === 'framed';
  const effectiveSidebarSide =
    design.sidebarSide ??
    (design.headerStyle === 'stacked' || design.headerStyle === 'asymmetric' || design.photoPlacement === 'sidebar'
      ? 'left'
      : 'right');
  const headerIsStackedLeft = design.columns === 2 && (design.headerStyle === 'stacked' || design.headerStyle === 'asymmetric' || design.photoPlacement === 'sidebar');
  const colGap = design.columnGap ?? 20;
  const verticalBorderColor = design.borderColor || 'rgba(0,0,0,0.12)';
  const verticalRuleWidth = design.borderThickness ?? 1;

  const renderResumeHeader = (inBanner = false) => {
    const hText = inBanner ? design.headerTextColor : design.textColor;
    const hMuted = inBanner ? 'rgba(255,255,255,0.85)' : design.mutedColor;
    const hAccent = inBanner ? '#FFFFFF' : design.accentColor;

    const photoInHeader =
      doc.personal.photo?.dataUrl &&
      design.photoPlacement !== 'none' &&
      !(headerIsStackedLeft && design.photoPlacement === 'sidebar');

    return (
      <header
        style={{
          ...(inBanner
            ? {
                backgroundColor: design.headerBgColor,
                padding: `${Math.max(18, padT * 0.75)}px ${padR}px 20px ${padL}px`,
                marginBottom: design.sectionSpacing,
              }
            : {
                marginBottom: design.sectionSpacing,
                ...(headerIsFramed
                  ? {
                      border: `1.2px solid ${design.accentColor}`,
                      padding: '14px 16px',
                    }
                  : {}),
                ...(design.headerStyle === 'editorial-rule'
                  ? { borderBottom: `1.5px solid ${design.accentColor}`, paddingBottom: 12 }
                  : {}),
                ...(design.headerStyle === 'minimal'
                  ? { borderBottom: '1px solid rgba(0,0,0,0.12)', paddingBottom: 10 }
                  : {}),
              }),
          textAlign: headerIsCentered ? 'center' : 'left',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: headerIsCentered ? 'column' : 'row',
            alignItems: headerIsCentered ? 'center' : 'flex-start',
            justifyContent: headerIsSplit ? 'space-between' : 'flex-start',
            gap: headerIsCentered ? 8 : 16,
          }}
        >
          {photoInHeader && (design.photoPlacement === 'top-left' || headerIsCentered) && (
            <PhotoFrame doc={doc} sizeOverride={headerIsCentered ? 72 : 68} />
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontFamily: design.headingFontFamily,
                fontSize: `${nameFontSize}pt`,
                fontWeight: 700,
                color: hText,
                margin: 0,
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
              }}
            >
              {doc.personal.fullName || 'Your Name'}
            </h1>
            {doc.personal.professionalTitle && (
              <div
                style={{
                  fontSize: `${design.fontSize + 1.4}pt`,
                  fontWeight: 500,
                  color: hAccent,
                  marginTop: 3,
                  lineHeight: 1.25,
                }}
              >
                {doc.personal.professionalTitle}
              </div>
            )}
            {!headerIsSplit && (
              <div style={{ marginTop: 8 }}>
                <ContactItems
                  doc={doc}
                  color={hMuted}
                  align={headerIsCentered ? 'center' : 'left'}
                />
              </div>
            )}
          </div>

          {headerIsSplit && (
            <div style={{ maxWidth: 230, textAlign: 'right', paddingTop: 2 }}>
              <ContactItems doc={doc} color={hMuted} align="right" stacked />
            </div>
          )}

          {photoInHeader && design.photoPlacement === 'top-right' && (
            <PhotoFrame doc={doc} sizeOverride={68} />
          )}
        </div>
      </header>
    );
  };

  const renderCoverLetter = () => {
    const cl = doc.coverLetter;
    const isSidebarCL = design.columns === 2;
    const isFramedHeader = design.headerStyle === 'framed';
    const isEditorialRule = design.headerStyle === 'editorial-rule';
    const isInlineMeta = design.headerStyle === 'inline-meta';
    const nameFont = Math.round(20 * design.headingScale);

    const headerStyleObj: React.CSSProperties = headerIsBanner
      ? {
          backgroundColor: design.headerBgColor,
          color: design.headerTextColor,
          padding: `${Math.max(22, padT * 0.85)}px ${padR}px 22px ${padL}px`,
          marginBottom: 28,
        }
      : isFramedHeader
      ? {
          border: `1.5px solid ${design.accentColor}`,
          padding: '16px 20px',
          marginBottom: 26,
          backgroundColor: `${design.accentColor}06`,
          textAlign: 'left',
        }
      : isEditorialRule
      ? {
          borderLeft: `4px solid ${design.accentColor}`,
          paddingLeft: 16,
          paddingTop: 2,
          paddingBottom: 4,
          marginBottom: 26,
          borderBottom: `1px solid ${design.dividerColor || 'rgba(0,0,0,0.14)'}`,
        }
      : {
          textAlign: headerIsCentered ? 'center' : 'left',
          borderBottom:
            design.dividerStyle === 'double'
              ? `3px double ${design.accentColor}`
              : `1.5px solid ${design.accentColor}`,
          paddingBottom: 14,
          marginBottom: 26,
        };

    const headerEl = (
      <header style={headerStyleObj}>
        <div
          style={{
            display: 'flex',
            flexDirection: headerIsCentered ? 'column' : 'row',
            justifyContent: headerIsSplit ? 'space-between' : 'flex-start',
            alignItems: headerIsCentered ? 'center' : 'flex-start',
            gap: 14,
          }}
        >
          <div style={{ flex: 1 }}>
            <h1
              style={{
                fontFamily: design.headingFontFamily,
                fontSize: `${nameFont}pt`,
                fontWeight: 700,
                color: headerIsBanner ? design.headerTextColor : design.textColor,
                margin: 0,
                lineHeight: 1.15,
              }}
            >
              {doc.personal.fullName || 'Your Name'}
            </h1>
            {cl.includeTitle && doc.personal.professionalTitle && (
              <div
                style={{
                  fontSize: `${design.fontSize + 0.8}pt`,
                  color: headerIsBanner ? 'rgba(255,255,255,0.9)' : design.accentColor,
                  marginTop: 3,
                }}
              >
                {doc.personal.professionalTitle}
              </div>
            )}
            {isFramedHeader && (
              <div
                style={{
                  width: 44,
                  height: 2,
                  backgroundColor: design.accentColor,
                  marginTop: 10,
                }}
              />
            )}
            {cl.showContactInHeader && !headerIsSplit && !isSidebarCL && (
              <div style={{ marginTop: 8 }}>
                <ContactItems
                  doc={doc}
                  color={headerIsBanner ? 'rgba(255,255,255,0.85)' : design.mutedColor}
                  align={headerIsCentered ? 'center' : 'left'}
                />
              </div>
            )}
          </div>
          {cl.showContactInHeader && headerIsSplit && !isSidebarCL && (
            <div style={{ maxWidth: 230 }}>
              <ContactItems
                doc={doc}
                color={headerIsBanner ? 'rgba(255,255,255,0.85)' : design.mutedColor}
                align="right"
                stacked
              />
            </div>
          )}
        </div>
      </header>
    );

    const recipientMeta = (
      <>
        {cl.date && (
          <div style={{ color: design.mutedColor, marginBottom: isInlineMeta ? 16 : 20, fontSize: `${Math.max(8, design.fontSize - (isInlineMeta ? 0.5 : 0))}pt` }}>
            {cl.date}
          </div>
        )}
        <div style={{ marginBottom: 18, lineHeight: 1.45, fontSize: `${Math.max(8, design.fontSize - (isInlineMeta ? 0.5 : 0))}pt` }}>
          {cl.recipientName && <div style={{ fontWeight: 700 }}>{cl.recipientName}</div>}
          {cl.recipientTitle && <div>{cl.recipientTitle}</div>}
          {cl.companyName && <div style={{ fontWeight: 600 }}>{cl.companyName}</div>}
          {cl.companyAddress && (
            <div style={{ whiteSpace: 'pre-line', color: design.mutedColor }}>{cl.companyAddress}</div>
          )}
        </div>
        {cl.subject && (
          <div
            style={{
              fontWeight: 700,
              color: design.accentColor,
              marginBottom: isInlineMeta ? 10 : 16,
              fontSize: `${Math.max(8, design.fontSize - (isInlineMeta ? 0.4 : 0))}pt`,
            }}
          >
            Re: {cl.subject}
          </div>
        )}
      </>
    );

    const proseAndSignature = (
      <>
        {cl.greeting && <div style={{ marginBottom: 14 }}>{cl.greeting}</div>}
        <div
          className="doc-rich-text"
          style={{
            textAlign: design.textAlign,
            letterSpacing: `${design.letterSpacing}em`,
            marginBottom: 22,
          }}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(cl.body) }}
        />
        <div style={{ marginTop: 22 }}>
          <div style={{ marginBottom: 10 }}>{cl.closing || 'Sincerely,'}</div>
          {doc.signature?.dataUrl && (
            <div style={{ textAlign: cl.signatureAlign, margin: '8px 0' }}>
              <img
                src={doc.signature.dataUrl}
                alt="Signature"
                style={{
                  width: cl.signatureWidth || 150,
                  maxWidth: '100%',
                  height: 'auto',
                  display: 'inline-block',
                  transform: `translate(${doc.signature.offsetX || 0}px, ${doc.signature.offsetY || 0}px)`,
                }}
              />
            </div>
          )}
          {!doc.signature?.dataUrl && <div style={{ height: 24 }} />}
          <div style={{ fontWeight: 700, fontFamily: design.headingFontFamily }}>
            {cl.signatureText || doc.personal.fullName}
          </div>
        </div>
      </>
    );

    const bodyContent = isInlineMeta && !isSidebarCL ? (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(145px, 28%) minmax(0, 1fr)',
          gap: 24,
          alignItems: 'start',
          fontSize: `${design.fontSize}pt`,
          lineHeight: design.lineHeight,
          color: design.textColor,
        }}
      >
        <aside
          style={{
            borderRight: `1px solid ${design.dividerColor || 'rgba(0,0,0,0.1)'}`,
            paddingRight: 16,
          }}
        >
          {recipientMeta}
        </aside>
        <div style={{ minWidth: 0 }}>{proseAndSignature}</div>
      </div>
    ) : (
      <div style={{ fontSize: `${design.fontSize}pt`, lineHeight: design.lineHeight, color: design.textColor }}>
        {recipientMeta}
        {proseAndSignature}
      </div>
    );

    if (isSidebarCL) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: effectiveSidebarSide === 'right' ? 'row-reverse' : 'row',
            minHeight: heightPx,
            flex: 1,
          }}
        >
          <aside
            style={{
              width: `${design.sidebarWidth}%`,
              backgroundColor: design.sidebarBgColor,
              color: isDarkSidebar ? design.sidebarTextColor : design.textColor,
              padding: `${padT}px 18px ${padB}px ${Math.max(18, padL * 0.75)}px`,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            <div>
              <h1
                style={{
                  fontFamily: design.headingFontFamily,
                  fontSize: `${Math.round(18 * design.headingScale)}pt`,
                  fontWeight: 700,
                  margin: 0,
                  lineHeight: 1.15,
                  color: isDarkSidebar ? '#FFFFFF' : design.textColor,
                }}
              >
                {doc.personal.fullName || 'Your Name'}
              </h1>
              {doc.personal.professionalTitle && (
                <div style={{ fontSize: `${design.fontSize - 0.5}pt`, marginTop: 4, color: isDarkSidebar ? 'rgba(255,255,255,0.85)' : design.accentColor }}>
                  {doc.personal.professionalTitle}
                </div>
              )}
            </div>
            <div style={{ borderTop: `1px solid ${isDarkSidebar ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.1)'}`, paddingTop: 14 }}>
              <ContactItems doc={doc} color={isDarkSidebar ? 'rgba(255,255,255,0.88)' : design.mutedColor} stacked />
            </div>
          </aside>
          <main style={{ flex: 1, padding: `${padT}px ${padR}px ${padB}px 24px`, boxSizing: 'border-box' }}>
            {bodyContent}
          </main>
        </div>
      );
    }

    return (
      <div style={{ padding: headerIsBanner ? 0 : `${padT}px ${padR}px ${padB}px ${padL}px`, boxSizing: 'border-box', minHeight: heightPx, display: 'flex', flexDirection: 'column' }}>
        {headerEl}
        <div style={{ padding: headerIsBanner ? `0 ${padR}px ${padB}px ${padL}px` : 0, flex: 1 }}>
          {bodyContent}
        </div>
      </div>
    );
  };

  const renderSignature = () => {
    if (!doc.signature?.dataUrl) return null;
    const align = doc.signature.align ?? 'left';
    return (
      <div style={{ marginTop: 18, textAlign: align }}>
        <img
          src={doc.signature.dataUrl}
          alt="Signature"
          style={{
            width: doc.signature.width || 120,
            maxWidth: '100%',
            height: 'auto',
            display: 'inline-block',
            transform: `translate(${doc.signature.offsetX || 0}px, ${doc.signature.offsetY || 0}px)`,
          }}
        />
      </div>
    );
  };

  const renderResumeBody = () => {
    // Stacked full-height sidebar archetype (supports left or right placement)
    if (headerIsStackedLeft) {
      const sideEl = (
        <aside
          style={{
            width: `${design.sidebarWidth}%`,
            backgroundColor: design.sidebarBgColor,
            color: isDarkSidebar ? design.sidebarTextColor : design.textColor,
            padding: `${padT}px 18px ${padB}px ${Math.max(16, padL * 0.72)}px`,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            ...(design.verticalDivider
              ? effectiveSidebarSide === 'right'
                ? { borderLeft: `${verticalRuleWidth}px solid ${verticalBorderColor}` }
                : { borderRight: `${verticalRuleWidth}px solid ${verticalBorderColor}` }
              : {}),
          }}
        >
          {doc.personal.photo?.dataUrl && design.photoPlacement !== 'none' && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
              <PhotoFrame doc={doc} sizeOverride={92} />
            </div>
          )}
          <div>
            <div
              style={{
                fontSize: `${Math.max(8, design.fontSize * 0.88)}pt`,
                fontWeight: design.headingFontWeight ?? 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: isDarkSidebar ? '#FFFFFF' : design.headingColor || design.accentColor,
                marginBottom: 4,
              }}
            >
              Contact
            </div>
            <DividerLine design={design} colorOverride={isDarkSidebar ? 'rgba(255,255,255,0.6)' : undefined} />
            <ContactItems doc={doc} color={isDarkSidebar ? 'rgba(255,255,255,0.88)' : design.mutedColor} stacked />
          </div>
          <div>
            {sideSections.map((sec) => (
              <SectionBlock key={sec.id} section={sec} design={design} inSidebar isDarkSidebar={isDarkSidebar} />
            ))}
          </div>
        </aside>
      );

      const mainEl = (
        <main style={{ flex: 1, padding: `${padT}px ${padR}px ${padB}px 22px`, boxSizing: 'border-box', minWidth: 0 }}>
          <header style={{ marginBottom: design.sectionSpacing + 2, borderBottom: `2px solid ${design.dividerColor || design.accentColor}`, paddingBottom: 10 }}>
            <h1
              style={{
                fontFamily: design.headingFontFamily,
                fontSize: `${nameFontSize}pt`,
                fontWeight: design.headingFontWeight ?? 700,
                color: design.textColor,
                margin: 0,
                lineHeight: 1.12,
              }}
            >
              {doc.personal.fullName || 'Your Name'}
            </h1>
            {doc.personal.professionalTitle && (
              <div style={{ fontSize: `${design.fontSize + 1.3}pt`, color: design.accentColor, fontWeight: 500, marginTop: 4 }}>
                {doc.personal.professionalTitle}
              </div>
            )}
          </header>
          {mainSections.map((sec) => (
            <SectionBlock key={sec.id} section={sec} design={design} />
          ))}
          {renderSignature()}
        </main>
      );

      return (
        <div
          style={{
            display: 'flex',
            flexDirection: effectiveSidebarSide === 'right' ? 'row-reverse' : 'row',
            minHeight: heightPx,
            flex: 1,
          }}
        >
          {sideEl}
          {mainEl}
        </div>
      );
    }

    // Standard header + 1 or 2 column body
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: heightPx }}>
        {headerIsBanner ? renderResumeHeader(true) : (
          <div style={{ padding: `${padT}px ${padR}px 0 ${padL}px` }}>
            {renderResumeHeader(false)}
          </div>
        )}
        <div
          style={{
            padding: `0 ${padR}px ${padB}px ${padL}px`,
            flex: 1,
            boxSizing: 'border-box',
          }}
        >
          {design.columns === 2 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: effectiveSidebarSide === 'left' ? 'row-reverse' : 'row',
                gap: colGap,
                alignItems: 'flex-start',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                {mainSections.map((sec) => (
                  <SectionBlock key={sec.id} section={sec} design={design} />
                ))}
              </div>
              <aside
                style={{
                  width: `${design.sidebarWidth}%`,
                  flexShrink: 0,
                  backgroundColor: design.sidebarBgColor !== '#FFFFFF' ? design.sidebarBgColor : 'transparent',
                  padding: design.sidebarBgColor !== '#FFFFFF' ? '12px 14px' : effectiveSidebarSide === 'left' ? '0 14px 0 0' : '0 0 0 14px',
                  ...(design.verticalDivider || design.sidebarBgColor === '#FFFFFF'
                    ? effectiveSidebarSide === 'left'
                      ? { borderRight: `${verticalRuleWidth}px solid ${verticalBorderColor}` }
                      : { borderLeft: `${verticalRuleWidth}px solid ${verticalBorderColor}` }
                    : {}),
                  borderRadius: 4,
                  boxSizing: 'border-box',
                }}
              >
                {sideSections.map((sec) => (
                  <SectionBlock key={sec.id} section={sec} design={design} inSidebar isDarkSidebar={isDarkSidebar} />
                ))}
              </aside>
            </div>
          ) : (
            <div>
              {visibleSections.map((sec) => (
                <SectionBlock key={sec.id} section={sec} design={design} />
              ))}
            </div>
          )}

          {renderSignature()}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`print-scale-reset ${className}`}
      style={{
        width: widthPx * zoom,
        height: isThumbnail ? heightPx * zoom : undefined,
        minHeight: isThumbnail ? undefined : heightPx * zoom,
        overflow: isThumbnail ? 'hidden' : 'visible',
      }}
    >
      <div
        ref={sheetRef}
        className="paper-sheet"
        style={{
          position: 'relative',
          width: widthPx,
          minHeight: heightPx,
          backgroundColor: design.backgroundColor || '#FFFFFF',
          fontFamily: design.fontFamily,
          color: design.textColor,
          textAlign: 'left',
          transform: zoom !== 1 ? `scale(${zoom})` : undefined,
          transformOrigin: 'top left',
          boxSizing: 'border-box',
          ['--ff-link-color' as string]: design.linkColor || design.accentColor,
          ...borderStyle,
        }}
      >
        {/* Optional running page header */}
        {doc.page.showHeader && (
          <header
            className="ff-running-header"
            style={{
              position: 'absolute',
              top: Math.max(6, mmToPx(doc.page.headerSpacingMm) * 0.55),
              left: padL,
              right: padR,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '7.5pt',
              color: design.mutedColor,
              paddingBottom: 4,
              borderBottom: '1px solid rgba(0,0,0,0.08)',
              pointerEvents: 'none',
              zIndex: 4,
            }}
          >
            <span>{doc.page.showTitleInHeader !== false ? doc.title : ''}</span>
            <span>{doc.page.headerText || ''}</span>
          </header>
        )}
        {/* Extra logos / uploaded media */}
        {doc.extraMedia?.map((item) => {
          const posStyle: React.CSSProperties =
            item.placement === 'header-left'
              ? { top: 14, left: 16 }
              : item.placement === 'footer-left'
              ? { bottom: 16, left: 16 }
              : item.placement === 'footer-right'
              ? { bottom: 16, right: 16 }
              : { top: 14, right: 16 };
          return (
            <img
              key={item.id}
              src={item.asset.dataUrl}
              alt={item.label}
              style={{
                position: 'absolute',
                width: item.asset.width || 56,
                height: 'auto',
                zIndex: 5,
                transform: `translate(${item.asset.offsetX || 0}px, ${item.asset.offsetY || 0}px)`,
                ...posStyle,
              }}
            />
          );
        })}

        {doc.type === 'cover-letter' ? renderCoverLetter() : renderResumeBody()}

        {/* Visual page break guides for every page boundary (non-printing) */}
        {showPageGuides && !isThumbnail && (
          <>
            {Array.from({ length: Math.max(1, pageCount) }).map((_, i) => (
              <div
                key={`pg-guide-${i + 2}`}
                className="no-print"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: heightPx * (i + 1),
                  left: 0,
                  right: 0,
                  borderTop: '1.5px dashed #1E40AF88',
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: -18,
                    fontSize: 10,
                    fontFamily: 'var(--font-mono)',
                    color: '#1E40AF',
                    background: '#EFF6FF',
                    padding: '1px 6px',
                    borderRadius: 3,
                  }}
                >
                  Page {i + 2} break
                </span>
              </div>
            ))}
          </>
        )}

        {/* Footer / Page number / Optional contact details */}
        {doc.page.showFooter !== false &&
          (doc.page.showPageNumbers || doc.page.footerText || doc.page.showContactInFooter) && (
            <footer
              className="ff-running-footer"
              style={{
                position: 'absolute',
                bottom: Math.max(10, mmToPx(doc.page.footerSpacingMm) * 0.65),
                left: padL,
                right: padR,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                fontSize: '7.5pt',
                color: design.mutedColor,
                pointerEvents: 'none',
              }}
            >
              <span className="truncate">
                {[
                  doc.page.footerText || '',
                  doc.page.showContactInFooter
                    ? [doc.personal.email, doc.personal.phone].filter(Boolean).join(' · ')
                    : '',
                ]
                  .filter(Boolean)
                  .join('  —  ')}
              </span>
              {doc.page.showPageNumbers && (
                <span className="ff-page-num tabular-nums shrink-0">
                  {doc.page.pageNumberFormat === 'numeric'
                    ? '1'
                    : doc.page.pageNumberFormat === 'dash'
                    ? '— 1 —'
                    : `Page 1 of ${Math.max(1, pageCount)}`}
                </span>
              )}
            </footer>
          )}
      </div>
    </div>
  );
};
