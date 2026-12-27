import React from 'react';
import {
  Armchair,
  Command,
  Eye,
  Image as ImageIcon,
  LayoutGrid,
  Waves,
} from 'lucide-react';
import {
  WALLPAPER_PRESETS,
  type DeskMatStyle,
  type DeskSurfaceStyle,
} from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { WindowBackdrop } from './WindowBackdrop';
import { DeskComputer } from './DeskComputer';
import { WaterCup } from './WaterCup';
import { PenBoxProp } from './PenBoxProp';
import { WorldClocksRow } from './WorldClocksRow';
import { DeskDecorLayer } from './DeskDecorLayer';

export interface DeskSceneProps {
  centerClock: React.ReactNode;
  contentPaddingClass?: string;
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
    edgeColor: '#694e33',
    lipHighlight: 'rgba(255, 245, 228, 0.48)',
    tintOverlay: 'rgba(18, 12, 6, 0.12)',
  },
  walnut: {
    photo: '/desks/desk_walnut.jpg',
    edgeColor: '#1f130b',
    lipHighlight: 'rgba(235, 206, 178, 0.24)',
    tintOverlay: 'rgba(8, 5, 3, 0.20)',
  },
  'cream-stone': {
    photo: '/desks/desk_stone.jpg',
    edgeColor: '#8c8272',
    lipHighlight: 'rgba(255, 252, 246, 0.62)',
    tintOverlay: 'rgba(18, 14, 10, 0.10)',
  },
  'matte-white': {
    photo: '/desks/desk_matte.jpg',
    edgeColor: '#98a0aa',
    lipHighlight: 'rgba(255, 255, 255, 0.85)',
    tintOverlay: 'rgba(12, 16, 22, 0.08)',
  },
};

const DESK_MAT_STYLES: Record<
  Exclude<DeskMatStyle, 'none'>,
  {
    photo: string;
    borderColor: string;
    innerSheen: string;
  }
> = {
  'wool-felt': {
    photo: '/desks/felt_mat.jpg',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    innerSheen: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(16,18,22,0.10) 100%)',
  },
  'charcoal-leather': {
    photo: '/desks/leather_mat.jpg',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    innerSheen: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.22) 100%)',
  },
};

/**
 * Photorealistic 1:1 Study Desk Stage.
 * - Tabletop and window frame span full viewport width seamlessly behind the fading floating sidebar.
 * - Foreground clock, desk mat, computer, and props share `contentPaddingClass` so central axis shifts 0px.
 */
export function DeskScene({ centerClock, contentPaddingClass, className }: DeskSceneProps) {
  const furniture = useWorkspaceStore((s) => s.furniture);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const isRunning = timer.isRunning;

  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const setFurnitureDrawerOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const setGlassBoardOpen = useWorkspaceStore((s) => s.setGlassBoardOpen);
  const resetEyeBreak = useWorkspaceStore((s) => s.resetEyeBreak);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t } = useI18n();

  const isFurnitureEnabled = Boolean(enabledExtensions['furniture-studio']);
  const isSoundEnabled = Boolean(enabledExtensions['ambient-soundscape']);
  const isCommandEnabled = Boolean(enabledExtensions['command-palette']);
  const isHydrationEnabled = Boolean(enabledExtensions['hydration-guard']);

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
  const hydrationPaused = activeMode?.hydrationAlertMode === 'paused' && isRunning;
  const showEyeCarePill =
    isHydrationEnabled && hydration.eyeCare202020Enabled && hydration.eyeBreakDue && !hydrationPaused;

  const isSoundPlaying =
    isSoundEnabled &&
    !soundscape.masterMuted &&
    Object.values(soundscape.channels).some((ch) => ch.enabled && ch.volume > 0);

  const isLampOn = furniture.decorItems.some(
    (item) => item.type === 'lamp' && item.enabled && item.active !== false
  );

  const surface = DESK_SURFACE_PHOTOS[furniture.deskSurface] ?? DESK_SURFACE_PHOTOS.walnut;
  const matStyle =
    furniture.deskMatStyle !== 'none'
      ? DESK_MAT_STYLES[furniture.deskMatStyle]
      : null;

  const handleCycleWallpaper = () => {
    const idx = WALLPAPER_PRESETS.findIndex((p) => p.id === furniture.wallpaperId);
    const next = WALLPAPER_PRESETS[(idx + 1) % WALLPAPER_PRESETS.length];
    setWallpaper(next.id);
    pushToast(`已切换窗景：${next.nameZh}`, 'info');
  };

  const handleEyeBreakDone = () => {
    resetEyeBreak();
    pushToast(t.desk.eyeBreakDone, 'success');
  };

  return (
    <div
      data-lamp-on={isLampOn ? 'true' : 'false'}
      className={cn('relative flex h-full w-full flex-col overflow-hidden', className)}
    >
      <WindowBackdrop />

      {/* Single Minimalist Top-Right GlassBoard Smoked Capsule */}
      <header
        className={cn(
          'relative z-clock flex h-[54px] shrink-0 items-center justify-end gap-2 px-5 pt-3',
          contentPaddingClass
        )}
      >
        <div
          className={cn(
            'lg-surface lg-clear inline-flex items-center gap-0.5 rounded-full p-1 transition-opacity duration-200 ease-out',
            isRunning && 'opacity-0 hover:opacity-100 focus-within:opacity-100'
          )}
        >
          {showEyeCarePill && (
            <>
              <button
                type="button"
                onClick={handleEyeBreakDone}
                aria-label="完成远眺 20 秒护眼"
                className="inline-flex h-7 items-center gap-1.5 rounded-full bg-emerald-500/18 px-2.5 text-[11px] font-medium text-emerald-200 transition-[transform,background-color] duration-150 ease-out hover:bg-emerald-500/28 active:scale-[0.98]"
              >
                <Eye className="size-3.5" aria-hidden="true" />
                <span>远眺 20 秒</span>
              </button>
              <span className="mx-0.5 h-3.5 w-px bg-white/14" aria-hidden="true" />
            </>
          )}

          <button
            type="button"
            onClick={handleCycleWallpaper}
            aria-label={t.desk.wallpaperQuick}
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/10 hover:text-white active:scale-[0.98]"
          >
            <ImageIcon className="size-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{t.desk.wallpaperQuick}</span>
          </button>

          {isSoundEnabled && (
            <button
              type="button"
              data-mixer-trigger="true"
              onClick={() => setMixerOpen(true)}
              aria-label={t.desk.mixerBtn}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/10 hover:text-white active:scale-[0.98]',
                isSoundPlaying
                  ? 'bg-emerald-500/18 text-emerald-200'
                  : 'text-[var(--glass-text-secondary)]'
              )}
            >
              <Waves className="size-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{t.desk.mixerBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setGlassBoardOpen(true)}
            aria-label={t.desk.glassBoardBtn}
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/10 hover:text-white active:scale-[0.98]"
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{t.desk.glassBoardBtn}</span>
          </button>

          {isFurnitureEnabled && (
            <button
              type="button"
              onClick={() => setFurnitureDrawerOpen(true)}
              aria-label={t.desk.furnitureBtn}
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/10 hover:text-white active:scale-[0.98]"
            >
              <Armchair className="size-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{t.desk.furnitureBtn}</span>
            </button>
          )}

          {isCommandEnabled && (
            <>
              <span className="mx-0.5 h-3.5 w-px bg-white/14" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label={t.desk.commandBtn}
                className="font-numeric inline-flex h-7 items-center gap-0.5 rounded-full px-2 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/10 hover:text-white active:scale-[0.98]"
              >
                <Command className="size-3" aria-hidden="true" />
                <span>K</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Upper Scenic Window Stage — Centered Smoked Frosted Focus Clock */}
      <div
        className={cn(
          'relative z-clock flex min-h-0 flex-1 items-center justify-center px-4 pb-2',
          contentPaddingClass
        )}
      >
        {centerClock}
      </div>

      {/* Full-Bleed Photorealistic 2.5D Architectural Tabletop */}
      <section
        aria-label="学习书桌台面"
        className="relative z-desk w-full shrink-0"
        style={{ height: 'var(--desk-height)' }}
      >
        {/* Window sill ambient occlusion separating window glass from tabletop */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-3.5 h-4"
          style={{
            background: 'linear-gradient(180deg, rgba(6,8,12,0) 0%, rgba(6,8,12,0.58) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Real photographic tabletop material spanning full width behind sidebar */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={surface.photo}
            alt=""
            draggable={false}
            className="h-full w-full object-cover object-top"
          />

          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(255,255,255,0.14) 0%, ${surface.tintOverlay} 32%, rgba(6,8,12,0.34) 100%)`,
            }}
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 45% at 50% 8%, rgba(255,255,255,0.10) 0%, transparent 70%)',
            }}
          />

          {/* Warm 3200K Architect Lamp Ambient Pool — seamless full-bleed falloff (zero vertical clip at x=240px) */}
          <div
            className={cn(
              'absolute inset-0 transition-opacity duration-200 ease-out',
              isLampOn ? 'opacity-100' : 'opacity-0'
            )}
            style={{
              background:
                'radial-gradient(ellipse 36% 78% at 24% 48%, rgba(255, 206, 128, 0.34) 0%, rgba(255, 190, 102, 0.14) 45%, transparent 78%)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Crisp specular back-edge chamfer line */}
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{ background: surface.lipHighlight }}
          />

          {/* Grounded front edge bevel lip */}
          <div
            className="absolute inset-x-0 bottom-0 h-2.5"
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${surface.edgeColor}e0 100%)`,
            }}
          />
        </div>

        {/* Centered 2.5D Perspective Desk Mat aligned with clock-computer axis */}
        {matStyle && (
          <div
            className={cn(
              'pointer-events-none absolute inset-0 flex items-end justify-center pb-1',
              contentPaddingClass
            )}
            style={{ perspective: '720px' }}
            aria-hidden="true"
          >
            <div
              className="relative h-[71%] w-[min(624px,59%)] origin-bottom overflow-hidden rounded-[12px]"
              style={{
                transform: 'rotateX(22deg)',
                border: `1px solid ${matStyle.borderColor}`,
                borderBottom: '3px solid rgba(10, 12, 16, 0.55)',
                boxShadow:
                  '0 18px 34px -14px rgba(0,0,0,0.72), 0 4px 10px -2px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.20)',
              }}
            >
              <img
                src={matStyle.photo}
                alt=""
                draggable={false}
                className="h-full w-full object-cover opacity-95"
              />
              {/* Subtle woven stitched edge inset */}
              <div className="absolute inset-[5px] rounded-[8px] border border-dashed border-white/14" />
              <div className="absolute inset-0" style={{ background: matStyle.innerSheen }} />
              {/* Monitor light bar downward illumination pool */}
              <div
                className="absolute inset-x-[10%] top-0 h-[86%]"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 14%, rgba(255,244,224,0.34) 0%, rgba(255,238,210,0.10) 52%, transparent 80%)',
                }}
              />
              {/* Warm left lamp graze along left side of mat */}
              {isLampOn && (
                <div
                  className="absolute inset-y-0 left-0 w-[40%]"
                  style={{
                    background:
                      'radial-gradient(ellipse at 0% 50%, rgba(255,210,136,0.24) 0%, transparent 72%)',
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* 3-Zone Balanced Desk Props — Center column locked vertically under FrostedFocusClock */}
        <div
          className={cn(
            'relative flex h-full w-full items-end justify-between pb-4 [@media(max-height:800px)]:pb-3',
            contentPaddingClass
          )}
        >
          <div className="flex min-w-0 flex-1 flex-col items-start justify-end gap-2.5 pl-6 pr-3 [@media(max-height:800px)]:pl-4">
            <WorldClocksRow isLampOn={isLampOn} />
            <DeskDecorLayer side="left" isLampOn={isLampOn} className="items-end gap-3.5 [@media(max-height:800px)]:gap-2" />
          </div>

          <div className="flex shrink-0 flex-col items-center justify-end pb-0.5">
            <DeskComputer isLampOn={isLampOn} />
          </div>

          <div className="flex min-w-0 flex-1 items-end justify-end gap-4 pl-3 pr-6 [@media(max-height:800px)]:gap-2.5 [@media(max-height:800px)]:pr-4">
            <PenBoxProp isLampOn={isLampOn} />
            <WaterCup isLampOn={isLampOn} />
            <DeskDecorLayer side="right" isLampOn={isLampOn} className="hidden items-end gap-3.5 xl:flex" />
          </div>
        </div>
      </section>
    </div>
  );
}
