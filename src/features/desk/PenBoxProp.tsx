import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Network, PencilRuler, Send, X } from 'lucide-react';
import type { PenBoxStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

export interface PenBoxPropProps {
  studio?: boolean;
  isLampOn?: boolean;
  className?: string;
}

const PENBOX_ASSETS: Record<PenBoxStyle, { src: string; extraFilter?: string }> = {
  'wood-drawer': { src: '/props/penbox_walnut.png' },
  'frosted-acrylic': { src: '/props/penbox_acrylic.png' },
  'canvas-pouch': { src: '/props/penbox_walnut.png', extraFilter: 'saturate(0.75) brightness(1.06)' },
  'brushed-aluminum': {
    src: '/props/penbox_acrylic.png',
    extraFilter: 'brightness(1.22) contrast(1.08)',
  },
};

/**
 * Photorealistic solid walnut + brass caddy (Hasselblad photo) & smoked architectural
 * acrylic pen organizer (raytraced). Clicking opens an anchored quick-note popover
 * positioned cleanly away from the center Studio Display clock and status label.
 */
export function PenBoxProp({ studio = false, isLampOn = true, className }: PenBoxPropProps) {
  const penBoxStyle = useWorkspaceStore((s) => s.furniture.penBoxStyle);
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

  const asset = PENBOX_ASSETS[penBoxStyle] ?? PENBOX_ASSETS['wood-drawer'];

  return (
    <div
      ref={containerRef}
      className={cn('relative flex flex-col items-center', studio && 'studio-pens', className)}
    >
      {/* Anchored Quick-Note Capture Popover (clears Studio Display completely) */}
      {popoverOpen && (
        <LiquidGlassSurface
          variant="elevated"
          role="dialog"
          aria-label="笔盒快速记录"
          className="anim-glass-enter absolute bottom-full -right-[84px] z-popover mb-4 w-[264px] rounded-2xl p-3.5 text-left xl:-right-[212px] xl:mb-4"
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
        aria-label={enabled ? (studio ? '触控板 · 快速记录' : '笔盒：点击快速记录，或打开笔盒工作室') : t.desk.penBoxDisabledTooltip}
        className={cn(
          studio
            ? 'studio-target group size-full'
            : 'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          !enabled && 'opacity-55'
        )}
      >
        {!popoverOpen && (
          <span
            className="lg-surface lg-elevated pointer-events-none absolute -top-8 left-1/2 z-popover -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-medium text-[var(--glass-text)] opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
            aria-hidden="true"
          >
            快速记录 / 工作室
          </span>
        )}

        {!studio && (
          <>
            <div className="relative h-[108px] w-[72px] [@media(max-height:800px)]:h-[88px] [@media(max-height:800px)]:w-[58px]">
              <img
                src={asset.src}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full select-none object-contain object-bottom"
                style={{
                  filter: [isLampOn ? 'brightness(1.03)' : 'brightness(0.92)', asset.extraFilter ?? '']
                    .filter(Boolean)
                    .join(' '),
                }}
              />
            </div>

            {/* Dual shadow: tight contact occlusion + soft forward-right cast */}
            <div
              className="pointer-events-none -mt-1.5 h-2 w-[78%] rounded-full blur-[1px]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.85) 0%, rgba(2, 3, 5, 0.38) 60%, transparent 86%)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none -mt-1.5 ml-5 h-3 w-[94%] rounded-full blur-[4px]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.45) 0%, transparent 78%)',
              }}
              aria-hidden="true"
            />
          </>
        )}
      </button>
    </div>
  );
}
