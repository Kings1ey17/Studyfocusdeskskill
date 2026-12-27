import React, { useMemo, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {
  CheckSquare,
  Columns2,
  Download,
  Eye,
  FileText,
  PenLine,
  Plus,
  Search,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { makeId } from '../../lib/dateUtils';
import { desktopBridge } from '../../platform/desktopBridge';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { PenBoxNoteDoc } from '../../types/workspace';

type EditorViewMode = 'edit' | 'split' | 'preview';

function countNoteWords(text: string): number {
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = text.replace(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g, ' ');
  const latinWords = nonCjk.trim() ? nonCjk.trim().split(/\s+/).filter(Boolean).length : 0;
  return cjkCount + latinWords;
}

function sanitizeFilename(name: string, ext: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 64);
  return `${cleaned || 'study-note'}.${ext}`;
}

function safeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return null;
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|~~[^~]+~~|`[^`\n]+`|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-md border border-[var(--glass-border-subtle)] bg-black/20 px-1.5 py-0.5 font-mono text-[0.86em] text-[var(--glass-text)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('***') && token.endsWith('***')) {
      nodes.push(
        <strong key={key} className="font-semibold italic text-[var(--glass-text)]">
          {token.slice(3, -3)}
        </strong>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--glass-text)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={key} className="text-[var(--glass-text-muted)] line-through">
          {token.slice(2, -2)}
        </del>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        if (href) {
          nodes.push(
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--scene-accent)]/70 underline-offset-2 transition-opacity duration-150 hover:opacity-80"
              style={{ color: 'var(--scene-accent)' }}
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          nodes.push(linkMatch[1]);
        }
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

interface MarkdownPreviewProps {
  markdown: string;
  onToggleCheckbox: (lineIndex: number) => void;
  isZh: boolean;
}

function MarkdownPreview({ markdown, onToggleCheckbox, isZh }: MarkdownPreviewProps) {
  const blocks = useMemo(() => {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const output: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      const fenceMatch = line.match(/^```([\w-]*)\s*$/);
      if (fenceMatch) {
        const lang = fenceMatch[1];
        const codeLines: string[] = [];
        const startIdx = i;
        i += 1;
        while (i < lines.length && !lines[i].match(/^```\s*$/)) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1; // consume closing fence if present
        output.push(
          <div
            key={`code-${startIdx}`}
            className="my-3 overflow-hidden rounded-xl border border-[var(--glass-border-subtle)] bg-black/25"
          >
            {lang && (
              <div className="border-b border-[var(--glass-divider)] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--glass-text-muted)]">
                {lang}
              </div>
            )}
            <pre className="glass-scroll overflow-x-auto p-3 font-mono text-xs leading-relaxed text-[var(--glass-text)]">
              <code>{codeLines.join('\n')}</code>
            </pre>
          </div>
        );
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i += 1;
        continue;
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
        output.push(<hr key={`hr-${i}`} className="my-4 border-[var(--glass-divider)]" />);
        i += 1;
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const inline = renderInlineMarkdown(text, `h-${i}`);
        const baseCls = 'text-balance font-semibold tracking-tight text-[var(--glass-text)]';
        if (level === 1) {
          output.push(
            <h1 key={`h-${i}`} className={cn(baseCls, 'mb-2 mt-4 first:mt-0 text-xl')}>
              {inline}
            </h1>
          );
        } else if (level === 2) {
          output.push(
            <h2
              key={`h-${i}`}
              className={cn(
                baseCls,
                'mb-2 mt-4 border-b border-[var(--glass-divider)] pb-1 text-base'
              )}
            >
              {inline}
            </h2>
          );
        } else if (level === 3) {
          output.push(
            <h3 key={`h-${i}`} className={cn(baseCls, 'mb-1.5 mt-3 text-sm')}>
              {inline}
            </h3>
          );
        } else {
          output.push(
            <h4 key={`h-${i}`} className={cn(baseCls, 'mb-1 mt-2.5 text-xs uppercase tracking-wide')}>
              {inline}
            </h4>
          );
        }
        i += 1;
        continue;
      }

      // Blockquote
      if (line.startsWith('>')) {
        const quoteLines: string[] = [];
        const startIdx = i;
        while (i < lines.length && lines[i].startsWith('>')) {
          quoteLines.push(lines[i].replace(/^>\s?/, ''));
          i += 1;
        }
        output.push(
          <blockquote
            key={`bq-${startIdx}`}
            className="my-3 rounded-r-xl border-l-2 bg-black/10 px-3.5 py-2 text-pretty text-sm italic text-[var(--glass-text-secondary)]"
            style={{ borderColor: 'var(--scene-accent)' }}
          >
            {quoteLines.map((ql, qi) => (
              <p key={qi} className={qi > 0 ? 'mt-1' : undefined}>
                {renderInlineMarkdown(ql, `bq-${startIdx}-${qi}`)}
              </p>
            ))}
          </blockquote>
        );
        continue;
      }

      // Unordered / task list
      if (/^[-*+]\s+/.test(line)) {
        const items: React.ReactNode[] = [];
        const startIdx = i;
        while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
          const itemIdx = i;
          const rawItem = lines[i].replace(/^[-*+]\s+/, '');
          const taskMatch = rawItem.match(/^\[( |x|X)\]\s*(.*)$/);
          if (taskMatch) {
            const checked = taskMatch[1].toLowerCase() === 'x';
            items.push(
              <li key={`li-${itemIdx}`} className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => onToggleCheckbox(itemIdx)}
                  aria-label={
                    checked
                      ? isZh
                        ? '取消勾选待办'
                        : 'Uncheck item'
                      : isZh
                        ? '勾选待办'
                        : 'Check item'
                  }
                  aria-pressed={checked}
                  className="mt-0.5 shrink-0 transition-transform duration-150 active:scale-90"
                  style={{ color: checked ? 'var(--scene-accent)' : 'var(--glass-text-muted)' }}
                >
                  {checked ? <CheckSquare className="size-4" /> : <Square className="size-4" />}
                </button>
                <span
                  className={cn(
                    'text-pretty text-sm leading-relaxed',
                    checked
                      ? 'text-[var(--glass-text-muted)] line-through'
                      : 'text-[var(--glass-text-secondary)]'
                  )}
                >
                  {renderInlineMarkdown(taskMatch[2], `task-${itemIdx}`)}
                </span>
              </li>
            );
          } else {
            items.push(
              <li
                key={`li-${itemIdx}`}
                className="flex items-start gap-2 text-pretty text-sm leading-relaxed text-[var(--glass-text-secondary)]"
              >
                <span
                  className="mt-2 size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--scene-accent)' }}
                />
                <span>{renderInlineMarkdown(rawItem, `ul-${itemIdx}`)}</span>
              </li>
            );
          }
          i += 1;
        }
        output.push(
          <ul key={`ul-${startIdx}`} className="my-2.5 space-y-1.5">
            {items}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(line)) {
        const items: React.ReactNode[] = [];
        const startIdx = i;
        let num = 1;
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          const rawItem = lines[i].replace(/^\d+\.\s+/, '');
          items.push(
            <li
              key={`oli-${i}`}
              className="flex items-start gap-2 text-pretty text-sm leading-relaxed text-[var(--glass-text-secondary)]"
            >
              <span className="font-numeric mt-0.5 min-w-4 shrink-0 text-right text-xs font-semibold tabular-nums text-[var(--glass-text-muted)]">
                {num}.
              </span>
              <span>{renderInlineMarkdown(rawItem, `ol-${i}`)}</span>
            </li>
          );
          num += 1;
          i += 1;
        }
        output.push(
          <ol key={`ol-${startIdx}`} className="my-2.5 space-y-1.5">
            {items}
          </ol>
        );
        continue;
      }

      // Paragraph
      const paraLines: string[] = [];
      const startIdx = i;
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,6}\s+|```|>|[-*+]\s+|\d+\.\s+|(\*{3,}|-{3,}|_{3,})\s*$)/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i += 1;
      }
      output.push(
        <p
          key={`p-${startIdx}`}
          className="my-2.5 text-pretty text-sm leading-relaxed text-[var(--glass-text-secondary)]"
        >
          {paraLines.map((pl, pi) => (
            <React.Fragment key={pi}>
              {pi > 0 && <br />}
              {renderInlineMarkdown(pl, `p-${startIdx}-${pi}`)}
            </React.Fragment>
          ))}
        </p>
      );
    }

    return output;
  }, [markdown, onToggleCheckbox, isZh]);

  if (!markdown.trim()) {
    return (
      <p className="text-sm italic text-[var(--glass-text-muted)]">
        {isZh ? '暂无内容，在左侧输入 Markdown 开始记录。' : 'Nothing to preview yet. Start writing Markdown.'}
      </p>
    );
  }

  return <div className="space-y-0.5">{blocks}</div>;
}

export function NotesPanel() {
  const { t, isZh } = useI18n();
  const notes = useWorkspaceStore((s) => s.notes);
  const studyFolders = useWorkspaceStore((s) => s.studyFolders);
  const upsertNote = useWorkspaceStore((s) => s.upsertNote);
  const deleteNote = useWorkspaceStore((s) => s.deleteNote);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [activeNoteId, setActiveNoteId] = useState<string | null>(() => notes[0]?.id ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');
  const [pendingDelete, setPendingDelete] = useState<PenBoxNoteDoc | null>(null);
  const [tagsDraft, setTagsDraft] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags) {
        if (tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((note) => {
        if (activeTag && !note.tags.includes(activeTag)) return false;
        if (!q) return true;
        return (
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q) ||
          note.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, searchQuery, activeTag]);

  const activeNote = useMemo(() => {
    if (activeNoteId) {
      const exact = notes.find((n) => n.id === activeNoteId);
      if (exact) return exact;
    }
    return filteredNotes[0] ?? notes[0] ?? null;
  }, [notes, activeNoteId, filteredNotes]);

  const wordCount = useMemo(
    () => (activeNote ? countNoteWords(activeNote.content) : 0),
    [activeNote]
  );

  function selectNote(id: string) {
    setActiveNoteId(id);
    setTagsDraft(null);
  }

  function handleCreateNote() {
    const doc: PenBoxNoteDoc = {
      id: makeId('note'),
      title: isZh ? '无标题学习笔记' : 'Untitled Study Note',
      tags: activeTag ? [activeTag] : [],
      updatedAt: new Date().toISOString(),
      content: isZh
        ? `# 新笔记\n\n- [ ] 记录核心概念\n- [ ] 整理例题与疑问\n`
        : `# New Note\n\n- [ ] Capture key concepts\n- [ ] Summarize examples and questions\n`,
    };
    upsertNote(doc);
    selectNote(doc.id);
    pushToast(isZh ? '已新建笔记' : 'New note created', 'success');
  }

  function patchActiveNote(patch: Partial<Omit<PenBoxNoteDoc, 'id'>>) {
    if (!activeNote) return;
    upsertNote({
      ...activeNote,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleToggleCheckbox(lineIndex: number) {
    if (!activeNote) return;
    const lines = activeNote.content.replace(/\r\n/g, '\n').split('\n');
    const target = lines[lineIndex];
    if (target === undefined) return;
    const updated = target.replace(/^([-*+]\s+)\[( |x|X)\]/, (_m, prefix: string, mark: string) =>
      mark.toLowerCase() === 'x' ? `${prefix}[ ]` : `${prefix}[x]`
    );
    if (updated === target) return;
    lines[lineIndex] = updated;
    patchActiveNote({ content: lines.join('\n') });
  }

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextValue = `${el.value.slice(0, start)}  ${el.value.slice(end)}`;
      patchActiveNote({ content: nextValue });
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      pushToast(isZh ? '笔记已自动保存至本地' : 'Note saved locally', 'success');
    }
  }

  async function handleExportMarkdown() {
    if (!activeNote) return;
    const folderPath = studyFolders[0]?.path ?? '~/Documents/StudyVault';
    const filename = sanitizeFilename(activeNote.title, 'md');
    try {
      const result = await desktopBridge.saveFileToStudyFolder(
        folderPath,
        filename,
        activeNote.content,
        'text/markdown;charset=utf-8'
      );
      pushToast(
        result.simulated
          ? isZh
            ? `已下载 ${filename}`
            : `Downloaded ${filename}`
          : isZh
            ? `已导出至 ${result.savedPath}`
            : `Saved to ${result.savedPath}`,
        'success'
      );
    } catch {
      pushToast(isZh ? '导出失败，请检查学习文件夹权限' : 'Export failed', 'warning');
    }
  }

  const formattedTagsInput =
    tagsDraft !== null ? tagsDraft : activeNote ? activeNote.tags.join(', ') : '';

  return (
    <div className="flex h-full min-h-[420px] w-full flex-col gap-3 md:flex-row">
      {/* Left Note List */}
      <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] md:w-64 lg:w-72">
        <div className="space-y-2.5 border-b border-[var(--glass-divider)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--glass-text)]">
              {t.penbox.tabNotes}
            </span>
            <GlassButton size="sm" variant="accent" onClick={handleCreateNote} className="h-7 px-2.5">
              <Plus className="size-3.5" />
              {isZh ? '新建笔记' : 'New'}
            </GlassButton>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--glass-text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.common.search}
              aria-label={t.common.search}
              className="h-8 w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 pl-8 pr-2.5 text-xs text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors duration-150',
                  activeTag === null
                    ? 'border-[var(--scene-accent)] bg-[var(--scene-accent)] text-white'
                    : 'border-[var(--glass-border-subtle)] bg-black/10 text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                )}
              >
                {isZh ? '全部' : 'All'}
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag((prev) => (prev === tag ? null : tag))}
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors duration-150',
                    activeTag === tag
                      ? 'border-[var(--scene-accent)] bg-[var(--scene-accent)] text-white'
                      : 'border-[var(--glass-border-subtle)] bg-black/10 text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                  )}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
          {filteredNotes.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--glass-text-muted)]">
              {isZh ? '没有匹配的笔记' : 'No matching notes'}
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isActive = activeNote?.id === note.id;
              const preview = note.content
                .replace(/^#+\s*/gm, '')
                .replace(/[`*_>]/g, '')
                .trim()
                .slice(0, 68);
              const dateLabel = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
                month: 'short',
                day: 'numeric',
              }).format(new Date(note.updatedAt));

              return (
                <div
                  key={note.id}
                  className={cn(
                    'group relative rounded-xl border transition-colors duration-150',
                    isActive
                      ? 'border-[var(--scene-accent)]/55 bg-[var(--scene-accent-soft)]'
                      : 'border-transparent bg-black/10 hover:bg-[var(--glass-surface-hover)]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectNote(note.id)}
                    className="w-full p-2.5 pr-8 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--glass-text)]">
                        {note.title || (isZh ? '无标题笔记' : 'Untitled')}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--glass-text-secondary)]">
                      {preview || (isZh ? '空白内容…' : 'Empty note…')}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[var(--glass-text-muted)]">
                      <span className="font-numeric tabular-nums">{dateLabel}</span>
                      {note.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-black/15 px-1.5 py-0.5 text-[9px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(note)}
                    aria-label={isZh ? `删除笔记 ${note.title}` : `Delete note ${note.title}`}
                    className="absolute right-1.5 top-2 flex size-6 items-center justify-center rounded-lg text-[var(--glass-text-muted)] opacity-0 transition-[opacity,background-color,color] duration-150 hover:bg-rose-500/20 hover:text-rose-200 focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Editor & Preview Studio */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]">
        {!activeNote ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <FileText className="size-10 text-[var(--glass-text-muted)] opacity-70" />
            <p className="text-sm text-[var(--glass-text-secondary)]">
              {isZh ? '选择或创建一条学习笔记开始写作。' : 'Select or create a study note to begin writing.'}
            </p>
            <GlassButton variant="accent" size="sm" onClick={handleCreateNote}>
              <Plus className="size-4" />
              {isZh ? '新建笔记' : 'New Note'}
            </GlassButton>
          </div>
        ) : (
          <>
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--glass-divider)] p-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => patchActiveNote({ title: e.target.value })}
                  placeholder={isZh ? '输入笔记标题…' : 'Note title…'}
                  aria-label={isZh ? '笔记标题' : 'Note title'}
                  className="min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] hover:bg-black/10 focus:border-[var(--scene-accent)] focus:bg-black/15 focus:outline-none"
                />
                <label className="flex items-center gap-1.5 rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-2.5 py-1 sm:w-48">
                  <Tag className="size-3 shrink-0 text-[var(--glass-text-muted)]" />
                  <input
                    type="text"
                    value={formattedTagsInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setTagsDraft(raw);
                      const parsed = raw
                        .split(/[,，]/)
                        .map((s) => s.trim())
                        .filter(Boolean);
                      patchActiveNote({ tags: parsed });
                    }}
                    onBlur={() => setTagsDraft(null)}
                    placeholder={isZh ? '标签，逗号分隔' : 'tags, comma separated'}
                    aria-label={isZh ? '笔记标签' : 'Note tags'}
                    className="min-w-0 flex-1 bg-transparent text-[11px] text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-numeric rounded-full border border-[var(--glass-border-subtle)] bg-black/10 px-2.5 py-1 text-[11px] tabular-nums text-[var(--glass-text-secondary)]">
                  {t.penbox.wordsCount.replace('{n}', String(wordCount))}
                </span>

                {/* View Mode Toggle */}
                <div
                  className="inline-flex rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 p-0.5"
                  role="group"
                  aria-label={isZh ? '编辑视图模式' : 'Editor view mode'}
                >
                  {(
                    [
                      { id: 'edit', label: isZh ? '编辑' : 'Edit', icon: PenLine },
                      { id: 'split', label: isZh ? '分栏' : 'Split', icon: Columns2 },
                      { id: 'preview', label: isZh ? '预览' : 'Preview', icon: Eye },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = viewMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setViewMode(item.id)}
                        aria-pressed={active}
                        aria-label={item.label}
                        className={cn(
                          'inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium transition-colors duration-150',
                          active
                            ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                            : 'text-[var(--glass-text-muted)] hover:text-[var(--glass-text)]'
                        )}
                      >
                        <Icon className="size-3.5" />
                        <span className="hidden lg:inline">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <GlassButton size="sm" variant="default" onClick={handleExportMarkdown} className="h-8">
                  <Download className="size-3.5" />
                  <span className="hidden sm:inline">.md</span>
                </GlassButton>
              </div>
            </div>

            {/* Editor / Split / Preview Body */}
            <div
              className={cn(
                'grid min-h-0 flex-1 overflow-hidden',
                viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
              )}
            >
              {(viewMode === 'edit' || viewMode === 'split') && (
                <div
                  className={cn(
                    'flex min-h-0 flex-col',
                    viewMode === 'split' && 'border-b border-[var(--glass-divider)] lg:border-b-0 lg:border-r'
                  )}
                >
                  <textarea
                    ref={textareaRef}
                    value={activeNote.content}
                    onChange={(e) => patchActiveNote({ content: e.target.value })}
                    onKeyDown={handleEditorKeyDown}
                    placeholder={
                      isZh
                        ? '使用 Markdown 书写笔记，支持 - [ ] 交互待办框、代码块与引用…'
                        : 'Write in Markdown — supports interactive - [ ] checklists, code blocks, quotes…'
                    }
                    aria-label={isZh ? 'Markdown 编辑器' : 'Markdown editor'}
                    className="glass-scroll h-full min-h-[240px] w-full flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:outline-none"
                  />
                </div>
              )}

              {(viewMode === 'preview' || viewMode === 'split') && (
                <div className="glass-scroll min-h-0 overflow-y-auto p-4">
                  <MarkdownPreview
                    markdown={activeNote.content}
                    onToggleCheckbox={handleToggleCheckbox}
                    isZh={isZh}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Delete Note AlertDialog */}
      <AlertDialog.Root
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-xs" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 outline-none">
            <LiquidGlassSurface variant="elevated" className="rounded-2xl p-6">
              <AlertDialog.Title className="text-balance text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '确认删除该笔记？' : 'Delete this note?'}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-pretty text-sm text-[var(--glass-text-secondary)]">
                {pendingDelete
                  ? isZh
                    ? `「${pendingDelete.title}」将被永久移除。`
                    : `"${pendingDelete.title}" will be permanently deleted.`
                  : ''}
              </AlertDialog.Description>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <AlertDialog.Cancel asChild>
                  <GlassButton variant="default" size="sm">
                    {t.common.cancel}
                  </GlassButton>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <GlassButton
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (pendingDelete) {
                        const id = pendingDelete.id;
                        deleteNote(id);
                        if (activeNoteId === id) {
                          const next = notes.find((n) => n.id !== id);
                          selectNote(next?.id ?? '');
                        }
                        pushToast(isZh ? '已删除笔记' : 'Note deleted', 'info');
                        setPendingDelete(null);
                      }
                    }}
                  >
                    {t.common.delete}
                  </GlassButton>
                </AlertDialog.Action>
              </div>
            </LiquidGlassSurface>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
