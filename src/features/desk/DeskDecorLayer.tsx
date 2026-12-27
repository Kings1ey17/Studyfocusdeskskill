import type { DeskDecorItem } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

export interface DeskDecorLayerProps {
  side?: 'left' | 'right' | 'all';
  className?: string;
}

const LEFT_TYPES = new Set(['lamp', 'plant', 'books']);
const RIGHT_TYPES = new Set(['vinyl', 'cat', 'candle']);

/**
 * Refined architectural study desk decor items grounded with realistic tabletop shadows.
 * Respects user toggle/order in Furniture Studio and offers direct interactive touches
 * (toggle warm lamp light, open ambient mixer via vinyl player, toggle candle flame).
 */
export function DeskDecorLayer({ side = 'all', className }: DeskDecorLayerProps) {
  const decorItems = useWorkspaceStore((s) => s.furniture.decorItems);
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const soundEnabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));
  const toggleDecorActive = useWorkspaceStore((s) => s.toggleDecorActive);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t, isZh } = useI18n();

  const isSoundPlaying =
    soundEnabled &&
    !soundscape.masterMuted &&
    Object.values(soundscape.channels).some((ch) => ch.enabled && ch.volume > 0);

  const visibleItems = [...decorItems]
    .filter((item) => {
      if (!item.enabled) return false;
      if (side === 'left') return LEFT_TYPES.has(item.type);
      if (side === 'right') return RIGHT_TYPES.has(item.type);
      return true;
    })
    .sort((a, b) => a.slot - b.slot);

  if (visibleItems.length === 0) return null;

  return (
    <div className={cn('flex items-end gap-4', className)}>
      {visibleItems.map((item) => (
        <DecorProp
          key={item.id}
          item={item}
          isSoundPlaying={isSoundPlaying}
          soundEnabled={soundEnabled}
          isZh={isZh}
          labels={{
            lampOn: t.desk.lampOn,
            lampOff: t.desk.lampOff,
            vinylHint: t.desk.vinylHint,
          }}
          onToggleActive={() => toggleDecorActive(item.id)}
          onOpenMixer={() => {
            if (soundEnabled) {
              setMixerOpen(true);
            } else {
              pushToast(
                isZh
                  ? '白噪音混音台插件已停用，可在扩展中心开启'
                  : 'Ambient Soundscape is disabled in Extensions',
                'info'
              );
            }
          }}
        />
      ))}
    </div>
  );
}

function GroundShadow({ widthClass = 'w-14' }: { widthClass?: string }) {
  return (
    <div
      className={cn('pointer-events-none -mt-1 h-2.5 rounded-full', widthClass)}
      style={{
        background:
          'radial-gradient(ellipse at center, rgba(12, 9, 6, 0.48) 0%, rgba(12, 9, 6, 0.16) 58%, transparent 80%)',
      }}
      aria-hidden="true"
    />
  );
}

function DecorProp({
  item,
  isSoundPlaying,
  soundEnabled,
  isZh,
  labels,
  onToggleActive,
  onOpenMixer,
}: {
  item: DeskDecorItem;
  isSoundPlaying: boolean;
  soundEnabled: boolean;
  isZh: boolean;
  labels: { lampOn: string; lampOff: string; vinylHint: string };
  onToggleActive: () => void;
  onOpenMixer: () => void;
}) {
  if (item.type === 'lamp') {
    const isOn = Boolean(item.active);
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={isOn ? labels.lampOn : labels.lampOff}
        aria-pressed={isOn}
        title={isOn ? labels.lampOn : labels.lampOff}
        className="group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-0.5"
      >
        <svg viewBox="0 0 96 144" className="h-[132px] w-[88px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="brassShade" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#d7b47c" />
              <stop offset="50%" stopColor="#a8834c" />
              <stop offset="100%" stopColor="#72552d" />
            </linearGradient>
            <radialGradient id="lampGlowCone" cx="50%" cy="0%" r="85%">
              <stop offset="0%" stopColor="rgba(255, 224, 155, 0.56)" />
              <stop offset="55%" stopColor="rgba(255, 206, 128, 0.18)" />
              <stop offset="100%" stopColor="rgba(255, 198, 110, 0)" />
            </radialGradient>
          </defs>

          {/* Soft ambient light cone cast onto tabletop */}
          {isOn && (
            <polygon
              points="34,42 78,42 96,136 14,136"
              fill="url(#lampGlowCone)"
            />
          )}

          {/* Architectural slender stem */}
          <path
            d="M36 132 L36 32 Q36 16 52 18 L58 21"
            fill="none"
            stroke="#2a2d33"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="36" cy="24" r="3" fill="#c6a066" />
          {/* Dome brass shade */}
          <path
            d="M34 40 C36 22, 76 22, 78 40 Z"
            fill="url(#brassShade)"
          />
          <ellipse
            cx="56"
            cy="40"
            rx="22"
            ry="4"
            fill={isOn ? '#fff2cf' : '#4a3d2d'}
          />
          {/* Weighted dark matte base */}
          <ellipse cx="38" cy="133" rx="22" ry="5.5" fill="#23262c" />
          <ellipse cx="38" cy="131.5" rx="20" ry="4" fill="#373c44" />
        </svg>
        <GroundShadow widthClass="w-16" />
      </button>
    );
  }

  if (item.type === 'plant') {
    return (
      <div
        className="flex flex-col items-center"
        title={isZh ? '龟背竹陶瓷盆栽' : 'Ceramic Monstera Planter'}
      >
        <svg viewBox="0 0 88 112" className="h-[98px] w-[78px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="potMatte" x1="0" y1="0" x2="1" y2="0.1">
              <stop offset="0%" stopColor="#efe9df" />
              <stop offset="60%" stopColor="#d6cab9" />
              <stop offset="100%" stopColor="#b4a48f" />
            </linearGradient>
          </defs>
          {/* Stems */}
          <path d="M44 68 C42 52, 34 42, 24 34" stroke="#2d5238" strokeWidth="2.5" fill="none" />
          <path d="M44 68 C45 48, 46 34, 45 20" stroke="#284a32" strokeWidth="2.5" fill="none" />
          <path d="M44 68 C48 54, 58 44, 68 38" stroke="#315a3e" strokeWidth="2.5" fill="none" />
          {/* Layered deep botanical leaves */}
          <ellipse cx="22" cy="34" rx="14" ry="9" fill="#3a6b48" transform="rotate(-26 22 34)" />
          <ellipse cx="45" cy="20" rx="12" ry="16" fill="#2f5b3d" />
          <ellipse cx="67" cy="38" rx="14" ry="9" fill="#467a55" transform="rotate(24 67 38)" />
          <ellipse cx="34" cy="44" rx="11" ry="7" fill="#528760" transform="rotate(-14 34 44)" />
          <ellipse cx="56" cy="48" rx="10" ry="7" fill="#386846" transform="rotate(18 56 48)" />
          {/* Minimalist matte stoneware pot */}
          <path d="M25 66 L63 66 L58 100 C58 105, 30 105, 30 100 Z" fill="url(#potMatte)" />
          <ellipse cx="44" cy="66" rx="19" ry="4.2" fill="#4d4136" />
        </svg>
        <GroundShadow widthClass="w-12" />
      </div>
    );
  }

  if (item.type === 'books') {
    return (
      <div
        className="flex flex-col items-center"
        title={isZh ? '精装学习参考书' : 'Linen Study Books'}
      >
        <svg viewBox="0 0 96 58" className="h-[52px] w-[86px] overflow-visible" aria-hidden="true">
          {/* Bottom slate-navy hardcover */}
          <rect x="6" y="34" width="82" height="17" rx="3" fill="#2c3a4b" />
          <rect x="11" y="37" width="70" height="11" rx="1.5" fill="#e8e1d4" />
          <rect x="6" y="34" width="82" height="4" rx="2" fill="#3a4c61" />
          {/* Middle sage linen book */}
          <rect x="12" y="19" width="72" height="15" rx="3" fill="#4f6b5a" />
          <rect x="17" y="22" width="60" height="9" rx="1.5" fill="#efe9dc" />
          <rect x="12" y="19" width="72" height="3.5" rx="1.8" fill="#62806e" />
          {/* Top warm sand paperback */}
          <rect x="18" y="7" width="60" height="12" rx="2.5" fill="#b48a62" />
          <rect x="22" y="9.5" width="50" height="7" rx="1" fill="#f3ede2" />
        </svg>
        <GroundShadow widthClass="w-20" />
      </div>
    );
  }

  if (item.type === 'vinyl') {
    return (
      <button
        type="button"
        onClick={onOpenMixer}
        aria-label={labels.vinylHint}
        title={labels.vinylHint}
        className={cn(
          'group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-0.5',
          !soundEnabled && 'opacity-55'
        )}
      >
        <svg viewBox="0 0 112 72" className="h-[64px] w-[100px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="turntablePlinth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#30353e" />
              <stop offset="100%" stopColor="#1b1f25" />
            </linearGradient>
          </defs>
          {/* Minimalist Dieter Rams / matte-walnut + black aluminum plinth */}
          <rect
            x="6"
            y="14"
            width="100"
            height="50"
            rx="9"
            fill="url(#turntablePlinth)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
          {/* Vinyl platter */}
          <g
            className={cn(isSoundPlaying && 'anim-vinyl-spin')}
            style={{ transformOrigin: '46px 39px' }}
          >
            <circle cx="46" cy="39" r="20" fill="#101216" stroke="#3a414c" strokeWidth="1" />
            <circle cx="46" cy="39" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
            <circle cx="46" cy="39" r="11" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
            <circle cx="46" cy="39" r="6.5" fill="var(--scene-accent)" />
            <circle cx="46" cy="39" r="1.8" fill="#101216" />
          </g>
          {/* Precision brushed aluminum tonearm */}
          <circle cx="88" cy="24" r="5" fill="#9ea6b3" />
          <path
            d={isSoundPlaying ? 'M88 24 L74 44 L66 47' : 'M88 24 L89 48 L86 52'}
            fill="none"
            stroke="#d8dde6"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Active LED dot */}
          <circle
            cx="94"
            cy="55"
            r="2.2"
            fill={isSoundPlaying ? '#34d399' : '#64748b'}
          />
        </svg>
        <GroundShadow widthClass="w-24" />
      </button>
    );
  }

  if (item.type === 'candle') {
    const lit = item.active !== false;
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={
          lit
            ? isZh
              ? '熄灭香薰蜡烛'
              : 'Extinguish candle'
            : isZh
              ? '点燃香薰蜡烛'
              : 'Light candle'
        }
        className="flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-0.5"
      >
        <svg viewBox="0 0 60 80" className="h-[68px] w-[52px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="smokedJar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(128, 92, 56, 0.78)" />
              <stop offset="45%" stopColor="rgba(166, 120, 74, 0.54)" />
              <stop offset="100%" stopColor="rgba(86, 58, 34, 0.84)" />
            </linearGradient>
          </defs>
          {lit && (
            <g className="anim-candle-flicker">
              <circle cx="30" cy="22" r="14" fill="rgba(255, 198, 112, 0.28)" />
              <path d="M30 10 C34 18, 35 24, 30 27 C25 24, 26 18, 30 10 Z" fill="#f5b856" />
              <path d="M30 16 C32 20, 32 24, 30 26 C28 24, 28 20, 30 16 Z" fill="#fff6d8" />
            </g>
          )}
          <line x1="30" y1="27" x2="30" y2="34" stroke="#2d2620" strokeWidth="1.5" />
          <rect
            x="14"
            y="34"
            width="32"
            height="38"
            rx="6"
            fill="url(#smokedJar)"
            stroke="rgba(255,235,205,0.34)"
            strokeWidth="1"
          />
          <rect x="20" y="47" width="20" height="14" rx="2" fill="#f2eadc" opacity="0.86" />
          <line x1="24" y1="53" x2="36" y2="53" stroke="#7d6e5d" strokeWidth="1.2" />
          <line x1="26" y1="56.5" x2="34" y2="56.5" stroke="#a69888" strokeWidth="1" />
        </svg>
        <GroundShadow widthClass="w-10" />
      </button>
    );
  }

  // 'cat' — Minimalist architectural ceramic-like sleeping study cat
  return (
    <div
      className="flex flex-col items-center"
      title={isZh ? '陪伴打盹小猫' : 'Sleeping Study Cat'}
    >
      <svg viewBox="0 0 92 60" className="h-[54px] w-[82px] overflow-visible" aria-hidden="true">
        <g className="anim-cat-breathe">
          {/* Curled warm cream & caramel body */}
          <ellipse cx="48" cy="40" rx="28" ry="15" fill="#e6d6c1" />
          <path d="M34 27 C46 24, 62 28, 66 36 C56 38, 42 36, 34 27 Z" fill="#c79b6f" opacity="0.78" />
          {/* Curled tail */}
          <path
            d="M72 44 C82 43, 84 34, 76 32"
            fill="none"
            stroke="#c79b6f"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Head */}
          <circle cx="26" cy="36" r="13" fill="#efe4d4" />
          {/* Subtle twitching ears */}
          <polygon points="16,27 19,17 25,25" fill="#d9b794" className="anim-cat-ear" />
          <polygon points="27,25 32,17 36,27" fill="#d9b794" />
          {/* Peaceful closed eyes */}
          <path d="M19 36 Q21.5 38.5 24 36" fill="none" stroke="#5c4938" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M27 36 Q29.5 38.5 32 36" fill="none" stroke="#5c4938" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
      <GroundShadow widthClass="w-16" />
    </div>
  );
}
