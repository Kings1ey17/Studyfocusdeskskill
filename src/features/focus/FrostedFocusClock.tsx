import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Circle,
  Droplets,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';
import { formatDurationMMSS } from '../../lib/dateUtils';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { TimerPhase } from '../../types/workspace';
import { FocusModeIcon } from './focusMeta';

const PHASE_OPTIONS: TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];

/**
 * Centerpiece Apple macOS 26 Tahoe Liquid Glass focus timer.
 * Eliminates nested box-in-box clutter: unclipped single-line Focus Mode capsule above,
 * luminous crystalline frosted glass lens with statement tabular-nums typography & perimeter
 * progress bar in the center, and a whisper-light active task pill beneath.
 */
export function FrostedFocusClock() {
  const { t, isZh } = useI18n();
  const arcGradId = useId().replace(/:/g, '');

  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const tasks = useWorkspaceStore((s) => s.tasks);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const settings = useWorkspaceStore((s) => s.settings);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);

  const toggleTimer = useWorkspaceStore((s) => s.toggleTimer);
  const resetTimer = useWorkspaceStore((s) => s.resetTimer);
  const skipTimerPhase = useWorkspaceStore((s) => s.skipTimerPhase);
  const setTimerMode = useWorkspaceStore((s) => s.setTimerMode);
  const setTimerPhase = useWorkspaceStore((s) => s.setTimerPhase);
  const setActiveFocusMode = useWorkspaceStore((s) => s.setActiveFocusMode);
  const bindTaskToTimer = useWorkspaceStore((s) => s.bindTaskToTimer);
  const toggleTaskComplete = useWorkspaceStore((s) => s.toggleTaskComplete);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const drinkWater = useWorkspaceStore((s) => s.drinkWater);
  const resetEyeBreak = useWorkspaceStore((s) => s.resetEyeBreak);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const pickerContainerRef = useRef<HTMLDivElement>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement>(null);

  const activeMode =
    focusModes.find((m) => m.id === timer.activeFocusModeId) ?? focusModes[0];
  const accentColor = activeMode?.color || 'var(--scene-accent)';
  const isWarmMist = settings.glassTone === 'warm-mist';

  const activeTask = useMemo(
    () => tasks.find((task) => task.id === timer.activeTaskId && !task.completed) ?? null,
    [tasks, timer.activeTaskId]
  );

  const uncompletedTasks = useMemo(
    () => tasks.filter((task) => !task.completed),
    [tasks]
  );

  useEffect(() => {
    if (!taskPickerOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        pickerContainerRef.current &&
        !pickerContainerRef.current.contains(e.target as Node)
      ) {
        setTaskPickerOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTaskPickerOpen(false);
        pickerTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [taskPickerOpen]);

  const isStopwatch = timer.mode === 'stopwatch';
  const displaySeconds = isStopwatch ? timer.elapsedSeconds : timer.remainingSeconds;
  const formattedTime = formatDurationMMSS(displaySeconds);

  const progress = isStopwatch
    ? (timer.elapsedSeconds % 60) / 60
    : timer.totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, 1 - timer.remainingSeconds / timer.totalPhaseSeconds))
      : 0;

  const phaseLabel = isStopwatch
    ? t.focus.modeStopwatch
    : timer.phase === 'shortBreak'
      ? t.focus.phaseShortBreak
      : timer.phase === 'longBreak'
        ? t.focus.phaseLongBreak
        : t.focus.phaseFocus;

  const currentRound = timer.completedRounds + 1;
  const roundsTarget = activeMode?.roundsBeforeLongBreak ?? 4;
  const completedInCycle = timer.completedRounds % roundsTarget;

  const hydrationExtensionOn = Boolean(enabledExtensions['hydration-guard']);
  const showHydrationCue =
    hydrationExtensionOn &&
    hydration.enabled &&
    hydration.reminderDue &&
    activeMode?.hydrationAlertMode !== 'paused';
  const showEyeCue =
    hydrationExtensionOn &&
    hydration.eyeCare202020Enabled &&
    hydration.eyeBreakDue &&
    activeMode?.hydrationAlertMode !== 'paused';

  const handleDrinkQuick = () => {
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

  const handleEyeBreakDone = () => {
    resetEyeBreak();
    pushToast(t.desk.eyeBreakDone, 'info');
  };

  const handleSelectMode = (modeId: string) => {
    setActiveFocusMode(modeId);
    const chosen = focusModes.find((m) => m.id === modeId);
    if (chosen) {
      pushToast(
        isZh ? `已切换至「${chosen.nameZh}」` : `Switched to "${chosen.nameEn}"`,
        'info'
      );
    }
  };

  const phaseTabLabel = (phase: TimerPhase) =>
    phase === 'focus'
      ? t.focus.phaseFocus
      : phase === 'shortBreak'
        ? t.focus.phaseShortBreak
        : t.focus.phaseLongBreak;

  // Perimeter squircle progress geometry (clean single continuous outline around the hero glass card)
  const rectW = 396;
  const rectH = 264;
  const rectR = 36;
  const perimeter = 2 * (rectW - 2 * rectR + rectH - 2 * rectR) + 2 * Math.PI * rectR;
  const dashOffset = perimeter * (1 - progress);

  return (
    <section
      aria-label={isZh ? '中央专注时钟' : 'Focus Clock'}
      className="z-clock flex w-full max-w-[540px] flex-col items-center gap-3.5 px-3 select-none"
    >
      {/* 1. Unclipped Apple-style Liquid Glass Focus Mode Capsule */}
      <LiquidGlassSurface
        variant="clear"
        refractionEdge
        className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full p-1.5"
      >
        <div
          role="tablist"
          aria-label={t.focus.modesTitle}
          className="flex flex-wrap items-center justify-center gap-0.5"
        >
          {focusModes.map((mode) => {
            const isActive = mode.id === activeMode?.id;
            const label = isZh ? mode.nameZh : mode.nameEn;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectMode(mode.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-[transform,background-color,color,box-shadow] duration-150 ease-out active:scale-[0.97]',
                  isActive
                    ? isWarmMist
                      ? 'bg-white/90 text-stone-900 shadow-xs'
                      : 'bg-white/22 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                )}
              >
                <span
                  className="inline-flex items-center justify-center"
                  style={{ color: isActive ? mode.color : undefined }}
                >
                  <FocusModeIcon iconKey={mode.icon} className="size-3.5 shrink-0" />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="mx-0.5 h-4 w-px shrink-0 bg-[var(--glass-divider)]"
        />

        <button
          type="button"
          aria-label={t.focus.modesTitle}
          title={t.focus.modesTitle}
          onClick={() => setActiveRoute('focus')}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.95]"
        >
          <Settings2 className="size-3.5" aria-hidden="true" />
        </button>
      </LiquidGlassSurface>

      {/* 2. Crystalline Frosted Liquid Glass Hero Focus Lens (Zero box-inside-box clutter) */}
      <LiquidGlassSurface
        variant="frosted"
        refractionLens
        refractionEdge
        className="relative flex w-full max-w-[396px] flex-col items-center rounded-[36px] px-7 pb-6 pt-5"
      >
        {/* Subtle perimeter progress track hugging the frosted glass silhouette */}
        <svg
          viewBox={`0 0 ${rectW} ${rectH}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
              <stop offset="55%" stopColor={accentColor} />
              <stop offset="100%" stopColor="rgba(255,255,255,0.75)" />
            </linearGradient>
          </defs>
          {progress > 0.002 && (
            <rect
              x="2"
              y="2"
              width={rectW - 4}
              height={rectH - 4}
              rx={rectR - 1}
              fill="none"
              stroke={`url(#${arcGradId})`}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={perimeter}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-200 ease-out"
            />
          )}
        </svg>

        {/* Top weightless phase switcher */}
        <div
          role="group"
          aria-label={isZh ? '计时阶段切换' : 'Timer phase selector'}
          className="flex items-center gap-0.5 rounded-full bg-black/14 p-1 backdrop-blur-sm"
        >
          {PHASE_OPTIONS.map((phase) => {
            const active = !isStopwatch && timer.phase === phase;
            return (
              <button
                key={phase}
                type="button"
                aria-pressed={active}
                onClick={() => setTimerPhase(phase)}
                className={cn(
                  'rounded-full px-3 py-1 text-[11px] font-medium whitespace-nowrap transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97]',
                  active
                    ? isWarmMist
                      ? 'bg-white/90 text-stone-900 shadow-xs'
                      : 'bg-white/22 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]'
                    : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
                )}
              >
                {phaseTabLabel(phase)}
              </button>
            );
          })}

          <span className="mx-0.5 h-3 w-px bg-white/15" aria-hidden="true" />

          <button
            type="button"
            aria-pressed={isStopwatch}
            onClick={() => setTimerMode(isStopwatch ? 'pomodoro' : 'stopwatch')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97]',
              isStopwatch
                ? isWarmMist
                  ? 'bg-white/90 text-stone-900 shadow-xs'
                  : 'bg-white/22 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]'
                : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
            )}
          >
            <Timer className="size-3" aria-hidden="true" />
            <span>{t.focus.modeStopwatch}</span>
          </button>
        </div>

        {/* Statement-scale SF-style tabular-nums countdown */}
        <div className="mt-4 flex flex-col items-center">
          <div
            role="timer"
            aria-live="off"
            aria-label={`${phaseLabel} ${formattedTime}`}
            className="font-numeric text-[68px] font-light leading-none tracking-[-0.03em] text-[var(--glass-text)]"
            style={{
              textShadow: isWarmMist
                ? '0 1px 10px rgba(255,255,255,0.45)'
                : '0 4px 24px rgba(0,0,0,0.28)',
            }}
          >
            {formattedTime}
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-[11px] font-medium text-[var(--glass-text-secondary)]">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span>{phaseLabel}</span>
            <span className="opacity-45">·</span>
            <span className="font-numeric">
              {t.focus.roundLabel.replace('{n}', String(currentRound))}
            </span>
            <span className="ml-0.5 flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: Math.min(roundsTarget, 6) }).map((_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'size-1.5 rounded-full transition-opacity duration-150',
                    idx < completedInCycle ? 'opacity-100' : 'bg-white/22 opacity-60'
                  )}
                  style={idx < completedInCycle ? { backgroundColor: accentColor } : undefined}
                />
              ))}
            </span>
          </div>
        </div>

        {/* Primary Play/Pause + Reset + Skip Controls */}
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            aria-label={t.focus.reset}
            title={t.focus.reset}
            onClick={resetTimer}
            className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.95]"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleTimer}
            aria-label={timer.isRunning ? t.focus.pause : t.focus.start}
            className={cn(
              'inline-flex h-11 min-w-[144px] items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-lg transition-[transform,opacity,background-color] duration-150 ease-out active:scale-[0.97]',
              isWarmMist
                ? 'bg-stone-900 text-white hover:bg-stone-800'
                : 'bg-white/92 text-slate-900 hover:bg-white'
            )}
          >
            {timer.isRunning ? (
              <>
                <Pause className="size-4 fill-current" aria-hidden="true" />
                <span>{t.focus.pause}</span>
              </>
            ) : (
              <>
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                  aria-hidden="true"
                />
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                <span>{t.focus.start}</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label={t.focus.skip}
            title={t.focus.skip}
            onClick={skipTimerPhase}
            className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.95]"
          >
            <SkipForward className="size-4" aria-hidden="true" />
          </button>
        </div>
      </LiquidGlassSurface>

      {/* 3. Active Bound Task Whisper Pill + Quick Picker */}
      <div ref={pickerContainerRef} className="relative flex w-full max-w-[396px] justify-center">
        <button
          ref={pickerTriggerRef}
          type="button"
          aria-expanded={taskPickerOpen}
          aria-haspopup="dialog"
          onClick={() => setTaskPickerOpen((prev) => !prev)}
          className={cn(
            'lg-surface lg-clear lg-interactive flex max-w-full items-center gap-2.5 rounded-full px-4 py-2 text-left text-xs'
          )}
        >
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: activeTask ? accentColor : 'var(--glass-text-muted)' }}
            aria-hidden="true"
          />
          <span className="truncate font-medium text-[var(--glass-text)]">
            {activeTask ? activeTask.title : t.focus.noTask}
          </span>
          {activeTask && (
            <span className="font-numeric shrink-0 text-[11px] text-[var(--glass-text-secondary)]">
              {activeTask.completedPomodoros}/{activeTask.estimatedPomodoros}
            </span>
          )}
          <ChevronDown
            className={cn(
              'size-3.5 shrink-0 text-[var(--glass-text-muted)] transition-transform duration-150 ease-out',
              taskPickerOpen && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </button>

        {taskPickerOpen && (
          <LiquidGlassSurface
            variant="elevated"
            role="dialog"
            aria-label={t.focus.pickTask}
            className="anim-glass-enter absolute top-full z-popover mt-2 w-full rounded-2xl p-2"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                {t.focus.pickTask}
              </span>
              {activeTask && (
                <button
                  type="button"
                  onClick={() => {
                    bindTaskToTimer(null);
                    setTaskPickerOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] text-[var(--glass-text-muted)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
                >
                  <X className="size-3" aria-hidden="true" />
                  <span>{isZh ? '取消关联' : 'Unlink'}</span>
                </button>
              )}
            </div>

            {uncompletedTasks.length === 0 ? (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-[var(--glass-text-muted)]">{t.calendar.noTasks}</p>
                <button
                  type="button"
                  onClick={() => {
                    setTaskPickerOpen(false);
                    setActiveRoute('calendar');
                  }}
                  className="mt-2 rounded-lg bg-[var(--glass-surface-hover)] px-3 py-1 text-xs font-medium text-[var(--glass-text)] hover:bg-[var(--glass-surface-active)]"
                >
                  {t.nav.calendar}
                </button>
              </div>
            ) : (
              <ul className="glass-scroll max-h-52 space-y-1 overflow-y-auto p-0.5">
                {uncompletedTasks.map((task) => {
                  const isBound = task.id === timer.activeTaskId;
                  return (
                    <li key={task.id} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={isZh ? `完成任务：${task.title}` : `Complete: ${task.title}`}
                        onClick={() => {
                          toggleTaskComplete(task.id);
                          pushToast(
                            isZh ? `已完成「${task.title}」` : `Completed "${task.title}"`,
                            'success'
                          );
                        }}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-emerald-400"
                      >
                        <Circle className="size-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          bindTaskToTimer(task.id);
                          setTaskPickerOpen(false);
                        }}
                        className={cn(
                          'flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors duration-150',
                          isBound
                            ? 'bg-[var(--glass-surface-active)] font-medium text-[var(--glass-text)]'
                            : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                        )}
                      >
                        <span className="truncate">{task.title}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                            {task.completedPomodoros}/{task.estimatedPomodoros}
                          </span>
                          {isBound && (
                            <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </LiquidGlassSurface>
        )}
      </div>

      {/* 4. Subtle Hydration & Eye-Care Whisper Cues */}
      {(showHydrationCue || showEyeCue) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {showHydrationCue && (
            <button
              type="button"
              onClick={handleDrinkQuick}
              className="lg-surface lg-clear lg-interactive anim-glass-enter inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--glass-text)]"
            >
              <Droplets className="size-3.5 text-sky-300" aria-hidden="true" />
              <span>{t.desk.reminderDueTitle}</span>
              <span className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                {hydration.todayCups}/{hydration.dailyGoalCups}
              </span>
            </button>
          )}

          {showEyeCue && (
            <button
              type="button"
              onClick={handleEyeBreakDone}
              className="lg-surface lg-clear lg-interactive anim-glass-enter inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--glass-text)]"
            >
              <Eye className="size-3.5 text-emerald-300" aria-hidden="true" />
              <span>{t.desk.eyeBreakTitle}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
