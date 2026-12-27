import { useEffect, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import type { CupStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';

export interface WaterCupProps {
  className?: string;
}

/**
 * Optical borosilicate glass / stoneware ceramic / minimalist matte tumbler on the study desk.
 * Projects a soft tabletop caustic reflection and displays adaptive organic hydration motion:
 * - clear-glass / iced-matcha: water meniscus ripples, rising micro-bubbles, dew specular glint & caustic shimmer
 * - ceramic-tea: delicate translucent steam wisps rising softly
 * - matte-thermos: serene warm breathing rim halo
 * Clicking the cup triggers a sip bob + temporary liquid level drop + optional water-drop chime.
 */
export function WaterCup({ className }: WaterCupProps) {
  const cupStyle = useWorkspaceStore((s) => s.furniture.cupStyle);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const settings = useWorkspaceStore((s) => s.settings);

  const drinkWater = useWorkspaceStore((s) => s.drinkWater);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t, isZh } = useI18n();

  const [sipping, setSipping] = useState(false);
  const sipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sipTimerRef.current !== null) window.clearTimeout(sipTimerRef.current);
    };
  }, []);

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
  const hydrationPaused = activeMode?.hydrationAlertMode === 'paused' && timer.isRunning;
  const guardEnabled = Boolean(enabledExtensions['hydration-guard']);
  const reminderActive = guardEnabled && hydration.enabled && hydration.reminderDue && !hydrationPaused;

  const handleDrink = () => {
    setSipping(true);
    if (sipTimerRef.current !== null) window.clearTimeout(sipTimerRef.current);
    sipTimerRef.current = window.setTimeout(() => setSipping(false), 620);

    if (
      settings.soundEffectsEnabled &&
      hydration.soundEnabled &&
      activeMode?.hydrationAlertMode === 'full'
    ) {
      playWaterDropletChime();
    }

    drinkWater();
    const nextCups = hydration.todayCups + 1;
    pushToast(
      `${t.desk.sipToast} · ${nextCups}/${hydration.dailyGoalCups}`,
      'success'
    );
  };

  return (
    <div className={cn('relative flex flex-col items-center', className)}>
      {/* Floating whisper-light frosted reminder pill when hydration is due */}
      {reminderActive && (
        <div
          role="status"
          className="lg-surface lg-clear anim-glass-enter pointer-events-none absolute -top-11 left-1/2 z-popover flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium text-[var(--glass-text)]"
        >
          <Droplets className="size-3 text-sky-300" aria-hidden="true" />
          <span>{t.desk.reminderDueTitle}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleDrink}
        aria-label={
          isZh
            ? `桌面水杯，今日已饮水 ${hydration.todayCups}/${hydration.dailyGoalCups} 杯，点击喝一口`
            : `Desk water cup, ${hydration.todayCups}/${hydration.dailyGoalCups} cups today, click to take a sip`
        }
        className={cn(
          'group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-0.5',
          sipping && 'anim-cup-sip'
        )}
      >
        {/* Projected sunlight caustic light pool beside glass on tabletop */}
        {(cupStyle === 'clear-glass' || cupStyle === 'iced-matcha') && (
          <div
            className={cn(
              'pointer-events-none absolute -right-6 bottom-1 h-4 w-12 rounded-full blur-[4px] transition-opacity duration-200',
              reminderActive ? 'anim-droplet-glint opacity-85' : 'opacity-45'
            )}
            style={{
              background:
                cupStyle === 'iced-matcha'
                  ? 'radial-gradient(ellipse, rgba(160, 210, 150, 0.55) 0%, transparent 72%)'
                  : 'radial-gradient(ellipse, rgba(180, 228, 255, 0.65) 0%, transparent 72%)',
            }}
            aria-hidden="true"
          />
        )}

        <CupIllustration
          cupStyle={cupStyle}
          reminderActive={reminderActive}
          sipping={sipping}
        />

        {/* Grounded tabletop contact shadow */}
        <div
          className="pointer-events-none -mt-1.5 h-3 w-[68px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(12, 9, 6, 0.50) 0%, rgba(12, 9, 6, 0.18) 58%, transparent 80%)',
          }}
          aria-hidden="true"
        />

        {/* Hover subtle hydration counter readout */}
        <span
          className="font-numeric pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white/90 opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100"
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
}: {
  cupStyle: CupStyle;
  reminderActive: boolean;
  sipping: boolean;
}) {
  if (cupStyle === 'ceramic-tea') {
    return (
      <svg viewBox="0 0 88 104" className="h-[88px] w-[74px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="ceramicBody" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0%" stopColor="#efe7da" />
            <stop offset="38%" stopColor="#e2d5c1" />
            <stop offset="78%" stopColor="#c5b197" />
            <stop offset="100%" stopColor="#a79075" />
          </linearGradient>
          <linearGradient id="ceramicRim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8d6b4c" />
            <stop offset="50%" stopColor="#c9a882" />
            <stop offset="100%" stopColor="#6f5239" />
          </linearGradient>
        </defs>

        {/* Rising translucent tea steam wisps when reminder active (subtle idle wisps otherwise) */}
        <g opacity={reminderActive ? 0.92 : 0.3}>
          <path
            d="M32 28 C28 18, 36 12, 32 2"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth={reminderActive ? '2.4' : '1.6'}
            strokeLinecap="round"
            className="anim-steam-drift"
          />
          <path
            d="M44 25 C48 15, 40 8, 44 -2"
            fill="none"
            stroke="rgba(255,255,255,0.68)"
            strokeWidth={reminderActive ? '2.4' : '1.6'}
            strokeLinecap="round"
            className="anim-steam-drift"
            style={{ animationDelay: '0.9s' }}
          />
          {reminderActive && (
            <path
              d="M55 29 C51 19, 59 12, 55 3"
              fill="none"
              stroke="rgba(255,255,255,0.62)"
              strokeWidth="2.1"
              strokeLinecap="round"
              className="anim-steam-drift"
              style={{ animationDelay: '1.7s' }}
            />
          )}
        </g>

        {/* Stoneware handle */}
        <path
          d="M64 46 C78 46, 78 76, 63 77"
          fill="none"
          stroke="#c9b69c"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M64 46 C76 46, 76 76, 63 77"
          fill="none"
          stroke="#f3ece0"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Cylindrical handmade stoneware body */}
        <path
          d="M18 36 C18 32, 66 32, 66 36 L63 86 C63 93, 21 93, 21 86 Z"
          fill="url(#ceramicBody)"
        />
        {/* Raw terracotta foot ring */}
        <path
          d="M21 82 C21 89, 63 89, 63 82 L62.5 87 C62.5 93, 21.5 93, 21.5 87 Z"
          fill="#9d7b5c"
          opacity="0.72"
        />
        {/* Tea surface opening */}
        <ellipse cx="42" cy="36" rx="24" ry="6.2" fill="url(#ceramicRim)" />
        <ellipse
          cx="42"
          cy={sipping ? 37.8 : 36.6}
          rx="20.5"
          ry="4.4"
          fill="#6e4b2e"
          className="transition-transform duration-200 ease-out"
        />
        {/* Rim specular highlight */}
        <path
          d="M24 44 L25.5 78"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (cupStyle === 'matte-thermos') {
    return (
      <svg viewBox="0 0 84 108" className="h-[92px] w-[70px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="thermosBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#697974" />
            <stop offset="30%" stopColor="#859690" />
            <stop offset="72%" stopColor="#4f5e59" />
            <stop offset="100%" stopColor="#394642" />
          </linearGradient>
          <linearGradient id="thermosSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c5cbd1" />
            <stop offset="45%" stopColor="#f3f5f8" />
            <stop offset="100%" stopColor="#89929c" />
          </linearGradient>
        </defs>

        {/* Warm breathing halo ring when hydration is due */}
        {reminderActive && (
          <ellipse
            cx="42"
            cy="22"
            rx="28"
            ry="10"
            fill="none"
            stroke="rgba(245, 216, 165, 0.85)"
            strokeWidth="2.4"
            className="anim-cup-glow"
          />
        )}

        {/* Minimalist insulated tumbler body */}
        <path
          d="M22 24 L62 24 L59 92 C59 98, 25 98, 25 92 Z"
          fill="url(#thermosBody)"
        />
        {/* Brushed stainless collar */}
        <rect x="21" y="18" width="42" height="8" rx="3" fill="url(#thermosSteel)" />
        {/* Dark matte sip lid */}
        <ellipse cx="42" cy="18" rx="21" ry="5" fill="#2c3338" />
        <ellipse cx="42" cy="17.5" rx="18" ry="3.5" fill="#3a434a" />
        {/* Soft matte vertical highlight */}
        <path
          d="M30 30 L31 88"
          stroke="rgba(255,255,255,0.20)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // 'clear-glass' & 'iced-matcha' — Optical borosilicate glassware
  const isMatcha = cupStyle === 'iced-matcha';
  const liquidTopY = sipping ? 58 : 44;

  return (
    <svg viewBox="0 0 84 104" className="h-[88px] w-[72px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="borosilicateWall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
          <stop offset="22%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="76%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.44)" />
        </linearGradient>
        <linearGradient id="clearWaterFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(182, 224, 248, 0.66)" />
          <stop offset="55%" stopColor="rgba(125, 188, 226, 0.56)" />
          <stop offset="100%" stopColor="rgba(96, 160, 206, 0.72)" />
        </linearGradient>
        <linearGradient id="matchaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6ca062" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#8eb57f" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#ebe2cf" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Concentric optical surface ripples when hydration reminder is due */}
      {reminderActive && (
        <g style={{ transformOrigin: '42px 44px' }}>
          <ellipse
            cx="42"
            cy={liquidTopY}
            rx="21"
            ry="5.2"
            fill="none"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.6"
            className="anim-water-ripple"
          />
          <ellipse
            cx="42"
            cy={liquidTopY}
            rx="16"
            ry="3.8"
            fill="none"
            stroke="rgba(186,232,255,0.85)"
            strokeWidth="1.4"
            className="anim-water-ripple"
            style={{ animationDelay: '1.1s' }}
          />
        </g>
      )}

      {/* Thick crystal glass base refraction */}
      <ellipse cx="42" cy="91" rx="20.5" ry="5.5" fill="rgba(255,255,255,0.28)" />

      {/* Liquid volume inside glass */}
      <path
        d={`M22.5 ${liquidTopY} L61.5 ${liquidTopY} L59.5 87 C59.5 92, 24.5 92, 24.5 87 Z`}
        fill={isMatcha ? 'url(#matchaFill)' : 'url(#clearWaterFill)'}
      />

      {/* Curved optical liquid meniscus */}
      <ellipse
        cx="42"
        cy={liquidTopY}
        rx="19.5"
        ry="4.8"
        fill={isMatcha ? 'rgba(130, 184, 118, 0.75)' : 'rgba(222, 244, 255, 0.72)'}
      />

      {/* Translucent ice cubes for iced-matcha */}
      {isMatcha && (
        <g opacity="0.72">
          <rect x="28" y={liquidTopY - 2} width="11" height="10" rx="2.5" fill="rgba(255,255,255,0.52)" transform="rotate(-10 33 48)" />
          <rect x="44" y={liquidTopY} width="10" height="9" rx="2.5" fill="rgba(255,255,255,0.44)" transform="rotate(14 49 48)" />
        </g>
      )}

      {/* Organic rising micro-bubbles & dew droplets when hydration reminder is due */}
      {reminderActive && (
        <g>
          <circle cx="33" cy="74" r="2.1" fill="rgba(255,255,255,0.82)" className="anim-bubble-rise" />
          <circle cx="44" cy="78" r="1.6" fill="rgba(255,255,255,0.78)" className="anim-bubble-rise" style={{ animationDelay: '0.8s' }} />
          <circle cx="51" cy="72" r="2.2" fill="rgba(255,255,255,0.72)" className="anim-bubble-rise" style={{ animationDelay: '1.5s' }} />
          {/* Dew glint on outer rim */}
          <circle cx="58" cy="56" r="1.7" fill="#ffffff" className="anim-droplet-glint" />
          <circle cx="26" cy="64" r="1.4" fill="#ffffff" className="anim-droplet-glint" style={{ animationDelay: '0.9s' }} />
        </g>
      )}

      {/* Borosilicate outer glass wall */}
      <path
        d="M20 26 L64 26 L61 88 C61 94, 23 94, 23 88 Z"
        fill="url(#borosilicateWall)"
        stroke="rgba(255,255,255,0.52)"
        strokeWidth="1.2"
      />
      {/* Top optical glass rim ellipse */}
      <ellipse
        cx="42"
        cy="26"
        rx="22"
        ry="5.2"
        fill="rgba(255,255,255,0.10)"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="1.3"
      />
      {/* Crisp vertical specular reflection streak */}
      <path
        d="M27 33 L28.5 83"
        stroke="rgba(255,255,255,0.58)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M57 34 L55.5 76"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
