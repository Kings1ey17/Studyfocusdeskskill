import { useEffect, useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { useI18n } from './i18n/useI18n';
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

export function App() {
  const activeRoute = useWorkspaceStore((s) => s.activeRoute);
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const customWallpaperDataUrl = useWorkspaceStore((s) => s.furniture.customWallpaperDataUrl);
  const settings = useWorkspaceStore((s) => s.settings);
  const toasts = useWorkspaceStore((s) => s.toasts);
  const dismissToast = useWorkspaceStore((s) => s.dismissToast);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const tickTimerSecond = useWorkspaceStore((s) => s.tickTimerSecond);
  const tickHydrationCheck = useWorkspaceStore((s) => s.tickHydrationCheck);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const { isZh } = useI18n();
  const [pageHidden, setPageHidden] = useState(false);

  // Sync offline procedural Web Audio soundscape engine with store state
  useSoundscapeEngine();

  // Keep <html lang> aligned with user language preference
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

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
            ? isZh
              ? `专注完成！已记录 ${result.focusCompletedMinutes ?? 0} 分钟，休息一下吧。`
              : `Focus complete! Logged ${result.focusCompletedMinutes ?? 0} min — take a break.`
            : isZh
              ? '休息结束，准备好开始新一轮专注了吗？'
              : 'Break finished — ready for your next focus round?';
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
  }, [tickTimerSecond, tickHydrationCheck, pushToast, isZh]);

  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const isCustomWallpaper = wallpaperId === 'custom' && Boolean(customWallpaperDataUrl);
  const ambientBgSrc = isCustomWallpaper ? (customWallpaperDataUrl as string) : preset.imagePath;

  const rootStyle: React.CSSProperties = {
    '--glass-blur': `${settings.glassBlurStrength}px`,
    '--scene-tint': preset.tintCss,
    '--scene-accent': preset.accentHex,
    '--scene-accent-soft': preset.accentSoftCss,
    '--scene-scrim': preset.scrimCss,
  } as React.CSSProperties;

  return (
    <Tooltip.Provider delayDuration={250}>
      <div
        data-glass-tone={settings.glassTone}
        data-reduce-motion={settings.reduceMotionOverride ? 'true' : 'false'}
        data-page-hidden={pageHidden ? 'true' : 'false'}
        className={cn(
          'relative flex h-dvh w-full overflow-hidden bg-[#0e141b] text-[var(--glass-text)]',
          settings.liquidRefractionEnabled && 'lg-refract-enabled'
        )}
        style={rootStyle}
      >
        <LiquidGlassDefs />

        {/* Full-bleed photographic canvas behind the entire workspace so the floating glass sidebar
            authentically refracts the active nature scenery without any mullions behind sub-views */}
        <div className="pointer-events-none absolute inset-0 z-backdrop overflow-hidden">
          <img
            src={ambientBgSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={cn(
              'h-full w-full object-cover object-center transition-[transform,opacity] duration-200 ease-out',
              activeRoute !== 'home' && 'scale-[1.06] blur-[14px]'
            )}
          />
          <div
            className={cn(
              'absolute inset-0',
              activeRoute === 'home'
                ? 'bg-black/14'
                : settings.glassTone === 'warm-mist'
                  ? 'bg-[#efe8dc]/58'
                  : settings.glassTone === 'obsidian'
                    ? 'bg-[#090d14]/72'
                    : 'bg-[#0d141e]/52'
            )}
          />
        </div>

        {/* Floating macOS Tahoe Liquid Glass Left Sidebar */}
        <div className="relative z-sidebar h-full shrink-0 py-3 pl-3">
          <WorkbenchSidebar />
        </div>

        {/* Main Workspace Stage — strictly to the right of the sidebar so NOTHING is ever overlapped or occluded */}
        <main className="relative z-desk flex min-w-0 flex-1 flex-col overflow-hidden">
          {activeRoute === 'home' ? (
            <DeskScene
              className="h-full w-full"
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

        {/* Transient Liquid Glass Toast Notifications (top-right below toolbar so desk props are never covered) */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed right-5 top-16 z-toast flex flex-col gap-2 pr-[env(safe-area-inset-right)]"
          >
            {toasts.map((toast) => (
              <LiquidGlassSurface
                key={toast.id}
                variant="elevated"
                refractionEdge={false}
                className="anim-glass-enter pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm shadow-lg"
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
                  aria-label="Dismiss notification"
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
