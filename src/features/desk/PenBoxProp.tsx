import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Network, PencilRuler, Send, X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

/**
 * Interactive anchor placed over the physical Blender 3D walnut & brass pen box.
 * Clicking opens a smoked-glass quick-note capture popover with direct links to
 * the mind map, drawing board, and full Markdown notes studio.
 */
export function PenBoxProp() {
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['pen-box-studio']));
  const openPenBoxStudio = useWorkspaceStore((s) => s.openPenBoxStudio);
  const quickAddPenBoxNote = useWorkspaceStore((s) => s.quickAddPenBoxNote);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t } = useI18n();

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverOpen]);

  const handleToggle = () => {
    if (!enabled) {
      pushToast(t.desk.penBoxDisabledTooltip, 'warning');
      setActiveRoute('extensions');
      return;
    }
    setPopoverOpen((prev) => !prev);
  };

  const handleSubmitQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = noteInput.trim();
    if (!text) return;
    quickAddPenBoxNote(text);
    setNoteInput('');
    setSavedFlag(true);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div ref={containerRef} className="studio-penbox relative size-full">
      {popoverOpen && (
        <LiquidGlassSurface
          variant="elevated"
          role="dialog"
          aria-label="笔盒快速记录"
          className="anim-glass-enter penbox-popover absolute bottom-full left-1/2 z-popover mb-3 w-[264px] -translate-x-1/2 rounded-2xl p-3.5 text-left"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--glass-text)]">快速记录灵感</span>
            <button
              type="button"
              aria-label="关闭速记"
              onClick={() => setPopoverOpen(false)}
              className="rounded-lg p-1 text-[var(--glass-text-muted)] hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitQuickNote} className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="快速记一笔，回车保存…"
                className="h-9 min-w-0 flex-1 rounded-xl border border-[var(--glass-border-subtle)] bg-white/[0.06] px-3 text-xs text-white placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="保存速记"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/16 text-white transition-colors duration-150 hover:bg-white/24"
              >
                <Send className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            {savedFlag && (
              <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                <Check className="size-3" aria-hidden="true" />
                <span>已写入「桌面速记」</span>
              </div>
            )}
          </form>

          <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-[var(--glass-divider)] pt-2.5">
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                openPenBoxStudio('mindmap');
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.05] px-2 py-2 text-[10px] font-medium text-[var(--glass-text-secondary)] transition-colors hover:bg-white/12 hover:text-white"
            >
              <Network className="size-3.5" aria-hidden="true" />
              <span>思维导图</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                openPenBoxStudio('drawing');
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.05] px-2 py-2 text-[10px] font-medium text-[var(--glass-text-secondary)] transition-colors hover:bg-white/12 hover:text-white"
            >
              <PencilRuler className="size-3.5" aria-hidden="true" />
              <span>自由绘图</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                openPenBoxStudio('notes');
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.05] px-2 py-2 text-[10px] font-medium text-[var(--glass-text-secondary)] transition-colors hover:bg-white/12 hover:text-white"
            >
              <FileText className="size-3.5" aria-hidden="true" />
              <span>完整笔记</span>
            </button>
          </div>
        </LiquidGlassSurface>
      )}

      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={popoverOpen}
        aria-label={enabled ? '笔盒 · 快速记录' : t.desk.penBoxDisabledTooltip}
        className="studio-target group size-full"
      >
        {!popoverOpen && (
          <span aria-hidden="true" className="target-tip">
            笔盒 · 快速记录
          </span>
        )}
      </button>
    </div>
  );
}
