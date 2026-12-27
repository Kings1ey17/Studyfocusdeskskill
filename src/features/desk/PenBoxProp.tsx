import type { PenBoxStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

export interface PenBoxPropProps {
  className?: string;
}

/**
 * Architectural stationery organizer / pen box sitting grounded on the study desk.
 * Clicking opens the 3-in-1 Pen Box Creative Studio (Mind Map / Whiteboard / Notes).
 */
export function PenBoxProp({ className }: PenBoxPropProps) {
  const penBoxStyle = useWorkspaceStore((s) => s.furniture.penBoxStyle);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['pen-box-studio']));
  const openPenBoxStudio = useWorkspaceStore((s) => s.openPenBoxStudio);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t, isZh } = useI18n();

  const handleClick = () => {
    if (enabled) {
      openPenBoxStudio('mindmap');
      return;
    }
    pushToast(t.desk.penBoxDisabledTooltip, 'warning');
    setActiveRoute('extensions');
  };

  return (
    <div className={cn('relative flex flex-col items-center', className)}>
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          enabled
            ? isZh
              ? '笔盒：点击打开思维导图、绘图与笔记工作室'
              : 'Pen box: open Mind Map, Drawing, and Notes Studio'
            : t.desk.penBoxDisabledTooltip
        }
        className={cn(
          'group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-1 active:scale-[0.98]',
          !enabled && 'opacity-60'
        )}
      >
        {/* Frosted glass hover tooltip */}
        <span
          className="lg-surface lg-elevated pointer-events-none absolute -top-10 left-1/2 z-popover -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium text-[var(--glass-text)] opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        >
          {enabled ? t.desk.penBoxTooltip : t.desk.penBoxDisabledTooltip}
        </span>

        <PenBoxIllustration styleVariant={penBoxStyle} />

        {/* Grounded tabletop ambient occlusion shadow */}
        <div
          className="pointer-events-none -mt-1 h-3 w-[74px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(12, 9, 6, 0.50) 0%, rgba(12, 9, 6, 0.18) 60%, transparent 80%)',
          }}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

function PenBoxIllustration({ styleVariant }: { styleVariant: PenBoxStyle }) {
  const pens = (
    <g>
      {/* Brushed aluminum Apple-style stylus */}
      <g transform="rotate(-11 32 42)">
        <rect x="27" y="9" width="5.5" height="50" rx="2.7" fill="#e6eaf0" />
        <polygon points="27,9 32.5,9 29.75,3" fill="#cfd6e0" />
        <rect x="27" y="19" width="5.5" height="2" fill="#94a3b8" />
      </g>
      {/* Cedar graphite drafting pencil */}
      <g transform="rotate(3 44 40)">
        <rect x="41" y="11" width="5.2" height="48" rx="1.6" fill="#c68f56" />
        <polygon points="41,11 46.2,11 43.6,4" fill="#ecd6b7" />
        <polygon points="42.7,6.5 44.5,6.5 43.6,4" fill="#2c3138" />
      </g>
      {/* Matte charcoal fountain pen with brass clip */}
      <g transform="rotate(13 55 44)">
        <rect x="52" y="15" width="6.5" height="44" rx="3" fill="#272c34" />
        <rect x="54.2" y="19" width="1.6" height="16" rx="0.8" fill="#d9a55b" />
        <rect x="52" y="34" width="6.5" height="1.8" fill="#d9a55b" />
      </g>
    </g>
  );

  if (styleVariant === 'wood-drawer') {
    return (
      <svg viewBox="0 0 88 98" className="h-[84px] w-[76px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="walnutPenCup" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0%" stopColor="#8d6543" />
            <stop offset="55%" stopColor="#69482e" />
            <stop offset="100%" stopColor="#49311e" />
          </linearGradient>
        </defs>
        {pens}
        <rect x="16" y="40" width="56" height="48" rx="9" fill="url(#walnutPenCup)" />
        <rect x="16" y="40" width="56" height="48" rx="9" fill="none" stroke="rgba(255,235,205,0.22)" strokeWidth="1" />
        {/* Brass drawer pull */}
        <line x1="20" y1="64" x2="68" y2="64" stroke="rgba(28,16,8,0.38)" strokeWidth="1.2" />
        <rect x="37" y="73" width="14" height="3.2" rx="1.6" fill="#d8b074" />
      </svg>
    );
  }

  if (styleVariant === 'canvas-pouch') {
    return (
      <svg viewBox="0 0 88 98" className="h-[84px] w-[76px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="canvasPouch" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#dfd6c5" />
            <stop offset="60%" stopColor="#c7baa4" />
            <stop offset="100%" stopColor="#a8987e" />
          </linearGradient>
        </defs>
        {pens}
        <path
          d="M17 44 C17 40, 71 40, 71 44 L69 82 C69 88, 19 88, 19 82 Z"
          fill="url(#canvasPouch)"
        />
        {/* Leather trim band */}
        <rect x="18" y="42" width="52" height="7" rx="3" fill="#8b6545" />
        <rect x="36" y="61" width="16" height="8" rx="2.5" fill="#9c7959" opacity="0.72" />
      </svg>
    );
  }

  if (styleVariant === 'brushed-aluminum') {
    return (
      <svg viewBox="0 0 88 98" className="h-[84px] w-[76px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="alumPenCup" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c9d0da" />
            <stop offset="32%" stopColor="#edf1f6" />
            <stop offset="72%" stopColor="#adb5c2" />
            <stop offset="100%" stopColor="#858e9b" />
          </linearGradient>
        </defs>
        {pens}
        <rect x="18" y="41" width="52" height="47" rx="8" fill="url(#alumPenCup)" />
        <rect x="18" y="41" width="52" height="47" rx="8" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
        <line x1="20" y1="44" x2="68" y2="44" stroke="rgba(255,255,255,0.8)" strokeWidth="1.2" />
      </svg>
    );
  }

  // Default: 'frosted-acrylic' — smoked frosted glass architectural pen holder
  return (
    <svg viewBox="0 0 88 98" className="h-[84px] w-[76px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="acrylicGlass" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="rgba(255,255,255,0.44)" />
          <stop offset="35%" stopColor="rgba(235,242,250,0.22)" />
          <stop offset="78%" stopColor="rgba(180,196,214,0.20)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.38)" />
        </linearGradient>
      </defs>
      {pens}
      <rect
        x="17"
        y="40"
        width="54"
        height="48"
        rx="10"
        fill="url(#acrylicGlass)"
        stroke="rgba(255,255,255,0.58)"
        strokeWidth="1.25"
      />
      {/* Subtle fluted architectural glass ribs */}
      {[26, 35, 44, 53, 62].map((x) => (
        <line
          key={x}
          x1={x}
          y1="44"
          x2={x}
          y2="84"
          stroke="rgba(255,255,255,0.20)"
          strokeWidth="1.4"
        />
      ))}
      <line x1="21" y1="42" x2="67" y2="42" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
    </svg>
  );
}
