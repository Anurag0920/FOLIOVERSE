import { decodeHtmlEntities } from '../utils/documentUtils';

export interface TextRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  href?: string;
  fontSizePt?: number;
}

export interface RichBlock {
  kind: 'paragraph' | 'bullet' | 'numbered' | 'heading';
  runs: TextRun[];
  index?: number;
  align?: 'left' | 'center' | 'right' | 'justify';
}

export function normalizeSafeHref(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = decodeHtmlEntities(raw).trim();
  if (!trimmed) return undefined;
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return undefined;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return `mailto:${trimmed}`;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) return `https://${trimmed}`;
  return undefined;
}

interface InlineState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  href?: string;
  fontSizePt?: number;
}

function parseFontSizeFromStyle(styleAttr: string): number | undefined {
  const m = styleAttr.match(/font-size\s*:\s*([0-9.]+)\s*(pt|px)?/i);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const unit = (m[2] || 'pt').toLowerCase();
  const pt = unit === 'px' ? n * 0.75 : n;
  return Math.max(6.5, Math.min(20, pt));
}

function parseAlignFromStyle(styleAttr: string): RichBlock['align'] | undefined {
  const m = styleAttr.match(/text-align\s*:\s*(left|center|right|justify)/i);
  if (!m) return undefined;
  return m[1].toLowerCase() as RichBlock['align'];
}

function parseInlineRuns(htmlFragment: string): TextRun[] {
  const runs: TextRun[] = [];
  const stack: InlineState[] = [{ bold: false, italic: false, underline: false }];
  const current = () => stack[stack.length - 1];

  // Strip dangerous script/style elements outright
  const cleaned = htmlFragment
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n');

  const tagRegex = /<\/?([a-zA-Z0-9]+)(?:\s+([^>]*))?>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushText = (raw: string) => {
    const decoded = decodeHtmlEntities(raw).replace(/\r?\n/g, ' ');
    if (!decoded) return;
    const st = current();
    const prev = runs[runs.length - 1];
    if (
      prev &&
      prev.bold === st.bold &&
      prev.italic === st.italic &&
      prev.underline === st.underline &&
      prev.href === st.href &&
      prev.fontSizePt === st.fontSizePt
    ) {
      prev.text += decoded;
    } else {
      runs.push({
        text: decoded,
        bold: st.bold,
        italic: st.italic,
        underline: st.underline,
        href: st.href,
        fontSizePt: st.fontSizePt,
      });
    }
  };

  while ((match = tagRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      pushText(cleaned.slice(lastIndex, match.index));
    }
    const full = match[0];
    const tag = match[1].toLowerCase();
    const attrs = match[2] || '';
    const isClosing = full.startsWith('</');

    if (isClosing) {
      if (['strong', 'b', 'em', 'i', 'u', 'a', 'span'].includes(tag) && stack.length > 1) {
        stack.pop();
      }
    } else {
      const next: InlineState = { ...current() };
      if (tag === 'strong' || tag === 'b') {
        next.bold = true;
        stack.push(next);
      } else if (tag === 'em' || tag === 'i') {
        next.italic = true;
        stack.push(next);
      } else if (tag === 'u') {
        next.underline = true;
        stack.push(next);
      } else if (tag === 'a') {
        const hrefMatch = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        next.href = normalizeSafeHref(hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3]);
        stack.push(next);
      } else if (tag === 'span') {
        const styleMatch = attrs.match(/style\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const fs = styleMatch ? parseFontSizeFromStyle(styleMatch[1] ?? styleMatch[2] ?? '') : undefined;
        if (fs) next.fontSizePt = fs;
        stack.push(next);
      }
    }
    lastIndex = tagRegex.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    pushText(cleaned.slice(lastIndex));
  }

  // Collapse double spaces across runs & trim ends cleanly
  let prevEndedSpace = true;
  const compacted: TextRun[] = [];
  for (const run of runs) {
    let t = run.text.replace(/\s+/g, ' ');
    if (prevEndedSpace) t = t.replace(/^ +/, '');
    if (!t) continue;
    prevEndedSpace = t.endsWith(' ');
    compacted.push({ ...run, text: t });
  }
  if (compacted.length > 0) {
    compacted[compacted.length - 1].text = compacted[compacted.length - 1].text.replace(/ +$/, '');
  }
  return compacted.filter((r) => r.text.length > 0);
}

/**
 * Parses sanitized document HTML into structured blocks with rich inline formatting runs.
 */
export function parseRichHtmlBlocks(html: string): RichBlock[] {
  if (!html) return [];
  const blocks: RichBlock[] = [];
  const normalized = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
  const tokenRegex = /<(ul|ol)([^>]*)>([\s\S]*?)<\/\1>|<(p|div|h4)([^>]*)>([\s\S]*?)<\/\4>/gi;

  let match: RegExpExecArray | null;
  let lastIndex = 0;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const strayRuns = parseInlineRuns(normalized.slice(lastIndex, match.index));
      if (strayRuns.length > 0) {
        blocks.push({ kind: 'paragraph', runs: strayRuns });
      }
    }
    if (match[1]) {
      const listType = match[1].toLowerCase();
      const liRegex = /<li([^>]*)>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      let num = 1;
      while ((liMatch = liRegex.exec(match[3])) !== null) {
        const align = parseAlignFromStyle(liMatch[1] || '');
        const runs = parseInlineRuns(liMatch[2]);
        if (runs.length > 0) {
          blocks.push(
            listType === 'ol'
              ? { kind: 'numbered', runs, index: num++, align }
              : { kind: 'bullet', runs, align }
          );
        }
      }
    } else if (match[4]) {
      const tag = match[4].toLowerCase();
      const align = parseAlignFromStyle(match[5] || '');
      const runs = parseInlineRuns(match[6]);
      if (runs.length > 0) {
        blocks.push({
          kind: tag === 'h4' ? 'heading' : 'paragraph',
          runs,
          align,
        });
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const tailRuns = parseInlineRuns(normalized.slice(lastIndex));
    if (tailRuns.length > 0) {
      blocks.push({ kind: 'paragraph', runs: tailRuns });
    }
  }

  return blocks;
}

export interface StyledSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  href?: string;
  fontSizePt?: number;
  width: number;
}

export function wrapRichRuns(
  runs: TextRun[],
  measure: (text: string, run: TextRun) => number,
  sanitize: (text: string) => string,
  maxWidth: number
): StyledSegment[][] {
  const lines: StyledSegment[][] = [];
  let currentLine: StyledSegment[] = [];
  let lineWidth = 0;

  // Tokenize runs into atomic word/space tokens while preserving styles
  interface Token {
    text: string;
    isSpace: boolean;
    run: TextRun;
    width: number;
  }

  const tokens: Token[] = [];
  for (const run of runs) {
    const safeText = sanitize(run.text);
    if (!safeText) continue;
    const parts = safeText.match(/\s+|\S+/g) ?? [];
    for (const p of parts) {
      const isSpace = /^\s+$/.test(p);
      const norm = isSpace ? ' ' : p;
      tokens.push({
        text: norm,
        isSpace,
        run,
        width: measure(norm, run),
      });
    }
  }

  const pushCurrentLine = () => {
    while (currentLine.length > 0 && currentLine[currentLine.length - 1].text === ' ') {
      currentLine.pop();
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
    currentLine = [];
    lineWidth = 0;
  };

  for (const tok of tokens) {
    if (tok.isSpace) {
      if (currentLine.length === 0) continue;
      if (lineWidth + tok.width <= maxWidth) {
        currentLine.push({
          text: ' ',
          bold: tok.run.bold,
          italic: tok.run.italic,
          underline: tok.run.underline,
          href: tok.run.href,
          fontSizePt: tok.run.fontSizePt,
          width: tok.width,
        });
        lineWidth += tok.width;
      } else {
        pushCurrentLine();
      }
      continue;
    }

    if (currentLine.length > 0 && lineWidth + tok.width > maxWidth) {
      pushCurrentLine();
    }

    // Break extra-long tokens (URLs, etc.) character by character
    if (tok.width > maxWidth) {
      let chunk = '';
      let chunkW = 0;
      for (const ch of tok.text) {
        const w = measure(ch, tok.run);
        if (chunk && chunkW + w > maxWidth) {
          currentLine.push({
            text: chunk,
            bold: tok.run.bold,
            italic: tok.run.italic,
            underline: tok.run.underline,
            href: tok.run.href,
            fontSizePt: tok.run.fontSizePt,
            width: chunkW,
          });
          pushCurrentLine();
          chunk = ch;
          chunkW = w;
        } else {
          chunk += ch;
          chunkW += w;
        }
      }
      if (chunk) {
        currentLine.push({
          text: chunk,
          bold: tok.run.bold,
          italic: tok.run.italic,
          underline: tok.run.underline,
          href: tok.run.href,
          fontSizePt: tok.run.fontSizePt,
          width: chunkW,
        });
        lineWidth += chunkW;
      }
    } else {
      currentLine.push({
        text: tok.text,
        bold: tok.run.bold,
        italic: tok.run.italic,
        underline: tok.run.underline,
        href: tok.run.href,
        fontSizePt: tok.run.fontSizePt,
        width: tok.width,
      });
      lineWidth += tok.width;
    }
  }

  pushCurrentLine();
  return lines;
}
