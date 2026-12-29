import { useEffect, useLayoutEffect, useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { WALLPAPER_PRESETS, resolveActiveWallpaperPreset } from './types/workspace';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { cn } from './lib/cn';
import { playPomodoroBell } from './lib/chime';
import { desktopBridge } from './platform/desktopBridge';
import { LiquidGlassDefs } from './components/glass/LiquidGlassDefs';
import { LiquidGlassSurface } from './components/glass/LiquidGlassSurface';
import { StudioDesk } from './features/desk/StudioDesk';
import { FurnitureStudioDrawer } from './features/furniture/FurnitureStudioDrawer';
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
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const customWallpaperDataUrl = useWorkspaceStore((s) => s.furniture.customWallpaperDataUrl);
  const settings = useWorkspaceStore((s) => s.settings);
  const toasts = useWorkspaceStore((s) => s.toasts);
  const dismissToast = useWorkspaceStore((s) => s.dismissToast);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const isRunning = useWorkspaceStore((s) => s.timer.isRunning);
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

  // Tab throttling can suppress many callbacks. Account for elapsed wall time
  // once, keep sub-second remainder, and stop at the end of the current phase.
  useEffect(() => {
    if (!isRunning) return;
    let last = Date.now();
    const update = () => {
      const now = Date.now();
      if (now < last) last = now;
      const seconds = Math.floor((now - last) / 1000);
      if (seconds === 0) return;
      last += seconds * 1000;
      const result = tickTimerSecond(seconds);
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
    };
    const id = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [isRunning, tickTimerSecond, pushToast]);

  useEffect(() => {
    const check = () => tickHydrationCheck(Date.now());
    const id = window.setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, [tickHydrationCheck]);

  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const customSrc = wallpaperId === 'custom' && customWallpaperDataUrl ? customWallpaperDataUrl : null;

  // Radix dialogs live under body, outside the app's React root.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const tokens = {
      '--glass-blur': `${settings.glassBlurStrength}px`,
      '--glass-opacity': String(settings.glassOpacity),
      '--glass-edge-strength': String(settings.glassEdgeStrength),
      '--scene-tint': preset.tintCss,
      '--scene-accent': preset.accentHex,
      '--scene-accent-soft': preset.accentSoftCss,
      '--scene-scrim': preset.scrimCss,
    };
    for (const [key, value] of Object.entries(tokens)) html.style.setProperty(key, value);
    html.dataset.reduceMotion = String(settings.reduceMotionOverride);
    return () => {
      for (const key of Object.keys(tokens)) html.style.removeProperty(key);
      delete html.dataset.reduceMotion;
    };
  }, [settings, preset]);

  const isHome = activeRoute === 'home';

  return (
    <Tooltip.Provider delayDuration={250}>
      <div
        data-page-hidden={pageHidden ? 'true' : 'false'}
        className={cn(
          'relative flex h-dvh w-full overflow-hidden bg-[#0e1015] text-[var(--glass-text)]',
          settings.liquidRefractionEnabled && 'lg-refract-enabled'
        )}
      >
        <LiquidGlassDefs />

        {!isHome && (
          <div className="pointer-events-none absolute inset-0 z-backdrop overflow-hidden bg-[#0e1015]">
            <WallpaperCrossfade activeId={wallpaperId} customSrc={customSrc} blurred />
            <div className="absolute inset-0 bg-[#0b0d12]/62 transition-colors duration-200 ease-out" />
          </div>
        )}

        {!isHome && (
          <div className="relative z-sidebar h-full shrink-0 py-3 pl-3">
            <WorkbenchSidebar />
          </div>
        )}

        <main className="relative z-desk flex min-w-0 flex-1 flex-col overflow-hidden">
          {isHome ? (
            <StudioDesk />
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

        {/* Transient Smoked Glass Toasts */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed left-[256px] top-4 z-toast flex flex-col gap-2"
            style={
              isHome
                ? { left: '50%', transform: 'translateX(-50%)', top: '12%' }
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
