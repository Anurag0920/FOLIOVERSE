import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CoverLetterBlock,
  CoverLetterBlockKind,
  DocumentSection,
  FolioDocument,
  SectionEntry,
  SectionType,
} from '../../types/document';
import {
  applyResumeThemeToCoverLetter,
  clearDocumentContent,
  combineCoverLetterBlocksToHtml,
  copySenderInfoFromResume,
  createEmptyEntry,
  createEmptySection,
  duplicateEntry,
  duplicateSection,
  ensureCoverLetterBlocks,
  makeId,
  reorderArray,
  restoreDefaultSectionStructure,
  SECTION_LABELS,
} from '../../utils/documentUtils';
import { RichTextEditor } from '../RichTextEditor';
import { useAppStore } from '../../store/useAppStore';

interface ContentPanelProps {
  doc: FolioDocument;
  onUpdate: (
    updater: (d: FolioDocument) => FolioDocument,
    recordHistory?: boolean,
    historyGroup?: string
  ) => void;
  onOpenSignature: () => void;
  onOpenPhotoCrop?: () => void;
}

const ALL_SECTION_TYPES: SectionType[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'internships',
  'courses',
  'certifications',
  'awards',
  'languages',
  'publications',
  'volunteer',
  'references',
  'custom',
];

function SortableEntryWrapper({
  entryId,
  index,
  total,
  label,
  onMove,
  onDuplicate,
  onDelete,
  children,
}: {
  entryId: string;
  index: number;
  total: number;
  label: string;
  onMove: (delta: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: entryId,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 15 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="p-2.5 bg-zinc-50 border border-zinc-200 rounded space-y-2"
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Drag to reorder ${label}`}
            className="p-0.5 text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-medium text-zinc-500 truncate tabular-nums">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            aria-label={`Move ${label} up`}
            title="Move up"
            onClick={() => onMove(-1)}
            className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-25 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={index >= total - 1}
            aria-label={`Move ${label} down`}
            title="Move down"
            onClick={() => onMove(1)}
            className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-25 cursor-pointer"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            aria-label={`Duplicate ${label}`}
            title="Duplicate entry"
            onClick={onDuplicate}
            className="p-0.5 text-zinc-400 hover:text-[#1E40AF] cursor-pointer"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            aria-label={`Remove ${label}`}
            title="Remove entry"
            onClick={onDelete}
            className="p-0.5 text-zinc-400 hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

function SortableSectionCard({
  section,
  sectionIndex,
  totalSections,
  isExpanded,
  twoCol,
  onToggleExpand,
  onMoveSection,
  onDuplicateSection,
  onChangeSection,
  onDeleteSection,
}: {
  section: DocumentSection;
  sectionIndex: number;
  totalSections: number;
  isExpanded: boolean;
  twoCol: boolean;
  onToggleExpand: () => void;
  onMoveSection: (delta: -1 | 1) => void;
  onDuplicateSection: () => void;
  onChangeSection: (next: DocumentSection, historyGroup?: string) => void;
  onDeleteSection: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const entrySensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 10 : 'auto',
  };

  const updateEntry = (entryId: string, patch: Partial<SectionEntry>, group?: string) => {
    onChangeSection(
      {
        ...section,
        entries: section.entries.map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
      },
      group
    );
  };

  const addEntry = () => {
    onChangeSection({
      ...section,
      entries: [...section.entries, createEmptyEntry()],
    });
  };

  const deleteEntry = (entryId: string) => {
    onChangeSection({
      ...section,
      entries: section.entries.filter((e) => e.id !== entryId),
    });
  };

  const moveEntry = (from: number, delta: -1 | 1) => {
    onChangeSection({
      ...section,
      entries: reorderArray(section.entries, from, from + delta),
    });
  };

  const cloneEntry = (entry: SectionEntry, idx: number) => {
    const next = [...section.entries];
    next.splice(idx + 1, 0, duplicateEntry(entry));
    onChangeSection({ ...section, entries: next });
  };

  const handleEntryDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = section.entries.findIndex((e) => e.id === active.id);
    const newIndex = section.entries.findIndex((e) => e.id === over.id);
    onChangeSection({
      ...section,
      entries: reorderArray(section.entries, oldIndex, newIndex),
    });
  };

  const isProse = section.type === 'summary' || section.type === 'custom';
  const isSkillLike = section.type === 'skills' || section.type === 'languages';
  const isEducation = section.type === 'education';
  const isProject = section.type === 'projects';
  const supportsLink =
    isProject ||
    section.type === 'publications' ||
    section.type === 'certifications' ||
    section.type === 'courses' ||
    section.type === 'custom';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white border border-zinc-200 rounded-md overflow-hidden"
    >
      <div className="flex items-center gap-0.5 px-2 py-2 bg-zinc-50/70">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${section.title}`}
          className="p-1 text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing touch-none"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex-1 flex items-center gap-1 text-left min-w-0 cursor-pointer py-0.5"
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          )}
          <span
            className={`text-[13px] font-medium truncate ${
              section.visible ? 'text-zinc-900' : 'text-zinc-400 line-through'
            }`}
          >
            {section.title}
          </span>
        </button>

        <button
          type="button"
          disabled={sectionIndex === 0}
          title="Move section up"
          aria-label={`Move ${section.title} up`}
          onClick={() => onMoveSection(-1)}
          className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-25 rounded cursor-pointer"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
        <button
          type="button"
          disabled={sectionIndex >= totalSections - 1}
          title="Move section down"
          aria-label={`Move ${section.title} down`}
          onClick={() => onMoveSection(1)}
          className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-25 rounded cursor-pointer"
        >
          <ArrowDown className="w-3 h-3" />
        </button>

        {twoCol && (
          <button
            type="button"
            title={`Move to ${section.column === 'sidebar' ? 'main column' : 'sidebar'}`}
            aria-label={`Switch column for ${section.title}`}
            onClick={() =>
              onChangeSection({
                ...section,
                column: section.column === 'sidebar' ? 'main' : 'sidebar',
              })
            }
            className={`p-1 rounded cursor-pointer ${
              section.column === 'sidebar'
                ? 'text-[#1E40AF] bg-blue-50'
                : 'text-zinc-400 hover:text-zinc-700'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          title="Duplicate section"
          aria-label={`Duplicate ${section.title}`}
          onClick={onDuplicateSection}
          className="p-1 text-zinc-400 hover:text-[#1E40AF] rounded cursor-pointer"
        >
          <Copy className="w-3 h-3" />
        </button>

        <button
          type="button"
          title={
            section.pageBreakBefore
              ? 'Remove page break before section'
              : 'Insert page break before section'
          }
          aria-label={`Toggle page break before ${section.title}`}
          onClick={() => onChangeSection({ ...section, pageBreakBefore: !section.pageBreakBefore })}
          className={`p-1 rounded cursor-pointer ${
            section.pageBreakBefore
              ? 'text-[#1E40AF] bg-blue-50'
              : 'text-zinc-400 hover:text-zinc-700'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title={section.visible ? 'Hide section' : 'Show section'}
          aria-label={`${section.visible ? 'Hide' : 'Show'} ${section.title}`}
          onClick={() => onChangeSection({ ...section, visible: !section.visible })}
          className="p-1 text-zinc-400 hover:text-zinc-700 rounded cursor-pointer"
        >
          {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          title="Delete section"
          aria-label={`Delete ${section.title}`}
          onClick={onDeleteSection}
          className="p-1 text-zinc-400 hover:text-red-600 rounded cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {isExpanded && (
        <div className="p-3 border-t border-zinc-200 space-y-3 bg-white">
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 mb-1">
              Section Heading
            </label>
            <input
              type="text"
              value={section.title}
              onChange={(e) =>
                onChangeSection({ ...section, title: e.target.value }, `sec-title-${section.id}`)
              }
              className="w-full px-2.5 py-1.5 text-[13px] border border-zinc-200 rounded focus:border-[#1E40AF] outline-none"
            />
          </div>

          {isProse && (
            <RichTextEditor
              label="Content"
              value={section.body || ''}
              minHeight={92}
              onChange={(html) =>
                onChangeSection({ ...section, body: html }, `sec-body-${section.id}`)
              }
              placeholder="Write your summary or section text..."
            />
          )}

          {isSkillLike && (
            <DndContext
              sensors={entrySensors}
              collisionDetection={closestCenter}
              onDragEnd={handleEntryDragEnd}
            >
              <SortableContext
                items={section.entries.map((e) => e.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {section.entries.map((entry, idx) => (
                    <SortableEntryWrapper
                      key={entry.id}
                      entryId={entry.id}
                      index={idx}
                      total={section.entries.length}
                      label={entry.title || `${section.type === 'languages' ? 'Language' : 'Skill'} ${idx + 1}`}
                      onMove={(d) => moveEntry(idx, d)}
                      onDuplicate={() => cloneEntry(entry, idx)}
                      onDelete={() => deleteEntry(entry.id)}
                    >
                      <input
                        type="text"
                        value={entry.title}
                        placeholder={
                          section.type === 'languages'
                            ? 'Language (e.g. English)'
                            : 'Skill (e.g. TypeScript)'
                        }
                        onChange={(e) =>
                          updateEntry(entry.id, { title: e.target.value }, `entry-title-${entry.id}`)
                        }
                        className="w-full px-2 py-1 text-xs bg-white border border-zinc-200 rounded focus:border-[#1E40AF] outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={section.type === 'languages' ? entry.subtitle : entry.group || ''}
                          placeholder={
                            section.type === 'languages'
                              ? 'Proficiency (e.g. Native)'
                              : 'Group (e.g. Engineering)'
                          }
                          onChange={(e) =>
                            updateEntry(
                              entry.id,
                              section.type === 'languages'
                                ? { subtitle: e.target.value }
                                : { group: e.target.value },
                              `entry-grp-${entry.id}`
                            )
                          }
                          className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-zinc-200 rounded outline-none"
                        />
                        <select
                          aria-label="Proficiency level"
                          value={entry.level ?? 4}
                          onChange={(e) => updateEntry(entry.id, { level: Number(e.target.value) })}
                          className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded tabular-nums outline-none"
                        >
                          {[1, 2, 3, 4, 5].map((lv) => (
                            <option key={lv} value={lv}>
                              {lv}/5
                            </option>
                          ))}
                        </select>
                      </div>
                    </SortableEntryWrapper>
                  ))}
                  <button
                    type="button"
                    onClick={addEntry}
                    className="w-full py-1.5 text-xs font-medium text-[#1E40AF] border border-dashed border-blue-300 rounded hover:bg-blue-50/50 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add {section.type === 'languages' ? 'Language' : 'Skill'}
                  </button>
                </div>
              </SortableContext>
            </DndContext>
          )}

          {!isProse && !isSkillLike && (
            <DndContext
              sensors={entrySensors}
              collisionDetection={closestCenter}
              onDragEnd={handleEntryDragEnd}
            >
              <SortableContext
                items={section.entries.map((e) => e.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3">
                  {section.entries.map((entry, idx) => (
                    <SortableEntryWrapper
                      key={entry.id}
                      entryId={entry.id}
                      index={idx}
                      total={section.entries.length}
                      label={entry.title || `Entry ${idx + 1}`}
                      onMove={(d) => moveEntry(idx, d)}
                      onDuplicate={() => cloneEntry(entry, idx)}
                      onDelete={() => deleteEntry(entry.id)}
                    >
                      <input
                        type="text"
                        value={entry.title}
                        placeholder={
                          isEducation
                            ? 'Degree / Program (e.g. B.S. Computer Science)'
                            : isProject
                            ? 'Project Name'
                            : section.type === 'publications'
                            ? 'Paper / Book Title'
                            : section.type === 'courses'
                            ? 'Course / Bootcamp Name'
                            : 'Role / Title'
                        }
                        onChange={(e) =>
                          updateEntry(entry.id, { title: e.target.value }, `entry-title-${entry.id}`)
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded focus:border-[#1E40AF] outline-none"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={entry.subtitle}
                          placeholder={
                            isEducation
                              ? 'Institution'
                              : section.type === 'publications'
                              ? 'Journal / Publisher'
                              : section.type === 'courses'
                              ? 'Provider / Platform'
                              : 'Company / Org'
                          }
                          onChange={(e) =>
                            updateEntry(entry.id, { subtitle: e.target.value }, `entry-sub-${entry.id}`)
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
                        />
                        <input
                          type="text"
                          value={entry.location}
                          placeholder="Location"
                          onChange={(e) =>
                            updateEntry(entry.id, { location: e.target.value }, `entry-loc-${entry.id}`)
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
                        />
                      </div>

                      {isEducation && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={entry.fieldOfStudy || ''}
                            placeholder="Field of Study"
                            onChange={(e) =>
                              updateEntry(
                                entry.id,
                                { fieldOfStudy: e.target.value },
                                `entry-field-${entry.id}`
                              )
                            }
                            className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
                          />
                          <input
                            type="text"
                            value={entry.grade || ''}
                            placeholder="Grade / GPA (e.g. 3.9/4.0)"
                            onChange={(e) =>
                              updateEntry(entry.id, { grade: e.target.value }, `entry-gpa-${entry.id}`)
                            }
                            className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded tabular-nums outline-none"
                          />
                        </div>
                      )}

                      {isProject && (
                        <select
                          aria-label="Project type"
                          value={entry.group || ''}
                          onChange={(e) => updateEntry(entry.id, { group: e.target.value })}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
                        >
                          <option value="">Project Type (Optional)</option>
                          <option value="Personal">Personal Project</option>
                          <option value="Professional">Professional Project</option>
                          <option value="Open Source">Open Source</option>
                          <option value="Academic">Academic Research</option>
                        </select>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={entry.startDate}
                          placeholder="Start (e.g. 2022)"
                          onChange={(e) =>
                            updateEntry(entry.id, { startDate: e.target.value }, `entry-sd-${entry.id}`)
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded tabular-nums outline-none"
                        />
                        <input
                          type="text"
                          value={entry.current ? 'Present' : entry.endDate}
                          disabled={entry.current}
                          placeholder="End (e.g. 2025)"
                          onChange={(e) =>
                            updateEntry(entry.id, { endDate: e.target.value }, `entry-ed-${entry.id}`)
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded tabular-nums disabled:bg-zinc-100 outline-none"
                        />
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(entry.current)}
                          onChange={(e) => updateEntry(entry.id, { current: e.target.checked })}
                          className="accent-[#1E40AF]"
                        />
                        Currently active
                      </label>

                      {supportsLink && (
                        <input
                          type="text"
                          value={entry.link || ''}
                          placeholder="URL / DOI / Credential link (optional)"
                          onChange={(e) =>
                            updateEntry(entry.id, { link: e.target.value }, `entry-lnk-${entry.id}`)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
                        />
                      )}

                      <RichTextEditor
                        value={entry.description}
                        minHeight={72}
                        placeholder="Key achievements, bullet points, or details..."
                        onChange={(html) =>
                          updateEntry(entry.id, { description: html }, `entry-desc-${entry.id}`)
                        }
                      />
                    </SortableEntryWrapper>
                  ))}
                  <button
                    type="button"
                    onClick={addEntry}
                    className="w-full py-1.5 text-xs font-medium text-[#1E40AF] border border-dashed border-blue-300 rounded hover:bg-blue-50/50 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Entry
                  </button>
                </div>
              </SortableContext>
            </DndContext>
          )}

          {section.type === 'custom' && (
            <button
              type="button"
              onClick={addEntry}
              className="w-full py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded hover:bg-zinc-50 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Structured Entry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ClearableField({
  id,
  label,
  value,
  type = 'text',
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  type?: string;
  placeholder?: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] font-medium text-zinc-600 mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-2.5 pr-6 py-1.5 text-xs border border-zinc-200 rounded focus:border-[#1E40AF] outline-none"
        />
        {value && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
            onClick={() => onChange('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-300 hover:text-zinc-600 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

const CL_BLOCK_KIND_LABELS: Record<CoverLetterBlockKind, string> = {
  opening: 'Opening',
  body: 'Body Paragraph',
  closing: 'Closing',
  custom: 'Custom',
};

function SortableCoverBlockCard({
  block,
  index,
  total,
  onChange,
  onMove,
  onDelete,
}: {
  block: CoverLetterBlock;
  index: number;
  total: number;
  onChange: (patch: Partial<CoverLetterBlock>) => void;
  onMove: (delta: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
    opacity: isDragging ? 0.92 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`border rounded-md bg-white overflow-hidden ${
        isDragging ? 'border-[#1E40AF] shadow-md' : 'border-zinc-200'
      }`}
    >
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-zinc-50 border-b border-zinc-200">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${block.label}`}
          title="Drag to reorder block"
          className="text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        <input
          type="text"
          aria-label={`Block label for ${block.label}`}
          value={block.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-zinc-800 outline-none focus:bg-white focus:px-1 rounded"
        />

        <select
          aria-label={`Block type for ${block.label}`}
          value={block.kind}
          onChange={(e) => onChange({ kind: e.target.value as CoverLetterBlockKind })}
          className="text-[10px] px-1.5 py-0.5 bg-white border border-zinc-200 rounded text-zinc-600 outline-none shrink-0"
        >
          {(Object.keys(CL_BLOCK_KIND_LABELS) as CoverLetterBlockKind[]).map((k) => (
            <option key={k} value={k}>
              {CL_BLOCK_KIND_LABELS[k]}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={index === 0}
          aria-label={`Move ${block.label} up`}
          title="Move block up"
          onClick={() => onMove(-1)}
          className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          aria-label={`Move ${block.label} down`}
          title="Move block down"
          onClick={() => onMove(1)}
          className="p-0.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowDown className="w-3 h-3" />
        </button>
        <button
          type="button"
          disabled={total <= 1}
          aria-label={`Delete ${block.label}`}
          title={total <= 1 ? 'At least one block is required' : 'Delete block'}
          onClick={onDelete}
          className="p-0.5 text-zinc-400 hover:text-red-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      <div className="p-2">
        <RichTextEditor
          value={block.html}
          minHeight={88}
          onChange={(html) => onChange({ html })}
          placeholder={`Write ${block.label.toLowerCase()}…`}
        />
      </div>
    </div>
  );
}

export const ContentPanel: React.FC<ContentPanelProps> = ({
  doc,
  onUpdate,
  onOpenSignature,
  onOpenPhotoCrop,
}) => {
  const [personalOpen, setPersonalOpen] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(doc.sections[0]?.id ?? null);
  const [newSectionType, setNewSectionType] = useState<SectionType>('projects');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'clear' | 'restore' | null>(null);
  const allDocs = useAppStore((s) => s.documents);
  const showToast = useAppStore((s) => s.showToast);
  const resumes = allDocs.filter((d) => d.type === 'resume' || d.type === 'cv');
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    doc.coverLetter.linkedResumeId || resumes[0]?.id || ''
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onUpdate((current) => {
      const oldIndex = current.sections.findIndex((s) => s.id === active.id);
      const newIndex = current.sections.findIndex((s) => s.id === over.id);
      return {
        ...current,
        sections: reorderArray(current.sections, oldIndex, newIndex),
      };
    });
  };

  const updatePersonal = (key: keyof FolioDocument['personal'], value: string) => {
    onUpdate(
      (current) => ({
        ...current,
        personal: { ...current.personal, [key]: value },
      }),
      true,
      `personal-${key}`
    );
  };

  const personalSection = (
    <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      <button
        type="button"
        onClick={() => setPersonalOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-zinc-50/70 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold text-zinc-900">
          <User className="w-3.5 h-3.5 text-[#1E40AF]" />
          Personal Information
        </span>
        {personalOpen ? (
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        )}
      </button>
      {personalOpen && (
        <div className="p-3 border-t border-zinc-200 space-y-2.5">
          {onOpenPhotoCrop && (
            <div className="flex items-center justify-between gap-2 p-2 bg-zinc-50 border border-zinc-200 rounded">
              <div className="flex items-center gap-2.5 min-w-0">
                {doc.personal.photo?.dataUrl ? (
                  <img
                    src={doc.personal.photo.dataUrl}
                    alt="Profile preview"
                    className="w-9 h-9 rounded-full object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-500 shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-zinc-800 truncate">
                    Profile Photo
                  </div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    {doc.personal.photo?.dataUrl ? 'Ready on layout' : 'Optional headshot'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onOpenPhotoCrop}
                  className="px-2 py-1 text-[11px] font-medium text-[#1E40AF] bg-white border border-blue-200 rounded hover:bg-blue-50 cursor-pointer"
                >
                  {doc.personal.photo?.dataUrl ? 'Change' : 'Upload'}
                </button>
                {doc.personal.photo?.dataUrl && (
                  <button
                    type="button"
                    aria-label="Remove profile photo"
                    onClick={() =>
                      onUpdate((curr) => ({
                        ...curr,
                        personal: { ...curr.personal, photo: null },
                      }))
                    }
                    className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <ClearableField
            id="ff-fullname"
            label="Full Name"
            value={doc.personal.fullName}
            placeholder="e.g. Jane Doe"
            onChange={(v) => updatePersonal('fullName', v)}
          />
          <ClearableField
            id="ff-title"
            label="Professional Title"
            value={doc.personal.professionalTitle}
            placeholder="e.g. Principal Systems Architect"
            onChange={(v) => updatePersonal('professionalTitle', v)}
          />
          <div className="grid grid-cols-2 gap-2">
            <ClearableField
              id="ff-email"
              label="Email"
              type="email"
              value={doc.personal.email}
              onChange={(v) => updatePersonal('email', v)}
            />
            <ClearableField
              id="ff-phone"
              label="Phone"
              type="tel"
              value={doc.personal.phone}
              onChange={(v) => updatePersonal('phone', v)}
            />
          </div>
          <ClearableField
            id="ff-address"
            label="Location / Address"
            value={doc.personal.address}
            onChange={(v) => updatePersonal('address', v)}
          />
          <div className="grid grid-cols-2 gap-2">
            <ClearableField
              id="ff-web"
              label="Website"
              value={doc.personal.website}
              onChange={(v) => updatePersonal('website', v)}
            />
            <ClearableField
              id="ff-linkedin"
              label="LinkedIn"
              value={doc.personal.linkedin}
              onChange={(v) => updatePersonal('linkedin', v)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ClearableField
              id="ff-github"
              label="GitHub"
              value={doc.personal.github}
              onChange={(v) => updatePersonal('github', v)}
            />
            <ClearableField
              id="ff-portfolio"
              label="Portfolio URL"
              value={doc.personal.portfolio || ''}
              placeholder="e.g. read.cv/janedoe"
              onChange={(v) => updatePersonal('portfolio', v)}
            />
          </div>
        </div>
      )}
    </div>
  );

  // --- COVER LETTER CONTENT FORM ---
  if (doc.type === 'cover-letter') {
    const cl = doc.coverLetter;
    const blocks = ensureCoverLetterBlocks(cl);
    const activeResumeId =
      selectedResumeId && resumes.some((r) => r.id === selectedResumeId)
        ? selectedResumeId
        : cl.linkedResumeId && resumes.some((r) => r.id === cl.linkedResumeId)
        ? cl.linkedResumeId
        : resumes[0]?.id || '';

    const updateCl = (patch: Partial<FolioDocument['coverLetter']>, group?: string) => {
      onUpdate(
        (current) => ({
          ...current,
          coverLetter: { ...current.coverLetter, ...patch },
        }),
        true,
        group
      );
    };

    const commitBlocks = (nextBlocks: CoverLetterBlock[], group?: string) => {
      onUpdate(
        (current) => ({
          ...current,
          coverLetter: {
            ...current.coverLetter,
            blocks: nextBlocks,
            body: combineCoverLetterBlocksToHtml(nextBlocks),
          },
        }),
        true,
        group
      );
    };

    const handleBlockDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = blocks.findIndex((b) => b.id === active.id);
      const newIndex = blocks.findIndex((b) => b.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return;
      commitBlocks(reorderArray(blocks, oldIndex, newIndex));
    };

    const addCoverBlock = (kind: CoverLetterBlockKind) => {
      const label =
        kind === 'opening'
          ? 'Opening'
          : kind === 'closing'
          ? 'Closing'
          : kind === 'custom'
          ? 'Custom Block'
          : `Body Paragraph ${blocks.filter((b) => b.kind === 'body').length + 1}`;
      const nextBlock: CoverLetterBlock = {
        id: makeId('clb'),
        kind,
        label,
        html: '<p></p>',
      };
      commitBlocks([...blocks, nextBlock]);
    };

    const applyMatchingDesign = () => {
      const target = resumes.find((r) => r.id === activeResumeId);
      if (!target) return;
      onUpdate((current) => applyResumeThemeToCoverLetter(current, target));
      showToast(`Applied design style from "${target.title}". Letter text unchanged.`, 'success');
    };

    const copySenderInfo = () => {
      const target = resumes.find((r) => r.id === activeResumeId);
      if (!target) return;
      onUpdate((current) => copySenderInfoFromResume(current, target));
      showToast(`Copied sender contact details from "${target.title}". Letter text unchanged.`, 'success');
    };

    return (
      <div className="space-y-3">
        {personalSection}

        {resumes.length > 0 && (
          <div className="bg-white border border-zinc-200 rounded-md p-3 space-y-2.5">
            <label htmlFor="ff-match-resume" className="block text-[11px] font-semibold text-zinc-800">
              Match Saved Resume / CV
            </label>
            <select
              id="ff-match-resume"
              value={activeResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={applyMatchingDesign}
                className="px-2 py-1.5 text-[11px] font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded transition-colors cursor-pointer"
              >
                Apply Matching Design
              </button>
              <button
                type="button"
                onClick={copySenderInfo}
                className="px-2 py-1.5 text-[11px] font-medium text-zinc-700 bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 rounded transition-colors cursor-pointer"
              >
                Copy Sender Info
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 leading-snug">
              Design sync updates colors and fonts only. Neither action overwrites your recipient details, subject, greeting, or letter text.
            </p>
          </div>
        )}

        <div className="bg-white border border-zinc-200 rounded-md p-3 space-y-2.5">
          <h4 className="text-[13px] font-semibold text-zinc-900">Recipient &amp; Header</h4>
          <div className="grid grid-cols-2 gap-2">
            <ClearableField
              id="cl-date"
              label="Date"
              value={cl.date}
              onChange={(v) => updateCl({ date: v }, 'cl-date')}
            />
            <ClearableField
              id="cl-rec-name"
              label="Recipient Name"
              value={cl.recipientName}
              onChange={(v) => updateCl({ recipientName: v }, 'cl-rec-name')}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ClearableField
              id="cl-rec-title"
              label="Recipient Title"
              value={cl.recipientTitle}
              onChange={(v) => updateCl({ recipientTitle: v }, 'cl-rec-title')}
            />
            <ClearableField
              id="cl-company"
              label="Company"
              value={cl.companyName}
              onChange={(v) => updateCl({ companyName: v }, 'cl-company')}
            />
          </div>
          <div>
            <label htmlFor="cl-address" className="block text-[11px] font-medium text-zinc-600 mb-1">
              Company Address
            </label>
            <textarea
              id="cl-address"
              rows={2}
              value={cl.companyAddress}
              onChange={(e) => updateCl({ companyAddress: e.target.value }, 'cl-address')}
              className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded outline-none resize-none"
            />
          </div>
          <ClearableField
            id="cl-subject"
            label="Subject Line"
            value={cl.subject}
            placeholder="e.g. Application for Staff Designer"
            onChange={(v) => updateCl({ subject: v }, 'cl-subject')}
          />
        </div>

        <div className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[13px] font-semibold text-zinc-900">Letter Content Blocks</h4>
            <span className="text-[10px] text-zinc-400 tabular-nums">{blocks.length} blocks</span>
          </div>

          <ClearableField
            id="cl-greeting"
            label="Greeting"
            value={cl.greeting}
            onChange={(v) => updateCl({ greeting: v }, 'cl-greeting')}
          />

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleBlockDragEnd}>
            <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {blocks.map((block, idx) => (
                  <SortableCoverBlockCard
                    key={block.id}
                    block={block}
                    index={idx}
                    total={blocks.length}
                    onChange={(patch) => {
                      const next = blocks.map((b) => (b.id === block.id ? { ...b, ...patch } : b));
                      commitBlocks(next, `cl-block-${block.id}`);
                    }}
                    onMove={(delta) => {
                      commitBlocks(reorderArray(blocks, idx, idx + delta));
                    }}
                    onDelete={() => {
                      if (blocks.length <= 1) return;
                      commitBlocks(blocks.filter((b) => b.id !== block.id));
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => addCoverBlock('body')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#1E40AF] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Body Paragraph
            </button>
            <button
              type="button"
              onClick={() => addCoverBlock('custom')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Custom Block
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100">
            <ClearableField
              id="cl-closing"
              label="Closing"
              value={cl.closing}
              onChange={(v) => updateCl({ closing: v }, 'cl-closing')}
            />
            <ClearableField
              id="cl-sigtext"
              label="Signed Name"
              value={cl.signatureText}
              onChange={(v) => updateCl({ signatureText: v }, 'cl-sigtext')}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={onOpenSignature}
              className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
            >
              {doc.signature ? 'Update Drawn Signature' : '+ Add Drawn Signature'}
            </button>
            <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded">
              {(['left', 'center', 'right'] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => updateCl({ signatureAlign: al })}
                  className={`px-2 py-0.5 text-[11px] capitalize rounded cursor-pointer ${
                    cl.signatureAlign === al
                      ? 'bg-white text-zinc-900 shadow-xs font-medium'
                      : 'text-zinc-500'
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RESUME / CV CONTENT FORM ---
  return (
    <div className="space-y-3">
      {personalSection}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Sections (Drag or use arrows)
        </span>
        <span className="text-[11px] text-zinc-400 tabular-nums">
          {doc.sections.filter((s) => s.visible).length}/{doc.sections.length} visible
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={doc.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {doc.sections.map((section, idx) => (
              <SortableSectionCard
                key={section.id}
                section={section}
                sectionIndex={idx}
                totalSections={doc.sections.length}
                isExpanded={expandedId === section.id}
                twoCol={doc.design.columns === 2}
                onToggleExpand={() =>
                  setExpandedId((prev) => (prev === section.id ? null : section.id))
                }
                onMoveSection={(delta) =>
                  onUpdate((current) => ({
                    ...current,
                    sections: reorderArray(current.sections, idx, idx + delta),
                  }))
                }
                onDuplicateSection={() => {
                  const copy = duplicateSection(section);
                  onUpdate((current) => {
                    const next = [...current.sections];
                    next.splice(idx + 1, 0, copy);
                    return { ...current, sections: next };
                  });
                  setExpandedId(copy.id);
                  showToast(`Duplicated "${section.title}"`, 'info');
                }}
                onChangeSection={(next, historyGroup) =>
                  onUpdate(
                    (current) => ({
                      ...current,
                      sections: current.sections.map((s) => (s.id === next.id ? next : s)),
                    }),
                    true,
                    historyGroup
                  )
                }
                onDeleteSection={() => setConfirmDeleteId(section.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {confirmDeleteId && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md space-y-2">
          <p className="text-xs text-red-900 font-medium">
            Delete this section and all its entries?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdate((current) => ({
                  ...current,
                  sections: current.sections.filter((s) => s.id !== confirmDeleteId),
                }));
                setConfirmDeleteId(null);
              }}
              className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="px-3 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded hover:bg-zinc-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-zinc-50 border border-zinc-200 rounded-md p-2.5 flex items-center gap-2">
        <select
          aria-label="New section type"
          value={newSectionType}
          onChange={(e) => setNewSectionType(e.target.value as SectionType)}
          className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded outline-none"
        >
          {ALL_SECTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {SECTION_LABELS[t]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            const added = createEmptySection(newSectionType);
            onUpdate((current) => ({
              ...current,
              sections: [...current.sections, added],
            }));
            setExpandedId(added.id);
          }}
          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded hover:bg-[#1D4ED8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Section
        </button>
      </div>

      {/* Document Content Utility Actions */}
      <div className="pt-2 border-t border-zinc-200 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setConfirmAction('restore')}
          className="flex-1 py-1.5 px-2 text-[11px] font-medium text-zinc-700 bg-white border border-zinc-200 rounded hover:bg-zinc-50 inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Restore Structure
        </button>
        <button
          type="button"
          onClick={() => setConfirmAction('clear')}
          className="flex-1 py-1.5 px-2 text-[11px] font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Eraser className="w-3 h-3" />
          Clear Content
        </button>
      </div>

      {confirmAction && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-md space-y-2">
          <p className="text-xs text-amber-950 font-medium">
            {confirmAction === 'clear'
              ? 'Clear all text, dates, and entries from this document? (You can Undo afterward.)'
              : `Replace current section layout with default ${doc.type.toUpperCase()} sections?`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (confirmAction === 'clear') {
                  onUpdate((curr) => clearDocumentContent(curr));
                  showToast('Document content cleared. Press Undo to restore.', 'info');
                } else {
                  onUpdate((curr) => restoreDefaultSectionStructure(curr));
                  showToast('Default section structure restored.', 'info');
                }
                setConfirmAction(null);
              }}
              className="px-3 py-1 text-xs font-medium text-white bg-zinc-900 rounded hover:bg-zinc-800 cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="px-3 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded hover:bg-zinc-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
