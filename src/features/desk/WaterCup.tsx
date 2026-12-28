import { useEffect, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import type { CupStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';

export interface WaterCupProps {
  studio?: boolean;
  isLampOn?: boolean;
  className?: string;
}

const CUP_ASSETS: Record<CupStyle, string> = {
  'clear-glass': '/props/cup_borosilicate.png',
  'matte-thermos': '/props/cup_gunmetal.png',
  'ceramic-tea': '/props/cup_ceramic.png',
  'iced-matcha': '/props/cup_matcha.png',
};

/**
 * Physically raytraced borosilicate water tumbler (with real Snell's law optical caustics
 * and background pass-through blur) + Hasselblad gunmetal tumbler + stoneware tea + matcha.
 * Keeps strictly local-only feedback (whisper pill when due, transient +1 · X/Y above cup).
 */
export function WaterCup({ studio = false, isLampOn = true, className }: WaterCupProps) {
  const cupStyle = useWorkspaceStore((s) => s.furniture.cupStyle);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const settings = useWorkspaceStore((s) => s.settings);

  const drinkWater = useWorkspaceStore((s) => s.drinkWater);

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
  const reminderActive = guardEnabled && hydration.enabled && hydration.reminderDue && !hydrationPaused;

  const isOpticalGlass = cupStyle === 'clear-glass';
  const isHotTea = cupStyle === 'ceramic-tea';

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

    drinkWater();
    const nextCups = useWorkspaceStore.getState().hydration.todayCups;
    setSipFeedback(`+1 · ${nextCups}/${hydration.dailyGoalCups}`);
    if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = window.setTimeout(() => setSipFeedback(null), 1600);
  };

  return (
    <div className={cn('relative flex flex-col items-center', studio && 'studio-cup', className)}>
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
          studio
            ? 'studio-target group size-full'
            : 'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          sipping && 'anim-cup-sip'
        )}
      >
        {studio && !sipFeedback && !reminderActive && (
          <span className="target-tip">
            记录喝水 · {hydration.todayCups}/{hydration.dailyGoalCups}
          </span>
        )}
        {!studio && (
          <>
            {/* Raytraced crescent optical caustic arc projected onto tabletop right of glass */}
            {isOpticalGlass && (
              <img
                src="/props/cup_caustic.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                className={cn(
                  'pointer-events-none absolute -right-12 bottom-0 h-[42px] w-[96px] select-none object-contain transition-opacity duration-200',
                  reminderActive
                    ? 'anim-droplet-glint opacity-90'
                    : isLampOn
                      ? 'opacity-72'
                      : 'opacity-42'
                )}
                style={{ mixBlendMode: 'screen' }}
              />
            )}

            <div className="relative flex h-[96px] w-[76px] items-end justify-center [@media(max-height:800px)]:h-[80px] [@media(max-height:800px)]:w-[64px]">
              {/* Subtle optical refraction pass-through blur behind clear borosilicate glass */}
              {isOpticalGlass && (
                <div
                  className="pointer-events-none absolute bottom-[12%] h-[76%] w-[70%] rounded-b-[14px] rounded-t-[6px] backdrop-blur-[1.5px]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(190,225,245,0.06) 100%)',
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Delicate hot tea steam wisps when ceramic tea mug is active */}
              {isHotTea && (
                <div
                  className={cn(
                    'pointer-events-none absolute -top-5 left-1/2 flex -translate-x-1/2 gap-2 transition-opacity',
                    reminderActive ? 'opacity-90' : 'opacity-45'
                  )}
                  aria-hidden="true"
                >
                  <span className="anim-steam h-5 w-1.5 rounded-full bg-white/40 blur-[2px]" />
                  <span
                    className="anim-steam h-6 w-2 rounded-full bg-white/30 blur-[2.5px]"
                    style={{ animationDelay: '0.8s' }}
                  />
                </div>
              )}

              {/* Gentle hydration ripple shimmer right at meniscus when reminder is due */}
              {reminderActive && (cupStyle === 'clear-glass' || cupStyle === 'iced-matcha') && (
                <div
                  className="anim-water-ripple pointer-events-none absolute left-1/2 top-[30%] h-3 w-[68%] -translate-x-1/2 rounded-full border border-sky-200/70"
                  aria-hidden="true"
                />
              )}

              <img
                src={CUP_ASSETS[cupStyle]}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="relative z-10 h-full w-full select-none object-contain object-bottom"
                style={{
                  filter: isLampOn
                    ? 'brightness(1.03) contrast(1.02)'
                    : 'brightness(0.92) contrast(1.02)',
                }}
              />
            </div>

            {/* Dual contact occlusion + directional forward-right cast shadow */}
            <div
              className="pointer-events-none -mt-1.5 h-2.5 w-[74%] rounded-full blur-[1px]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.86) 0%, rgba(2, 3, 5, 0.40) 60%, transparent 86%)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none -mt-2 ml-6 h-3.5 w-[92%] rounded-full blur-[4px]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.46) 0%, transparent 78%)',
              }}
              aria-hidden="true"
            />
          </>
        )}
      </button>
    </div>
  );
}
