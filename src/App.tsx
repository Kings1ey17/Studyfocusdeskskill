import { useEffect, useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { WALLPAPER_PRESETS } from './types/workspace';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { cn } from './lib/cn';
import { playPomodoroBell } from './lib/chime';
import { desktopBridge } from './platform/desktopBridge';
import { LiquidGlassDefs } from './components/glass/LiquidGlassDefs';
import { LiquidGlassSurface } from './components/glass/LiquidGlassSurface';
import { resolveActiveWallpaperPreset } from './features/desk/WindowBackdrop';
import { DeskScene } from './features/desk/DeskScene';
import { FurnitureStudioDrawer } from './features/furniture/FurnitureStudioDrawer';
import { FrostedFocusClock } from './features/focus/FrostedFocusClock';
import { FocusModesView } from './features/focus/FocusModesView';
import { FocusGuardModal } from './features/focus/FocusGuardModal';
import { WorkbenchSidebar } from './features/sidebar/WorkbenchSidebar';
import { CalendarRemindersView } from './features/calendar/CalendarRemindersView';
import { PenBoxStudioContent, PenBoxStudioModal } from './features/penbox/PenBoxStudioModal';
import { AmbientMixerPopover, useSoundscapeEngine } from './features/soundscape/AmbientMixerPopover';
import { FocusAnalyticsView } from './features/analytics/FocusAnalyticsView';
import { ExtensionCenterView } from './features/extensions/ExtensionCenterView';
import { CommandPalette } from './features/command/CommandPalette';
import { SettingsView } from './features/settings/SettingsView';
import { GlassBoardModal } from './features/glassboard/GlassBoardModal';

/**
 * Renders all 5 preset scenic wallpapers eagerly in the initial DOM and crossfades
 * strictly via compositor-only CSS opacity transitions (260ms ease-out, instant under
 * reduced motion). Avoids mid-session image fetches and eliminates switching flicker.
 */
function WallpaperCrossfade({
  activeId,
  customSrc,
  blurred,
}: {
  activeId: string;
  customSrc: string | null;
  blurred: boolean;
}) {
  const isCustom = activeId === 'custom' && Boolean(customSrc);
  const baseImgClass = cn(
    'absolute inset-0 h-full w-full object-cover object-center transition-[transform,opacity] duration-[260ms] ease-out',
    blurred && 'scale-[1.06] blur-[14px]'
  );

  return (
    <>
      {WALLPAPER_PRESETS.map((preset) => {
        const visible = !isCustom && activeId === preset.id;
        return (
          <img
            key={preset.id}
            src={preset.imagePath}
            alt=""
            aria-hidden="true"
            draggable={false}
            loading="eager"
            decoding="sync"
            className={cn(baseImgClass, visible ? 'opacity-100' : 'pointer-events-none opacity-0')}
          />
        );
      })}
      {isCustom && (
        <img
          src={customSrc as string}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={cn(baseImgClass, 'opacity-100')}
        />
      )}
    </>
  );
}

export function App() {
  const activeRoute = useWorkspaceStore((s) => s.activeRoute);
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const customWallpaperDataUrl = useWorkspaceStore((s) => s.furniture.customWallpaperDataUrl);
  const settings = useWorkspaceStore((s) => s.settings);
  const toasts = useWorkspaceStore((s) => s.toasts);
  const dismissToast = useWorkspaceStore((s) => s.dismissToast);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const isRunning = useWorkspaceStore((s) => s.timer.isRunning);
  const activeFocusModeId = useWorkspaceStore((s) => s.timer.activeFocusModeId);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const tickTimerSecond = useWorkspaceStore((s) => s.tickTimerSecond);
  const tickHydrationCheck = useWorkspaceStore((s) => s.tickHydrationCheck);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [pageHidden, setPageHidden] = useState(false);

  // Sync offline procedural Web Audio soundscape engine with store state
  useSoundscapeEngine();

  useEffect(() => {
    document.documentElement.lang = 'zh-CN';
  }, []);

  // Pause ambient GPU animations when tab/window is off-screen
  useEffect(() => {
    const onVisibility = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Global 1-second Pomodoro ticker + periodic hydration/eye-care check
  useEffect(() => {
    let hydrationCounter = 0;
    const id = window.setInterval(() => {
      const result = tickTimerSecond();
      if (result.completedPhase) {
        const state = useWorkspaceStore.getState();
        const mode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        if (state.settings.soundEffectsEnabled) {
          playPomodoroBell();
        }
        const msg =
          result.completedPhase === 'focus'
            ? `专注完成！已记录 ${result.focusCompletedMinutes ?? 0} 分钟，休息一下吧。`
            : '休息结束，准备好开始新一轮专注了吗？';
        pushToast(msg, 'success');
        if (!mode?.muteNotifications) {
          desktopBridge.sendNativeNotification('Studyfocusdeskskill', msg).catch(() => {});
        }
      }

      hydrationCounter += 1;
      if (hydrationCounter >= 15) {
        hydrationCounter = 0;
        tickHydrationCheck(Date.now());
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [tickTimerSecond, tickHydrationCheck, pushToast]);

  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const customSrc = wallpaperId === 'custom' && customWallpaperDataUrl ? customWallpaperDataUrl : null;
  const activeMode = focusModes.find((m) => m.id === activeFocusModeId);

  const rootStyle: React.CSSProperties = {
    '--glass-blur': `${settings.glassBlurStrength}px`,
    '--glass-opacity': String(settings.glassOpacity),
    '--glass-edge-strength': String(settings.glassEdgeStrength),
    '--scene-tint': preset.tintCss,
    '--scene-accent': preset.accentHex,
    '--scene-accent-soft': preset.accentSoftCss,
    '--scene-scrim': preset.scrimCss,
  } as React.CSSProperties;

  const isHome = activeRoute === 'home';
  const sidebarFadeClass =
    isHome && isRunning
      ? activeMode?.immersiveHideSidebar
        ? 'opacity-0 hover:opacity-100 focus-within:opacity-100'
        : 'opacity-[0.05] hover:opacity-100 focus-within:opacity-100'
      : 'opacity-100';

  return (
    <Tooltip.Provider delayDuration={250}>
      <div
        data-reduce-motion={settings.reduceMotionOverride ? 'true' : 'false'}
        data-page-hidden={pageHidden ? 'true' : 'false'}
        className={cn(
          'relative flex h-dvh w-full overflow-hidden bg-[#0e1015] text-[var(--glass-text)]',
          settings.liquidRefractionEnabled && 'lg-refract-enabled'
        )}
        style={rootStyle}
      >
        <LiquidGlassDefs />

        {/* Full-bleed eagerly mounted crossfading wallpapers behind the entire workspace */}
        <div className="pointer-events-none absolute inset-0 z-backdrop overflow-hidden bg-[#0e1015]">
          <WallpaperCrossfade activeId={wallpaperId} customSrc={customSrc} blurred={!isHome} />
          <div
            className={cn(
              'absolute inset-0 transition-colors duration-200 ease-out',
              isHome ? 'bg-black/14' : 'bg-[#0b0d12]/62'
            )}
          />
        </div>

        {/* Fixed-width floating sidebar overlay on Home: fades via opacity on run so central clock/computer shift = 0px */}
        {isHome ? (
          <div
            className={cn(
              'fixed inset-y-3 left-3 z-sidebar transition-opacity duration-200 ease-out',
              sidebarFadeClass
            )}
          >
            <WorkbenchSidebar />
          </div>
        ) : (
          <div className="relative z-sidebar h-full shrink-0 py-3 pl-3">
            <WorkbenchSidebar />
          </div>
        )}

        {/* Main Workspace Stage — full-bleed on Home so tabletop & window span unbroken behind fading sidebar */}
        <main className="relative z-desk flex min-w-0 flex-1 flex-col overflow-hidden">
          {isHome ? (
            <DeskScene
              className="h-full w-full"
              contentPaddingClass={sidebarCollapsed ? 'pl-[84px]' : 'pl-[240px]'}
              centerClock={<FrostedFocusClock />}
            />
          ) : (
            <div className="glass-scroll h-full w-full overflow-y-auto p-4 md:p-6">
              <div className="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col">
                {activeRoute === 'focus' && <FocusModesView />}
                {activeRoute === 'calendar' && <CalendarRemindersView />}
                {activeRoute === 'penbox' && enabledExtensions['pen-box-studio'] && (
                  <LiquidGlassSurface
                    variant="elevated"
                    className="flex h-full min-h-[620px] flex-col overflow-hidden rounded-3xl p-4"
                  >
                    <PenBoxStudioContent className="h-full min-h-0" />
                  </LiquidGlassSurface>
                )}
                {activeRoute === 'analytics' && enabledExtensions['focus-analytics'] && (
                  <FocusAnalyticsView />
                )}
                {activeRoute === 'extensions' && <ExtensionCenterView />}
                {activeRoute === 'settings' && <SettingsView />}
              </div>
            </div>
          )}
        </main>

        {/* Global Floating Overlays & Modals */}
        <FurnitureStudioDrawer />
        <AmbientMixerPopover />
        <PenBoxStudioModal />
        <FocusGuardModal />
        <CommandPalette />
        <GlassBoardModal />

        {/* Transient Smoked Glass Toasts anchored top-left of <main> — never overlaps top-right Ambient Mixer */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed left-[256px] top-4 z-toast flex flex-col gap-2"
            style={
              isHome && sidebarCollapsed
                ? { left: '100px' }
                : undefined
            }
          >
            {toasts.map((toast) => (
              <LiquidGlassSurface
                key={toast.id}
                variant="elevated"
                refractionEdge={false}
                className="anim-glass-enter pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-medium shadow-lg"
              >
                {toast.kind === 'success' ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : toast.kind === 'warning' ? (
                  <AlertTriangle className="size-4 shrink-0 text-amber-400" aria-hidden="true" />
                ) : (
                  <Info className="size-4 shrink-0 text-sky-300" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 text-pretty leading-snug">{toast.message}</span>
                <button
                  type="button"
                  aria-label="关闭通知"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-lg p-1 text-[var(--glass-text-muted)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </LiquidGlassSurface>
            ))}
          </div>
        )}
      </div>
    </Tooltip.Provider>
  );
}

export default App;
