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
import { resolveActiveWallpaperPreset, WindowBackdrop } from './WindowBackdrop';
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
    sillBg: string;
  }
> = {
  'matte-charcoal': {
    photo: '/desks/desk_charcoal.jpg',
    edgeColor: '#0e1014',
    lipHighlight: 'rgba(220, 228, 240, 0.24)',
    tintOverlay: 'rgba(6, 8, 12, 0.14)',
    sillBg: 'linear-gradient(180deg, #1b1f27 0%, #2a303b 48%, #101318 100%)',
  },
  walnut: {
    photo: '/desks/desk_walnut.jpg',
    edgeColor: '#1b1008',
    lipHighlight: 'rgba(235, 206, 178, 0.26)',
    tintOverlay: 'rgba(8, 5, 3, 0.16)',
    sillBg: 'linear-gradient(180deg, #271b12 0%, #3d2a1c 48%, #140d08 100%)',
  },
  'light-oak': {
    photo: '/desks/desk_oak.jpg',
    edgeColor: '#5c432b',
    lipHighlight: 'rgba(255, 245, 228, 0.44)',
    tintOverlay: 'rgba(18, 12, 6, 0.10)',
    sillBg: 'linear-gradient(180deg, #624b35 0%, #85684b 48%, #3c2d1f 100%)',
  },
  'cream-stone': {
    photo: '/desks/desk_stone.jpg',
    edgeColor: '#7a7264',
    lipHighlight: 'rgba(255, 252, 246, 0.56)',
    tintOverlay: 'rgba(18, 14, 10, 0.10)',
    sillBg: 'linear-gradient(180deg, #5c574f 0%, #857e72 48%, #36332e 100%)',
  },
  'matte-white': {
    photo: '/desks/desk_matte.jpg',
    edgeColor: '#88909c',
    lipHighlight: 'rgba(255, 255, 255, 0.78)',
    tintOverlay: 'rgba(12, 16, 22, 0.08)',
    sillBg: 'linear-gradient(180deg, #666e7a 0%, #98a0ac 48%, #3c424c 100%)',
  },
};

const DESK_MAT_ASSETS: Record<Exclude<DeskMatStyle, 'none'>, string> = {
  'wool-felt': '/desks/felt_mat_3d.png',
  'charcoal-leather': '/desks/leather_mat_3d.png',
};

/**
 * Photorealistic 15°-Perspective Architectural Study Desk Stage (Photos 1–6 inspired).
 * - Recessed 3D window sill ledge + 8px shadow crevice bridging outdoor scenery to tabletop.
 * - Real perspective-shot 3D wool-felt / charcoal-leather desk mats (zero skewed CSS rectangles).
 * - Explicit 3-plane spatial depth (Back z-10 / Mid z-20 / Front z-30) locked to central axis.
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

  const preset = resolveActiveWallpaperPreset(furniture.wallpaperId);
  const surface = DESK_SURFACE_PHOTOS[furniture.deskSurface] ?? DESK_SURFACE_PHOTOS['matte-charcoal'];
  const matAsset =
    furniture.deskMatStyle !== 'none' ? DESK_MAT_ASSETS[furniture.deskMatStyle] : null;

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

      {/* Upper Scenic Window Stage — Centered Smoked Frosted Focus Clock (nudged subtly up for overhead studio bar breathing room) */}
      <div
        className={cn(
          'relative z-clock flex min-h-0 flex-1 items-center justify-center px-4 pb-10 [@media(max-height:800px)]:pb-7',
          contentPaddingClass
        )}
      >
        {centerClock}
      </div>

      {/* Full-Bleed Photorealistic 15° Architectural Tabletop */}
      <section
        aria-label="学习书桌台面"
        className="relative z-desk w-full shrink-0"
        style={{ height: 'var(--desk-height)' }}
      >
        {/* Architectural Recessed Window Sill Ledge (窗台板, 22px) + 8px Shadow Crevice (暗缝) bridging Window to Desk */}
        <div className="pointer-events-none absolute inset-x-0 -top-[22px] z-0 h-[22px]" aria-hidden="true">
          {/* Sill horizontal top surface catching outdoor sky bounce light */}
          <div
            className="absolute inset-x-0 top-0 h-[12px]"
            style={{
              background: surface.sillBg,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[12px]"
            style={{ background: preset.tintCss, mixBlendMode: 'screen', opacity: 0.45 }}
          />
          {/* Aluminum bottom window glazing track edge */}
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{ background: 'rgba(255,255,255,0.28)' }}
          />
          {/* Deep architectural recessed crevice separating window sill from desk back lip */}
          <div
            className="absolute inset-x-0 top-[12px] h-[10px]"
            style={{
              background: 'linear-gradient(180deg, #06080c 0%, #090b10 55%, rgba(6,8,12,0.82) 100%)',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.88)',
            }}
          />
        </div>

        {/* Real 15°-Perspective Tabletop Surface Photos (all mounted eagerly for instant crossfade) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {(Object.entries(DESK_SURFACE_PHOTOS) as Array<[DeskSurfaceStyle, (typeof DESK_SURFACE_PHOTOS)[DeskSurfaceStyle]]>).map(
            ([id, cfg]) => (
              <img
                key={id}
                src={cfg.photo}
                alt=""
                draggable={false}
                loading="eager"
                decoding="sync"
                className={cn(
                  'absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ease-out',
                  furniture.deskSurface === id ? 'opacity-100' : 'opacity-0'
                )}
              />
            )
          )}

          {/* Outdoor sky bounce gradient tinted dynamically by active wallpaper */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${preset.tintCss} 0%, ${surface.tintOverlay} 38%, rgba(4,6,9,0.44) 100%)`,
            }}
          />

          {/* Photo-3 5000K overhead linear studio light bar illumination pool */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 46% 64% at 58% 22%, rgba(244,248,255,0.18) 0%, rgba(235,242,255,0.06) 46%, transparent 78%)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Warm 3100K Left Architect Lamp Pool — seamless full-bleed falloff */}
          <div
            className={cn(
              'absolute inset-0 transition-opacity duration-200 ease-out',
              isLampOn ? 'opacity-100' : 'opacity-0'
            )}
            style={{
              background:
                'radial-gradient(ellipse 38% 82% at 24% 44%, rgba(255, 206, 128, 0.34) 0%, rgba(255, 190, 102, 0.13) 44%, transparent 78%)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Rear specular bevel edge line */}
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{ background: surface.lipHighlight }}
          />

          {/* Grounded front edge thickness bevel lip */}
          <div
            className="absolute inset-x-0 bottom-0 h-3"
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${surface.edgeColor}e8 100%)`,
            }}
          />
        </div>

        {/* Real 15°-Perspective Photographic 3D Desk Mats (both eagerly mounted for zero-flicker switch) */}
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-2 z-0 flex items-end justify-center [@media(max-height:800px)]:bottom-1.5',
            contentPaddingClass,
            !matAsset && 'opacity-0'
          )}
          aria-hidden="true"
        >
          <div className="relative flex w-[min(640px,61%)] justify-center">
            <div
              className="pointer-events-none absolute bottom-0 h-4 w-[96%] rounded-full blur-[5px]"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.68) 0%, transparent 80%)',
              }}
            />
            {(Object.entries(DESK_MAT_ASSETS) as Array<[Exclude<DeskMatStyle, 'none'>, string]>).map(
              ([id, src], idx) => {
                const active = furniture.deskMatStyle === id;
                return (
                  <img
                    key={id}
                    src={src}
                    alt=""
                    draggable={false}
                    loading="eager"
                    decoding="sync"
                    className={cn(
                      'max-h-[214px] w-full select-none object-contain object-bottom transition-opacity duration-200 ease-out [@media(max-height:800px)]:max-h-[178px]',
                      idx === 0 ? 'relative' : 'absolute inset-0',
                      active ? 'opacity-100' : 'opacity-0'
                    )}
                    style={{
                      filter: isLampOn
                        ? 'drop-shadow(0 6px 12px rgba(0,0,0,0.48))'
                        : 'brightness(0.92) drop-shadow(0 6px 12px rgba(0,0,0,0.48))',
                    }}
                  />
                );
              }
            )}
            {/* Soft overhead light bar graze onto desk mat */}
            <div
              className="pointer-events-none absolute inset-x-[12%] top-[12%] h-[68%]"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 24%, rgba(255,252,246,0.16) 0%, transparent 72%)',
                mixBlendMode: 'screen',
              }}
            />
          </div>
        </div>

        {/* 3-Plane Spatial Staging — Center column locked vertically under FrostedFocusClock */}
        <div
          className={cn(
            'relative h-full w-full',
            contentPaddingClass
          )}
        >
          <div className="flex h-full w-full items-end justify-between px-6 pb-4 [@media(max-height:800px)]:px-4 [@media(max-height:800px)]:pb-2.5">
            {/* LEFT CLUSTER */}
            <div className="relative z-10 flex min-w-0 flex-1 flex-col items-start justify-end pr-3">
              {/* Back-left plane: Architect Lamp + Alocasia plant overlapping window sill naturally */}
              <div className="relative -top-5 mb-[-18px] flex items-end gap-2 [@media(max-height:800px)]:-top-3 [@media(max-height:800px)]:mb-[-12px] [@media(max-height:800px)]:gap-1">
                <DeskDecorLayer items="lamp-plant" isLampOn={isLampOn} className="items-end gap-1" />
              </div>
              {/* Mid-left plane: Machined OLED World Clocks bar + Linen reference books */}
              <div className="relative z-20 flex items-end gap-3.5 pl-1 [@media(max-height:800px)]:gap-2">
                <WorldClocksRow isLampOn={isLampOn} />
                <div className="mb-1 hidden xl:block">
                  <DeskDecorLayer items="books" isLampOn={isLampOn} />
                </div>
              </div>
            </div>

            {/* CENTER HERO COLUMN (locked dead-center below FrostedFocusClock) */}
            <div className="relative z-20 flex shrink-0 flex-col items-center justify-end pb-1 [@media(max-height:800px)]:pb-0.5">
              <DeskComputer isLampOn={isLampOn} />
            </div>

            {/* RIGHT CLUSTER */}
            <div className="relative z-10 flex min-w-0 flex-1 items-end justify-end gap-4 pl-4 [@media(max-height:800px)]:gap-2.5 [@media(max-height:800px)]:pl-2">
              {/* Back-right plane: Walnut & Brass / Smoked Acrylic Pen Organizer */}
              <div className="relative z-10 mb-[42px] [@media(max-height:800px)]:mb-[30px]">
                <PenBoxProp isLampOn={isLampOn} />
              </div>

              {/* Front-right plane: Optical Borosilicate Water Glass with caustic refraction */}
              <div className="relative z-30 mb-[4px]">
                <WaterCup isLampOn={isLampOn} />
              </div>

              {/* Mid-right plane (xl+): Industrial Hi-Fi Vinyl Turntable / Candle / Ceramic Cat */}
              <div className="relative z-20 mb-[16px] hidden items-end gap-3 xl:flex">
                <DeskDecorLayer items="right-mid" isLampOn={isLampOn} className="items-end gap-2.5" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
