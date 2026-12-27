import React from 'react';
import {
  Armchair,
  Command,
  Droplets,
  Eye,
  Image as ImageIcon,
  Waves,
} from 'lucide-react';
import { WALLPAPER_PRESETS, type DeskSurfaceStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';
import { WindowBackdrop } from './WindowBackdrop';
import { DeskComputer } from './DeskComputer';
import { WaterCup } from './WaterCup';
import { PenBoxProp } from './PenBoxProp';
import { WorldClocksRow } from './WorldClocksRow';
import { DeskDecorLayer } from './DeskDecorLayer';

export interface DeskSceneProps {
  centerClock: React.ReactNode;
  topBarExtras?: React.ReactNode;
  className?: string;
}

const DESK_SURFACE_PHOTOS: Record<
  DeskSurfaceStyle,
  {
    photo: string;
    edgeColor: string;
    lipHighlight: string;
    tintOverlay: string;
  }
> = {
  'light-oak': {
    photo: '/desks/desk_oak.jpg',
    edgeColor: '#7a5c3d',
    lipHighlight: 'rgba(255, 245, 228, 0.55)',
    tintOverlay: 'rgba(18, 12, 6, 0.08)',
  },
  walnut: {
    photo: '/desks/desk_walnut.jpg',
    edgeColor: '#2d1c11',
    lipHighlight: 'rgba(235, 206, 178, 0.25)',
    tintOverlay: 'rgba(8, 5, 3, 0.14)',
  },
  'cream-stone': {
    photo: '/desks/desk_stone.jpg',
    edgeColor: '#998f7e',
    lipHighlight: 'rgba(255, 252, 246, 0.72)',
    tintOverlay: 'rgba(18, 14, 10, 0.06)',
  },
  'matte-white': {
    photo: '/desks/desk_matte.jpg',
    edgeColor: '#a7aeb8',
    lipHighlight: 'rgba(255, 255, 255, 0.90)',
    tintOverlay: 'rgba(12, 16, 22, 0.05)',
  },
};

/**
 * Architectural Study Desk Scene uniting the unobstructed scenic nature window,
 * floating Liquid Glass top-right utility pills, centered Apple Tahoe Frosted Focus Clock,
 * and a photorealistic perspective tabletop housing grounded interactive study tools.
 */
export function DeskScene({ centerClock, topBarExtras, className }: DeskSceneProps) {
  const furniture = useWorkspaceStore((s) => s.furniture);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const settings = useWorkspaceStore((s) => s.settings);

  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const setFurnitureDrawerOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const drinkWater = useWorkspaceStore((s) => s.drinkWater);
  const resetEyeBreak = useWorkspaceStore((s) => s.resetEyeBreak);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t, isZh } = useI18n();

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
  const hydrationPaused = activeMode?.hydrationAlertMode === 'paused' && timer.isRunning;

  const isHydrationEnabled = Boolean(enabledExtensions['hydration-guard']);
  const isFurnitureEnabled = Boolean(enabledExtensions['furniture-studio']);
  const isSoundEnabled = Boolean(enabledExtensions['ambient-soundscape']);
  const isCommandEnabled = Boolean(enabledExtensions['command-palette']);

  const isReminderDue = isHydrationEnabled && hydration.reminderDue && !hydrationPaused;
  const isEyeBreakDue = isHydrationEnabled && hydration.eyeBreakDue && !hydrationPaused;

  const isSoundPlaying =
    isSoundEnabled &&
    !soundscape.masterMuted &&
    Object.values(soundscape.channels).some((ch) => ch.enabled && ch.volume > 0);

  const isLampOn = furniture.decorItems.some(
    (item) => item.type === 'lamp' && item.enabled && item.active
  );

  const surface = DESK_SURFACE_PHOTOS[furniture.deskSurface] ?? DESK_SURFACE_PHOTOS['light-oak'];

  const handleCycleWallpaper = () => {
    const idx = WALLPAPER_PRESETS.findIndex((p) => p.id === furniture.wallpaperId);
    const next = WALLPAPER_PRESETS[(idx + 1) % WALLPAPER_PRESETS.length];
    setWallpaper(next.id);
    pushToast(`${isZh ? '已切换窗景：' : 'View: '}${isZh ? next.nameZh : next.nameEn}`, 'info');
  };

  const handleQuickSip = () => {
    if (
      settings.soundEffectsEnabled &&
      hydration.soundEnabled &&
      activeMode?.hydrationAlertMode === 'full'
    ) {
      playWaterDropletChime();
    }
    drinkWater();
    const nextCups = hydration.todayCups + 1;
    pushToast(`${t.desk.sipToast} · ${nextCups}/${hydration.dailyGoalCups}`, 'success');
  };

  const handleDismissEyeBreak = () => {
    resetEyeBreak();
    pushToast(t.desk.eyeBreakDone, 'success');
  };

  return (
    <div className={cn('relative flex h-full w-full flex-col overflow-hidden', className)}>
      {/* Architectural Window Framing & Sunlight */}
      <WindowBackdrop />

      {/* Top-Right Floating Liquid Glass Utility Pills */}
      <header className="relative z-clock flex shrink-0 items-center justify-end gap-2 px-5 pt-4">
        {isEyeBreakDue && (
          <button
            type="button"
            onClick={handleDismissEyeBreak}
            className="lg-surface lg-clear lg-interactive anim-glass-enter inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--glass-text)]"
          >
            <Eye className="size-3.5 text-emerald-300" aria-hidden="true" />
            <span>{t.desk.eyeBreakTitle}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCycleWallpaper}
          aria-label={t.desk.wallpaperQuick}
          className="lg-surface lg-clear lg-interactive inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--glass-text)]"
        >
          <ImageIcon className="size-3.5 opacity-85" aria-hidden="true" />
          <span className="hidden sm:inline">{t.desk.wallpaperQuick}</span>
        </button>

        {isSoundEnabled && (
          <button
            type="button"
            data-mixer-trigger="true"
            onClick={() => setMixerOpen(true)}
            aria-label={t.desk.mixerBtn}
            className={cn(
              'lg-surface lg-clear lg-interactive inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--glass-text)]',
              isSoundPlaying && 'ring-1 ring-emerald-400/50'
            )}
          >
            <Waves
              className={cn('size-3.5', isSoundPlaying ? 'text-emerald-300' : 'opacity-85')}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{t.desk.mixerBtn}</span>
          </button>
        )}

        {isHydrationEnabled && (
          <button
            type="button"
            onClick={handleQuickSip}
            aria-label={`${t.desk.hydrationLabel} ${hydration.todayCups}/${hydration.dailyGoalCups}`}
            className={cn(
              'lg-surface lg-clear lg-interactive font-numeric inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--glass-text)]',
              isReminderDue && 'ring-1 ring-sky-300/75'
            )}
          >
            <Droplets
              className={cn('size-3.5', isReminderDue ? 'text-sky-300' : 'opacity-85')}
              aria-hidden="true"
            />
            <span>
              {hydration.todayCups}/{hydration.dailyGoalCups}
            </span>
          </button>
        )}

        {isFurnitureEnabled && (
          <button
            type="button"
            onClick={() => setFurnitureDrawerOpen(true)}
            aria-label={t.desk.furnitureBtn}
            className="lg-surface lg-clear lg-interactive inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--glass-text)]"
          >
            <Armchair className="size-3.5 opacity-85" aria-hidden="true" />
            <span className="hidden sm:inline">{t.desk.furnitureBtn}</span>
          </button>
        )}

        {isCommandEnabled && (
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={t.desk.commandBtn}
            className="lg-surface lg-clear lg-interactive font-numeric inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[var(--glass-text)]"
          >
            <Command className="size-3.5 opacity-85" aria-hidden="true" />
            <span>K</span>
          </button>
        )}

        {topBarExtras}
      </header>

      {/* Upper Scenic Window Stage — Centerpiece Frosted Focus Clock with generous negative space */}
      <div className="relative z-clock flex min-h-0 flex-1 items-center justify-center px-4 pb-3">
        {centerClock}
      </div>

      {/* Photorealistic 2.5D Perspective Architectural Tabletop */}
      <section
        aria-label={isZh ? '学习书桌台面' : 'Study Desk Surface'}
        className="relative z-desk h-[232px] w-full shrink-0"
      >
        {/* Recessed architectural window sill shadow separating outdoors from the tabletop */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-2.5 h-3"
          style={{
            background: 'linear-gradient(180deg, rgba(8,10,14,0) 0%, rgba(8,10,14,0.48) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Real Photographic Tabletop Surface (Light Oak / Dark Walnut / Travertine / Matte White) */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={surface.photo}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full object-cover object-top"
          />

          {/* Subtle scene-adaptive daylight bounce & depth gradient across the wood/stone */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(255,255,255,0.16) 0%, ${surface.tintOverlay} 35%, rgba(8,10,14,0.22) 100%)`,
            }}
          />

          {/* Warm brass desk lamp ambient light wash on left tabletop when lamp is lit */}
          {isLampOn && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-[44%] transition-opacity duration-200 ease-out"
              style={{
                background:
                  'radial-gradient(ellipse at 18% 58%, rgba(255, 214, 140, 0.34) 0%, rgba(255, 198, 118, 0.12) 48%, transparent 74%)',
              }}
            />
          )}

          {/* Crisp specular back-edge chamfer line */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{ background: surface.lipHighlight }}
          />
          {/* Grounded front tabletop edge lip */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5"
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${surface.edgeColor}cc 100%)`,
            }}
          />
        </div>

        {/* Grounded Interactive Desk Props Layout — 3 harmoniously balanced architectural zones */}
        <div className="relative mx-auto flex h-full w-full max-w-[1260px] items-end justify-between gap-4 px-7 pb-5">
          {/* Left Zone: Articulated Lamp / Plant / Books + Cohesive 3-City World Clock Dock */}
          <div className="flex min-w-0 flex-1 flex-col items-start justify-end gap-2.5">
            <WorldClocksRow />
            <DeskDecorLayer side="left" className="items-end gap-3.5" />
          </div>

          {/* Center Zone: Precision CNC Studio Computer showing live local time */}
          <div className="flex shrink-0 flex-col items-center justify-end pb-0.5">
            <DeskComputer />
          </div>

          {/* Right Zone: Architectural Pen Box + Optical Water Cup + Right Studio Decor */}
          <div className="flex min-w-0 flex-1 items-end justify-end gap-5">
            <PenBoxProp />
            <WaterCup />
            <DeskDecorLayer side="right" className="hidden items-end gap-4 xl:flex" />
          </div>
        </div>
      </section>
    </div>
  );
}
