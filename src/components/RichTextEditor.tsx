import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
import { sanitizeHtml } from '../utils/documentUtils';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  label?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write details here...',
  minHeight = 96,
  label,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastExternalValue = useRef<string>(value);
  const savedRangeRef = useRef<Range | null>(null);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastExternalValue.current && document.activeElement !== el) {
      el.innerHTML = sanitizeHtml(value || '');
      lastExternalValue.current = value;
    }
  }, [value]);

  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML !== sanitizeHtml(value || '')) {
      el.innerHTML = sanitizeHtml(value || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitChange = (force = false) => {
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizeHtml(el.innerHTML);
    if (!force && cleaned === lastExternalValue.current) return;
    lastExternalValue.current = cleaned;
    onChange(cleaned);
  };

  const exec = (cmd: string, arg?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
    }
  };

  const openLinkPopover = () => {
    saveSelection();
    const sel = window.getSelection();
    const anchor = sel?.anchorNode?.parentElement?.closest('a') as HTMLAnchorElement | null;
    setLinkUrl(anchor?.getAttribute('href') || 'https://');
    setLinkOpen((o) => !o);
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('');
      setLinkOpen(false);
      return;
    }
    if (/^(javascript|vbscript|data):/i.test(trimmed)) {
      setLinkError('Only https://, http://, mailto:, or tel: links are allowed.');
      return;
    }
    const safeUrl = /^(https?:|mailto:|tel:|#)/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const escHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    setLinkError('');
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.isCollapsed) {
      const escaped = escHtml(safeUrl);
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${escaped}" target="_blank" rel="noopener noreferrer">${escaped}</a>`
      );
    } else {
      document.execCommand('createLink', false, safeUrl);
    }
    emitChange();
    setLinkOpen(false);
  };

  const applyFontSize = (ptSize: string) => {
    const el = editorRef.current;
    if (!el || !ptSize) return;
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    if (sel.isCollapsed) {
      document.execCommand('insertHTML', false, `<span style="font-size:${ptSize}">&#8203;</span>`);
    } else {
      const range = sel.getRangeAt(0);
      const fragment = range.extractContents();
      const span = document.createElement('span');
      span.style.fontSize = ptSize;
      span.appendChild(fragment);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
    emitChange();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      exec('bold');
    } else if (key === 'i') {
      e.preventDefault();
      exec('italic');
    } else if (key === 'u') {
      e.preventDefault();
      exec('underline');
    } else if (key === 'k') {
      e.preventDefault();
      openLinkPopover();
    }
  };

  const toggleSubheading = () => {
    const sel = window.getSelection();
    const inH4 = Boolean(sel?.anchorNode?.parentElement?.closest('h4'));
    exec('formatBlock', inH4 ? 'P' : 'H4');
  };

  const toolbarButtons = [
    { icon: Undo2, label: 'Undo text', action: () => exec('undo') },
    { icon: Redo2, label: 'Redo text', action: () => exec('redo') },
    { icon: Bold, label: 'Bold', action: () => exec('bold') },
    { icon: Italic, label: 'Italic', action: () => exec('italic') },
    { icon: Underline, label: 'Underline', action: () => exec('underline') },
    { icon: Heading, label: 'Toggle subheading', action: toggleSubheading },
    { icon: List, label: 'Bullet list', action: () => exec('insertUnorderedList') },
    { icon: ListOrdered, label: 'Numbered list', action: () => exec('insertOrderedList') },
    { icon: Link2, label: 'Insert link', action: openLinkPopover },
    { icon: Unlink, label: 'Remove link', action: () => exec('unlink') },
    { icon: AlignLeft, label: 'Align left', action: () => exec('justifyLeft') },
    { icon: AlignCenter, label: 'Align center', action: () => exec('justifyCenter') },
    { icon: AlignRight, label: 'Align right', action: () => exec('justifyRight') },
    { icon: AlignJustify, label: 'Justify', action: () => exec('justifyFull') },
    { icon: RemoveFormatting, label: 'Clear formatting', action: () => exec('removeFormat') },
  ];

  return (
    <div className="w-full">
      {label && <label className="block text-xs font-medium text-zinc-700 mb-1.5">{label}</label>}
      <div className="border border-zinc-200 rounded-md bg-white overflow-hidden focus-within:border-[#1E40AF] transition-colors">
        <div
          className="flex flex-nowrap md:flex-wrap items-center gap-0.5 px-1.5 py-1 bg-zinc-50 border-b border-zinc-200 overflow-x-auto md:overflow-visible ff-no-scrollbar"
          role="toolbar"
          aria-label={label ? `${label} formatting` : 'Text formatting'}
        >
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                onMouseDown={(e) => {
                  e.preventDefault();
                  btn.action();
                }}
                className="p-1.5 md:p-1 shrink-0 rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/70 transition-colors cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
          <select
            aria-label="Font size"
            title="Font size"
            defaultValue=""
            onMouseDown={saveSelection}
            onChange={(e) => {
              const val = e.target.value;
              if (val) applyFontSize(val);
              e.target.value = '';
            }}
            className="ml-1 shrink-0 px-1.5 py-0.5 text-[11px] bg-white border border-zinc-200 rounded text-zinc-700 outline-none cursor-pointer"
          >
            <option value="">Size</option>
            <option value="8.75pt">Small</option>
            <option value="10pt">Normal</option>
            <option value="11.5pt">Large</option>
            <option value="13pt">X-Large</option>
          </select>
        </div>

        {linkOpen && (
          <form
            onSubmit={applyLink}
            className="flex flex-col gap-1 px-2 py-1.5 bg-blue-50/70 border-b border-blue-200"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label="Hyperlink URL"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (linkError) setLinkError('');
                }}
                placeholder="https://example.com"
                autoFocus
                className="flex-1 min-w-0 px-2 py-1 text-[11px] bg-white border border-blue-200 rounded outline-none"
              />
              <button
                type="submit"
                className="px-2 py-1 text-[11px] font-medium text-white bg-[#1E40AF] rounded hover:bg-[#1D4ED8] cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => {
                  setLinkError('');
                  setLinkOpen(false);
                }}
                className="px-1.5 py-1 text-[11px] text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            {linkError && (
              <p role="alert" className="text-[10px] text-red-700 font-medium">
                {linkError}
              </p>
            )}
          </form>
        )}

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label || placeholder}
          data-placeholder={placeholder}
          onInput={() => emitChange()}
          onBlur={() => emitChange()}
          onKeyDown={handleKeyDown}
          className="doc-rich-text px-3 py-2 text-[13px] leading-relaxed text-zinc-800 outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400"
          style={{ minHeight }}
        />
      </div>
    </div>
  );
};
