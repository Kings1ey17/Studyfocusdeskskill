import { useEffect, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import type { CupStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';

export interface WaterCupProps {
  isLampOn?: boolean;
  className?: string;
}

/**
 * Optical borosilicate glass / stoneware ceramic / matte tumbler / iced matcha.
 * Uses strictly local-only feedback (whisper reminder pill when due, transient +1 · X/Y
 * pill above the cup on sip — never pollutes the screen with global toasts).
 */
export function WaterCup({ isLampOn = true, className }: WaterCupProps) {
  const cupStyle = useWorkspaceStore((s) => s.furniture.cupStyle);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const settings = useWorkspaceStore((s) => s.settings);

  const drinkWater = useWorkspaceStore((s) => s.drinkWater);
  const { t } = useI18n();

  const [sipping, setSipping] = useState(false);
  const [sipFeedback, setSipFeedback] = useState<string | null>(null);
  const sipTimerRef = useRef<number | null>(null);
  const badgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sipTimerRef.current !== null) window.clearTimeout(sipTimerRef.current);
      if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
  const hydrationPaused = activeMode?.hydrationAlertMode === 'paused' && timer.isRunning;
  const guardEnabled = Boolean(enabledExtensions['hydration-guard']);
  const reminderActive =
    guardEnabled && hydration.enabled && hydration.reminderDue && !hydrationPaused;

  const handleDrink = () => {
    setSipping(true);
    if (sipTimerRef.current !== null) window.clearTimeout(sipTimerRef.current);
    sipTimerRef.current = window.setTimeout(() => setSipping(false), 500);

    if (
      settings.soundEffectsEnabled &&
      hydration.soundEnabled &&
      activeMode?.hydrationAlertMode === 'full'
    ) {
      playWaterDropletChime();
    }

    const nextCups = hydration.todayCups + 1;
    drinkWater();
    setSipFeedback(`+1 · ${nextCups}/${hydration.dailyGoalCups}`);
    if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = window.setTimeout(() => setSipFeedback(null), 1600);
  };

  return (
    <div className={cn('relative flex flex-col items-center', className)}>
      {/* Transient local sip feedback pill directly above the cup */}
      {sipFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="anim-local-badge lg-surface lg-elevated font-numeric pointer-events-none absolute -top-9 left-1/2 z-popover whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-200"
        >
          {sipFeedback}
        </div>
      )}

      {/* Subtle local whisper pill only when reminder is due */}
      {reminderActive && !sipFeedback && (
        <div
          role="status"
          className="lg-surface lg-clear anim-glass-enter pointer-events-none absolute -top-9 left-1/2 z-popover flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[var(--glass-text)]"
        >
          <Droplets className="size-3 text-sky-300" aria-hidden="true" />
          <span>喝口水</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleDrink}
        aria-label={`桌面水杯，今日已饮水 ${hydration.todayCups}/${hydration.dailyGoalCups} 杯，点击记录一杯`}
        className={cn(
          'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          sipping && 'anim-cup-sip'
        )}
      >
        {/* Optical sunlight caustic refraction pool projected to the right of the glass */}
        {(cupStyle === 'clear-glass' || cupStyle === 'iced-matcha') && (
          <div
            className={cn(
              'pointer-events-none absolute -right-5 bottom-1 h-3.5 w-11 rounded-full blur-[4px] transition-opacity duration-200',
              reminderActive ? 'anim-droplet-glint opacity-85' : 'opacity-48'
            )}
            style={{
              background:
                cupStyle === 'iced-matcha'
                  ? 'radial-gradient(ellipse, rgba(160, 210, 150, 0.50) 0%, transparent 72%)'
                  : 'radial-gradient(ellipse, rgba(188, 232, 255, 0.62) 0%, transparent 72%)',
            }}
            aria-hidden="true"
          />
        )}

        <CupIllustration
          cupStyle={cupStyle}
          reminderActive={reminderActive}
          sipping={sipping}
          isLampOn={isLampOn}
        />

        {/* Grounded walnut/cork coaster disc */}
        <div
          className="pointer-events-none -mt-2 h-[8px] w-[58px] rounded-[50%] border border-amber-200/20"
          style={{
            background: 'linear-gradient(180deg, #8b6644 0%, #583c24 100%)',
            boxShadow: '0 3px 6px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,220,175,0.28)',
          }}
          aria-hidden="true"
        />

        {/* Dual shadows: tight contact shadow + soft forward-right directional cast shadow */}
        <div
          className="pointer-events-none -mt-1 h-2 w-[60px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.65) 0%, rgba(6, 5, 4, 0.24) 58%, transparent 82%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none -mt-2 ml-6 h-3 w-[68px] rounded-full blur-[3px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.30) 0%, transparent 76%)',
          }}
          aria-hidden="true"
        />

        {/* Quiet hover readout */}
        <span
          className="font-numeric pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/62 px-2 py-0.5 text-[10px] font-medium text-white/95 opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100"
          aria-hidden="true"
        >
          {hydration.todayCups}/{hydration.dailyGoalCups} · {t.desk.drinkNow}
        </span>
      </button>
    </div>
  );
}

function CupIllustration({
  cupStyle,
  reminderActive,
  sipping,
  isLampOn,
}: {
  cupStyle: CupStyle;
  reminderActive: boolean;
  sipping: boolean;
  isLampOn: boolean;
}) {
  const lampBounce = isLampOn ? 'rgba(255, 214, 146, 0.42)' : 'rgba(255, 255, 255, 0.24)';

  if (cupStyle === 'ceramic-tea') {
    return (
      <svg viewBox="0 0 88 104" className="h-[84px] w-[70px] overflow-visible [@media(max-height:800px)]:h-[72px] [@media(max-height:800px)]:w-[60px]" aria-hidden="true">
        <defs>
          <linearGradient id="ceramicBody" x1="0" y1="0" x2="1" y2="0.12">
            <stop offset="0%" stopColor="#efe6d8" />
            <stop offset="32%" stopColor="#dfd1bc" />
            <stop offset="76%" stopColor="#beaa8e" />
            <stop offset="100%" stopColor="#947f65" />
          </linearGradient>
          <linearGradient id="ceramicRim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7d5d40" />
            <stop offset="50%" stopColor="#c9a882" />
            <stop offset="100%" stopColor="#5d432e" />
          </linearGradient>
        </defs>

        <g opacity={reminderActive ? 0.9 : 0.26}>
          <path
            d="M32 28 C28 18, 36 12, 32 2"
            fill="none"
            stroke="rgba(255,255,255,0.72)"
            strokeWidth={reminderActive ? '2.2' : '1.4'}
            strokeLinecap="round"
            className="anim-steam-drift"
          />
          <path
            d="M44 25 C48 15, 40 8, 44 -2"
            fill="none"
            stroke="rgba(255,255,255,0.62)"
            strokeWidth={reminderActive ? '2.2' : '1.4'}
            strokeLinecap="round"
            className="anim-steam-drift"
            style={{ animationDelay: '0.9s' }}
          />
        </g>

        <path
          d="M64 46 C78 46, 78 76, 63 77"
          fill="none"
          stroke="#c2ae92"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M64 46 C75 46, 75 76, 63 77"
          fill="none"
          stroke="#f3ece0"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path d="M18 36 C18 32, 66 32, 66 36 L63 86 C63 93, 21 93, 21 86 Z" fill="url(#ceramicBody)" />
        <path
          d="M21 82 C21 89, 63 89, 63 82 L62.5 87 C62.5 93, 21.5 93, 21.5 87 Z"
          fill="#8f6e4f"
          opacity="0.72"
        />
        <ellipse cx="42" cy="36" rx="24" ry="6.2" fill="url(#ceramicRim)" />
        <ellipse cx="42" cy={sipping ? 37.8 : 36.6} rx="20.5" ry="4.4" fill="#68452a" />
        <path d="M23 44 L24.5 78" stroke={lampBounce} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (cupStyle === 'matte-thermos') {
    return (
      <svg viewBox="0 0 84 108" className="h-[88px] w-[66px] overflow-visible [@media(max-height:800px)]:h-[74px] [@media(max-height:800px)]:w-[58px]" aria-hidden="true">
        <defs>
          <linearGradient id="thermosBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#65736e" />
            <stop offset="28%" stopColor="#81908b" />
            <stop offset="72%" stopColor="#46534f" />
            <stop offset="100%" stopColor="#2e3835" />
          </linearGradient>
          <linearGradient id="thermosSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#bfc5cb" />
            <stop offset="45%" stopColor="#f2f4f7" />
            <stop offset="100%" stopColor="#828a94" />
          </linearGradient>
        </defs>

        {reminderActive && (
          <ellipse
            cx="42"
            cy="22"
            rx="28"
            ry="10"
            fill="none"
            stroke="rgba(245, 216, 165, 0.85)"
            strokeWidth="2"
            className="anim-cup-glow"
          />
        )}

        <path d="M22 24 L62 24 L59 92 C59 98, 25 98, 25 92 Z" fill="url(#thermosBody)" />
        <rect x="21" y="18" width="42" height="8" rx="3" fill="url(#thermosSteel)" />
        <ellipse cx="42" cy="18" rx="21" ry="5" fill="#282e34" />
        <ellipse cx="42" cy="17.5" rx="18" ry="3.5" fill="#374047" />
        <path d="M28 30 L29.5 88" stroke={lampBounce} strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  // 'clear-glass' & 'iced-matcha' — Optical borosilicate cylinder (matches user photos 3–6)
  const isMatcha = cupStyle === 'iced-matcha';
  const liquidTopY = sipping ? 58 : 44;

  return (
    <svg viewBox="0 0 84 104" className="h-[84px] w-[68px] overflow-visible [@media(max-height:800px)]:h-[72px] [@media(max-height:800px)]:w-[58px]" aria-hidden="true">
      <defs>
        <linearGradient id="borosilicateWall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
          <stop offset="18%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="76%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.42)" />
        </linearGradient>
        <linearGradient id="clearWaterFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(196, 232, 250, 0.56)" />
          <stop offset="55%" stopColor="rgba(130, 188, 224, 0.44)" />
          <stop offset="100%" stopColor="rgba(96, 156, 200, 0.62)" />
        </linearGradient>
        <linearGradient id="matchaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#65985b" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#88ae79" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#ebe2cf" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {reminderActive && (
        <g style={{ transformOrigin: '42px 44px' }}>
          <ellipse
            cx="42"
            cy={liquidTopY}
            rx="21"
            ry="5"
            fill="none"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.5"
            className="anim-water-ripple"
          />
          <ellipse
            cx="42"
            cy={liquidTopY}
            rx="16"
            ry="3.6"
            fill="none"
            stroke="rgba(186,232,255,0.85)"
            strokeWidth="1.2"
            className="anim-water-ripple"
            style={{ animationDelay: '1.1s' }}
          />
        </g>
      )}

      {/* Heavy optical borosilicate glass base slab */}
      <ellipse cx="42" cy="91" rx="20.5" ry="5.5" fill="rgba(255,255,255,0.28)" />
      <ellipse cx="42" cy="87.5" rx="19" ry="4.5" fill="rgba(220,240,255,0.18)" />

      {/* Liquid column */}
      <path
        d={`M22.5 ${liquidTopY} L61.5 ${liquidTopY} L59.5 87 C59.5 92, 24.5 92, 24.5 87 Z`}
        fill={isMatcha ? 'url(#matchaFill)' : 'url(#clearWaterFill)'}
      />

      {/* Meniscus top surface */}
      <ellipse
        cx="42"
        cy={liquidTopY}
        rx="19.5"
        ry="4.6"
        fill={isMatcha ? 'rgba(130, 184, 118, 0.72)' : 'rgba(228, 246, 255, 0.68)'}
      />

      {isMatcha && (
        <g opacity="0.72">
          <rect x="28" y={liquidTopY - 2} width="11" height="10" rx="2.5" fill="rgba(255,255,255,0.52)" transform="rotate(-10 33 48)" />
          <rect x="44" y={liquidTopY} width="10" height="9" rx="2.5" fill="rgba(255,255,255,0.44)" transform="rotate(14 49 48)" />
        </g>
      )}

      {reminderActive && (
        <g>
          <circle cx="33" cy="74" r="2" fill="rgba(255,255,255,0.82)" className="anim-bubble-rise" />
          <circle cx="44" cy="78" r="1.5" fill="rgba(255,255,255,0.78)" className="anim-bubble-rise" style={{ animationDelay: '0.8s' }} />
          <circle cx="51" cy="72" r="2.1" fill="rgba(255,255,255,0.72)" className="anim-bubble-rise" style={{ animationDelay: '1.5s' }} />
          <circle cx="58" cy="56" r="1.6" fill="#ffffff" className="anim-droplet-glint" />
        </g>
      )}

      {/* Outer glass wall */}
      <path
        d="M20 26 L64 26 L61 88 C61 94, 23 94, 23 88 Z"
        fill="url(#borosilicateWall)"
        stroke="rgba(255,255,255,0.52)"
        strokeWidth="1.2"
      />
      <ellipse
        cx="42"
        cy="26"
        rx="22"
        ry="5.2"
        fill="rgba(255,255,255,0.10)"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="1.25"
      />
      {/* Left warm lamp rim reflection + sharp white window specular streak */}
      <path d="M23.5 34 L25 83" stroke={lampBounce} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M28.5 33 L29.5 82" stroke="rgba(255,255,255,0.56)" strokeWidth="2" strokeLinecap="round" />
      <path d="M57 34 L55.5 76" stroke="rgba(255,255,255,0.26)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
