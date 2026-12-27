import type { DeskDecorItem } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

export interface DeskDecorLayerProps {
  side?: 'left' | 'right' | 'all';
  isLampOn?: boolean;
  className?: string;
}

const LEFT_TYPES = new Set(['lamp', 'plant', 'books']);
const RIGHT_TYPES = new Set(['vinyl', 'cat', 'candle']);

/**
 * Architectural study desk props unified under one directional lighting model:
 * soft top-back daylight + warm 3200K left architect lamp glow with dual shadows.
 */
export function DeskDecorLayer({ side = 'all', isLampOn = true, className }: DeskDecorLayerProps) {
  const decorItems = useWorkspaceStore((s) => s.furniture.decorItems);
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const soundEnabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));
  const toggleDecorActive = useWorkspaceStore((s) => s.toggleDecorActive);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t } = useI18n();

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
    <div className={cn('flex items-end gap-3.5', className)}>
      {visibleItems.map((item) => (
        <DecorProp
          key={item.id}
          item={item}
          isLampOn={isLampOn}
          isSoundPlaying={isSoundPlaying}
          soundEnabled={soundEnabled}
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
              pushToast('白噪音混音台插件已停用，可在扩展中心开启', 'info');
            }
          }}
        />
      ))}
    </div>
  );
}

function DualShadow({ widthClass = 'w-14', shiftRight = true }: { widthClass?: string; shiftRight?: boolean }) {
  return (
    <div className="pointer-events-none flex flex-col items-center" aria-hidden="true">
      {/* Tight dark contact occlusion directly under object */}
      <div
        className={cn('-mt-1 h-2 rounded-full', widthClass)}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.65) 0%, rgba(6, 5, 4, 0.28) 58%, transparent 82%)',
        }}
      />
      {/* Softer directional cast shadow projecting forward-right away from lamp */}
      <div
        className={cn('-mt-1.5 h-2.5 rounded-full blur-[3px]', widthClass, shiftRight && 'ml-5')}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.30) 0%, transparent 76%)',
        }}
      />
    </div>
  );
}

function DecorProp({
  item,
  isLampOn,
  isSoundPlaying,
  soundEnabled,
  labels,
  onToggleActive,
  onOpenMixer,
}: {
  item: DeskDecorItem;
  isLampOn: boolean;
  isSoundPlaying: boolean;
  soundEnabled: boolean;
  labels: { lampOn: string; lampOff: string; vinylHint: string };
  onToggleActive: () => void;
  onOpenMixer: () => void;
}) {
  if (item.type === 'lamp') {
    const isOn = item.active !== false;
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={isOn ? labels.lampOn : labels.lampOff}
        aria-pressed={isOn}
        title={isOn ? labels.lampOn : labels.lampOff}
        className="lg-prop-btn group relative flex flex-col items-center focus:outline-none"
      >
        <svg
          viewBox="0 0 96 138"
          className="h-[118px] w-[78px] overflow-visible [@media(max-height:800px)]:h-[96px] [@media(max-height:800px)]:w-[64px]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lampShadeDark" x1="0" y1="0" x2="1" y2="0.35">
              <stop offset="0%" stopColor="#3e424a" />
              <stop offset="48%" stopColor="#21242a" />
              <stop offset="100%" stopColor="#101216" />
            </linearGradient>
            <radialGradient id="lampGlowCone" cx="46%" cy="0%" r="92%">
              <stop offset="0%" stopColor="rgba(255, 220, 152, 0.62)" />
              <stop offset="42%" stopColor="rgba(255, 198, 114, 0.22)" />
              <stop offset="78%" stopColor="rgba(255, 186, 98, 0.05)" />
              <stop offset="100%" stopColor="rgba(255, 180, 90, 0)" />
            </radialGradient>
            <filter id="lampBeamBlur" x="-30%" y="-10%" width="160%" height="140%">
              <feGaussianBlur stdDeviation="5.5" />
            </filter>
          </defs>

          {isOn && (
            <polygon points="34,38 76,38 128,132 0,132" fill="url(#lampGlowCone)" filter="url(#lampBeamBlur)" />
          )}

          {/* Articulated matte-black architect arm with brass joints */}
          <path d="M28 126 L20 76 L34 26 Q38 14 54 18" fill="none" stroke="#1b1f25" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="76" r="3.4" fill="#c7a163" />
          <circle cx="34" cy="26" r="3" fill="#c7a163" />
          {/* Dome shade with warm brass inner glow */}
          <path d="M32 38 C34 19, 76 19, 78 38 Z" fill="url(#lampShadeDark)" />
          <path d="M36 29 C40 22, 60 22, 66 26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <ellipse cx="55" cy="38" rx="23" ry="4" fill={isOn ? '#ffefc4' : '#3a342c'} />
          {/* Heavy chamfered base */}
          <ellipse cx="30" cy="127" rx="20" ry="5" fill="#14171c" />
          <ellipse cx="30" cy="125.5" rx="18" ry="3.5" fill={isOn ? '#443a2e' : '#2d3239'} />
        </svg>
        <DualShadow widthClass="w-14" shiftRight={false} />
      </button>
    );
  }

  if (item.type === 'plant') {
    return (
      <div className="flex flex-col items-center" title="陶瓷盆栽绿植">
        <svg
          viewBox="0 0 88 106"
          className="h-[88px] w-[70px] overflow-visible [@media(max-height:800px)]:h-[74px] [@media(max-height:800px)]:w-[58px]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="potStone" x1="0" y1="0" x2="1" y2="0.1">
              <stop offset="0%" stopColor={isLampOn ? '#f5ebd9' : '#e6e0d6'} />
              <stop offset="56%" stopColor="#cfc2b0" />
              <stop offset="100%" stopColor="#8d7e6b" />
            </linearGradient>
          </defs>
          <path d="M44 64 C42 48, 34 38, 22 30" stroke="#24462f" strokeWidth="2.4" fill="none" />
          <path d="M44 64 C45 46, 46 32, 45 18" stroke="#1e3c28" strokeWidth="2.4" fill="none" />
          <path d="M44 64 C48 50, 58 40, 68 34" stroke="#294f35" strokeWidth="2.4" fill="none" />
          <ellipse cx="22" cy="30" rx="14" ry="8.5" fill="#2e593b" transform="rotate(-24 22 30)" />
          <path d="M12 34 L31 26" stroke="rgba(220,245,215,0.28)" strokeWidth="0.9" />
          <ellipse cx="45" cy="18" rx="11.5" ry="15" fill="#244930" />
          <path d="M45 30 L45 6" stroke="rgba(220,245,215,0.24)" strokeWidth="0.9" />
          <ellipse cx="67" cy="34" rx="13.5" ry="8.5" fill="#3a6946" transform="rotate(24 67 34)" />
          <path d="M56 30 L77 38" stroke="rgba(220,245,215,0.22)" strokeWidth="0.9" />
          <ellipse cx="33" cy="41" rx="10.5" ry="6.5" fill={isLampOn ? '#5d8b60' : '#416c49'} transform="rotate(-14 33 41)" />
          <ellipse cx="56" cy="44" rx="10" ry="6.5" fill="#315c3d" transform="rotate(18 56 44)" />
          {/* Textured stoneware ceramic pot with rim thickness */}
          <path d="M25 62 L63 62 L58 95 C58 100, 30 100, 30 95 Z" fill="url(#potStone)" />
          <ellipse cx="44" cy="62" rx="19" ry="4.4" fill="#ebe2d3" />
          <ellipse cx="44" cy="62" rx="16.5" ry="3.2" fill="#3b2f26" />
        </svg>
        <DualShadow widthClass="w-11" />
      </div>
    );
  }

  if (item.type === 'books') {
    return (
      <div className="flex flex-col items-center" title="精装学习参考书">
        <svg
          viewBox="0 0 96 54"
          className="h-[46px] w-[80px] overflow-visible [@media(max-height:800px)]:h-[40px] [@media(max-height:800px)]:w-[70px]"
          aria-hidden="true"
        >
          <rect x="6" y="31" width="82" height="16" rx="2.5" fill="#232e3b" />
          <rect x="11" y="34" width="70" height="10" rx="1" fill={isLampOn ? '#dfd4bf' : '#d5cfc2'} />
          <line x1="16" y1="36.5" x2="74" y2="36.5" stroke="rgba(96,78,56,0.26)" strokeWidth="0.7" />
          <line x1="16" y1="40.5" x2="74" y2="40.5" stroke="rgba(96,78,56,0.26)" strokeWidth="0.7" />
          <rect x="6" y="31" width="82" height="3.5" rx="1.5" fill={isLampOn ? '#4a5a6c' : '#344252'} />
          <rect x="12" y="17" width="72" height="14" rx="2.5" fill="#3d5446" />
          <rect x="17" y="20" width="60" height="8" rx="1" fill={isLampOn ? '#e5dbc7' : '#dbd5c7'} />
          <rect x="12" y="17" width="72" height="3" rx="1.5" fill={isLampOn ? '#6a8570' : '#526c5c'} />
          <rect x="18" y="6" width="60" height="11" rx="2" fill={isLampOn ? '#c29568' : '#a47d57'} />
          <rect x="22" y="8.5" width="50" height="6" rx="1" fill={isLampOn ? '#ebe2cf' : '#e0dbd0'} />
          <rect x="18" y="6" width="60" height="2" rx="1" fill={isLampOn ? '#dfba90' : '#bb9670'} />
        </svg>
        <DualShadow widthClass="w-[74px]" />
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
          'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          !soundEnabled && 'opacity-50'
        )}
      >
        <svg viewBox="0 0 112 72" className="h-[60px] w-[92px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="turntablePlinth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#353a44" />
              <stop offset="76%" stopColor="#191d24" />
              <stop offset="100%" stopColor="#3a291c" />
            </linearGradient>
          </defs>
          <rect
            x="6"
            y="14"
            width="100"
            height="50"
            rx="8"
            fill="url(#turntablePlinth)"
            stroke={isLampOn ? 'rgba(255,222,175,0.26)' : 'rgba(255,255,255,0.16)'}
            strokeWidth="1"
          />
          <line x1="12" y1="15.5" x2="100" y2="15.5" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
          <g className={cn(isSoundPlaying && 'anim-vinyl-spin')} style={{ transformOrigin: '46px 39px' }}>
            <circle cx="46" cy="39" r="20" fill="#0d0f13" stroke="#3c434f" strokeWidth="1.1" />
            {/* Realistic bow-tie vinyl light sheen */}
            <path d="M46 39 L30 27 A20 20 0 0 1 39 20 Z" fill="rgba(255,255,255,0.10)" />
            <path d="M46 39 L62 51 A20 20 0 0 1 53 58 Z" fill="rgba(255,255,255,0.08)" />
            <circle cx="46" cy="39" r="15" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
            <circle cx="46" cy="39" r="11" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.8" />
            <circle cx="46" cy="39" r="6.5" fill="var(--scene-accent)" />
            <circle cx="46" cy="39" r="1.8" fill="#0d0f13" />
          </g>
          <circle cx="88" cy="24" r="4.8" fill="#9aa2af" />
          <path
            d={isSoundPlaying ? 'M88 24 L74 44 L66 47' : 'M88 24 L89 48 L86 52'}
            fill="none"
            stroke="#d8dde6"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="94" cy="55" r="2" fill={isSoundPlaying ? '#34d399' : '#64748b'} />
        </svg>
        <DualShadow widthClass="w-20" />
      </button>
    );
  }

  if (item.type === 'candle') {
    const lit = item.active !== false;
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={lit ? '熄灭香薰蜡烛' : '点燃香薰蜡烛'}
        className="lg-prop-btn flex flex-col items-center focus:outline-none"
      >
        <svg viewBox="0 0 60 80" className="h-[64px] w-[48px] overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="smokedJar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(122, 86, 52, 0.80)" />
              <stop offset="45%" stopColor="rgba(162, 116, 70, 0.56)" />
              <stop offset="100%" stopColor="rgba(78, 52, 30, 0.86)" />
            </linearGradient>
          </defs>
          {lit && (
            <g className="anim-candle-flicker">
              <circle cx="30" cy="22" r="13" fill="rgba(255, 198, 112, 0.24)" />
              <path d="M30 10 C34 18, 35 24, 30 27 C25 24, 26 18, 30 10 Z" fill="#f5b856" />
              <path d="M30 16 C32 20, 32 24, 30 26 C28 24, 28 20, 30 16 Z" fill="#fff6d8" />
            </g>
          )}
          <line x1="30" y1="27" x2="30" y2="34" stroke="#2d2620" strokeWidth="1.5" />
          <rect x="14" y="34" width="32" height="38" rx="6" fill="url(#smokedJar)" stroke="rgba(255,235,205,0.32)" strokeWidth="1" />
          <rect x="20" y="47" width="20" height="14" rx="2" fill="#f2eadc" opacity="0.86" />
          <line x1="24" y1="53" x2="36" y2="53" stroke="#7d6e5d" strokeWidth="1.2" />
          <line x1="26" y1="56.5" x2="34" y2="56.5" stroke="#a69888" strokeWidth="1" />
        </svg>
        <DualShadow widthClass="w-9" />
      </button>
    );
  }

  // 'cat' — Minimalist ceramic-glazed sleeping study cat
  return (
    <div className="flex flex-col items-center" title="陪伴打盹小猫">
      <svg viewBox="0 0 92 56" className="h-[48px] w-[76px] overflow-visible" aria-hidden="true">
        <g className="anim-cat-breathe">
          <ellipse cx="48" cy="38" rx="27" ry="14" fill={isLampOn ? '#ebd9c3' : '#dfd2c0'} />
          <path d="M34 25 C46 22, 62 26, 66 34 C56 36, 42 34, 34 25 Z" fill="#c1956a" opacity="0.72" />
          <path d="M72 42 C82 41, 84 32, 76 30" fill="none" stroke="#c1956a" strokeWidth="4.8" strokeLinecap="round" />
          <circle cx="26" cy="34" r="12.5" fill={isLampOn ? '#f3e7d6' : '#e8dccb'} />
          <polygon points="16,25 19,15 25,23" fill="#d4b18e" className="anim-cat-ear" />
          <polygon points="27,23 32,15 36,25" fill="#d4b18e" />
          <path d="M19 34 Q21.5 36.5 24 34" fill="none" stroke="#5c4938" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M27 34 Q29.5 36.5 32 34" fill="none" stroke="#5c4938" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
      <DualShadow widthClass="w-14" />
    </div>
  );
}
