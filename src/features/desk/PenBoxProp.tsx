import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Network, PencilRuler, Send, X } from 'lucide-react';
import type { PenBoxStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

export interface PenBoxPropProps {
  isLampOn?: boolean;
  className?: string;
}

/**
 * Smoked-acrylic / walnut / canvas / brushed-aluminum pen organizer.
 * Clicking opens an anchored quick-note popover for instant idea capture,
 * with direct shortcuts into Mind Map / Whiteboard / Notes Studio.
 */
export function PenBoxProp({ isLampOn = true, className }: PenBoxPropProps) {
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

  return (
    <div ref={containerRef} className={cn('relative flex flex-col items-center', className)}>
      {/* Anchored Quick-Note Capture Popover (positioned clear of Studio Display clock) */}
      {popoverOpen && (
        <LiquidGlassSurface
          variant="elevated"
          role="dialog"
          aria-label="笔盒快速记录"
          className="anim-glass-enter absolute bottom-full -right-[72px] z-popover mb-5 w-[264px] rounded-2xl p-3.5 text-left xl:-right-[196px] xl:mb-4"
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
        aria-label={enabled ? '笔盒：点击快速记录，或打开笔盒工作室' : t.desk.penBoxDisabledTooltip}
        className={cn(
          'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          !enabled && 'opacity-55'
        )}
      >
        {!popoverOpen && (
          <span
            className="lg-surface lg-elevated pointer-events-none absolute -top-9 left-1/2 z-popover -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-medium text-[var(--glass-text)] opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
            aria-hidden="true"
          >
            快速记录 / 工作室
          </span>
        )}

        <PenBoxIllustration styleVariant={penBoxStyle} isLampOn={isLampOn} />

        {/* Dual shadow: tight contact + soft forward-right cast */}
        <div
          className="pointer-events-none -mt-1 h-2.5 w-[64px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.60) 0%, rgba(6, 5, 4, 0.24) 60%, transparent 82%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none -mt-2 ml-5 h-3 w-[74px] rounded-full blur-[3px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.28) 0%, transparent 76%)',
          }}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

function PenBoxIllustration({
  styleVariant,
  isLampOn,
}: {
  styleVariant: PenBoxStyle;
  isLampOn: boolean;
}) {
  const rimHighlight = isLampOn ? 'rgba(255, 214, 148, 0.45)' : 'rgba(255, 255, 255, 0.35)';
  const pens = (
    <g>
      <g transform="rotate(-11 32 42)">
        <rect x="27" y="9" width="5.2" height="50" rx="2.6" fill="#e6eaf0" />
        <polygon points="27,9 32.2,9 29.6,3" fill="#cfd6e0" />
        <rect x="27" y="19" width="5.2" height="2" fill="#8b95a5" />
      </g>
      <g transform="rotate(3 44 40)">
        <rect x="41" y="11" width="5" height="48" rx="1.5" fill="#bd8650" />
        <polygon points="41,11 46,11 43.5,4" fill="#ecd6b7" />
        <polygon points="42.6,6.5 44.4,6.5 43.5,4" fill="#22262d" />
      </g>
      <g transform="rotate(13 55 44)">
        <rect x="52" y="15" width="6.2" height="44" rx="3" fill="#21262e" />
        <rect x="54.1" y="19" width="1.5" height="16" rx="0.7" fill="#cfa058" />
        <rect x="52" y="34" width="6.2" height="1.8" fill="#cfa058" />
      </g>
    </g>
  );

  if (styleVariant === 'wood-drawer') {
    return (
      <svg viewBox="0 0 88 98" className="h-[80px] w-[72px] overflow-visible [@media(max-height:800px)]:h-[68px] [@media(max-height:800px)]:w-[62px]" aria-hidden="true">
        <defs>
          <linearGradient id="walnutPenCup" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0%" stopColor="#855d3c" />
            <stop offset="55%" stopColor="#5e3e26" />
            <stop offset="100%" stopColor="#3c2617" />
          </linearGradient>
        </defs>
        {pens}
        <rect x="16" y="40" width="56" height="48" rx="8" fill="url(#walnutPenCup)" />
        <rect x="16" y="40" width="56" height="48" rx="8" fill="none" stroke={rimHighlight} strokeWidth="1" />
        <line x1="20" y1="64" x2="68" y2="64" stroke="rgba(22,12,6,0.44)" strokeWidth="1.2" />
        <rect x="37" y="73" width="14" height="3" rx="1.5" fill="#d4ac70" />
      </svg>
    );
  }

  if (styleVariant === 'canvas-pouch') {
    return (
      <svg viewBox="0 0 88 98" className="h-[80px] w-[72px] overflow-visible [@media(max-height:800px)]:h-[68px] [@media(max-height:800px)]:w-[62px]" aria-hidden="true">
        <defs>
          <linearGradient id="canvasPouch" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#ded4c2" />
            <stop offset="60%" stopColor="#c1b29b" />
            <stop offset="100%" stopColor="#9c8c72" />
          </linearGradient>
        </defs>
        {pens}
        <path d="M17 44 C17 40, 71 40, 71 44 L69 82 C69 88, 19 88, 19 82 Z" fill="url(#canvasPouch)" />
        <rect x="18" y="42" width="52" height="7" rx="3" fill="#815c3d" />
        <rect x="36" y="61" width="16" height="8" rx="2" fill="#926f50" opacity="0.72" />
      </svg>
    );
  }

  if (styleVariant === 'brushed-aluminum') {
    return (
      <svg viewBox="0 0 88 98" className="h-[80px] w-[72px] overflow-visible [@media(max-height:800px)]:h-[68px] [@media(max-height:800px)]:w-[62px]" aria-hidden="true">
        <defs>
          <linearGradient id="alumPenCup" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c2c9d4" />
            <stop offset="32%" stopColor="#edf0f5" />
            <stop offset="72%" stopColor="#a4acb9" />
            <stop offset="100%" stopColor="#7a8391" />
          </linearGradient>
        </defs>
        {pens}
        <rect x="18" y="41" width="52" height="47" rx="7" fill="url(#alumPenCup)" />
        <rect x="18" y="41" width="52" height="47" rx="7" fill="none" stroke={rimHighlight} strokeWidth="1" />
        <line x1="20" y1="44" x2="68" y2="44" stroke="rgba(255,255,255,0.78)" strokeWidth="1.2" />
      </svg>
    );
  }

  // 'frosted-acrylic' — Smoked architectural acrylic organizer (matches user photos 3–6)
  return (
    <svg viewBox="0 0 88 98" className="h-[80px] w-[72px] overflow-visible [@media(max-height:800px)]:h-[68px] [@media(max-height:800px)]:w-[62px]" aria-hidden="true">
      <defs>
        <linearGradient id="smokedAcrylic" x1="0" y1="0" x2="1" y2="0.18">
          <stop offset="0%" stopColor="rgba(48,54,64,0.68)" />
          <stop offset="35%" stopColor="rgba(28,32,38,0.52)" />
          <stop offset="78%" stopColor="rgba(18,20,26,0.60)" />
          <stop offset="100%" stopColor="rgba(64,70,82,0.62)" />
        </linearGradient>
      </defs>
      {pens}
      <rect
        x="17"
        y="40"
        width="54"
        height="48"
        rx="9"
        fill="url(#smokedAcrylic)"
        stroke="rgba(255,255,255,0.30)"
        strokeWidth="1.15"
      />
      {[26, 35, 44, 53, 62].map((x) => (
        <line key={x} x1={x} y1="44" x2={x} y2="84" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" />
      ))}
      <line x1="19" y1="42" x2="21" y2="85" stroke={rimHighlight} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="21" y1="42" x2="67" y2="42" stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" />
    </svg>
  );
}
