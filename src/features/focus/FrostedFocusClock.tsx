import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Circle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { formatDurationMMSS, toDateKey } from '../../lib/dateUtils';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { TimerPhase } from '../../types/workspace';
import { DialClock } from './DialClock';
import { FocusModeIcon } from './focusMeta';

const PHASE_OPTIONS: TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];

// Both layouts share the same timer state, task picker and controls.
function ClockSurface({ studio, children }: { studio: boolean; children: React.ReactNode }) {
  if (studio) return <div className="panel-clock">{children}</div>;
  return (
    <LiquidGlassSurface
      variant="frosted"
      refractionLens
      refractionEdge
      className="relative flex w-full flex-col items-center rounded-[32px] px-7 pb-6 pt-5 [@media(max-height:800px)]:pb-5 [@media(max-height:800px)]:pt-4"
    >
      {children}
    </LiquidGlassSurface>
  );
}

function DurationPicker() {
  const seconds = useWorkspaceStore((s) => s.timer.totalPhaseSeconds);
  const paused = useWorkspaceStore((s) => s.timer.remainingSeconds < s.timer.totalPhaseSeconds);
  const setMinutes = useWorkspaceStore((s) => s.setCountdownMinutes);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMinutes(Number(value));
    setOpen(false);
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setValue(String(seconds / 60));
      }}
    >
      <Dialog.Trigger className="duration-trigger" aria-label="设置本轮时长">
        <Timer />
        {seconds / 60} 分钟
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-modal bg-black/20 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-modal w-[min(330px,90vw)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/30 bg-neutral-900/90 p-5 text-sm text-white shadow-xl backdrop-blur-2xl">
          <Dialog.Title className="text-base font-semibold">本轮专注时长</Dialog.Title>
          <Dialog.Description className="mt-1 text-xs text-white/70">
            {paused ? '应用新时长会重新开始本轮计时。' : '仅用于本轮，不改变常用专注模式。'}
          </Dialog.Description>
          <form onSubmit={submit}>
            <label className="my-5 flex items-center justify-center gap-2">
              <input
                aria-label="专注分钟数"
                type="number"
                min={1}
                max={180}
                step={1}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onFocus={(e) => e.target.select()}
                className="w-24 rounded-xl bg-white/10 p-2 text-center text-3xl"
              />{' '}
              分钟
            </label>
            <div className="flex gap-2">
              {[15, 25, 45, 60].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setValue(String(n))}
                  aria-pressed={value === String(n)}
                  className="flex-1 rounded-xl bg-white/10 py-2 hover:bg-white/20 aria-pressed:bg-white/30"
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="mt-5 flex gap-3">
              <Dialog.Close type="button" className="flex-1 rounded-full bg-white/10 py-2">
                取消
              </Dialog.Close>
              <button
                type="submit"
                className="flex-1 rounded-full bg-white py-2 font-semibold text-neutral-900"
              >
                应用时长
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FrostedFocusClock({ studio = false }: { studio?: boolean }) {
  const { t } = useI18n();

  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const tasks = useWorkspaceStore((s) => s.tasks);

  const dials = useWorkspaceStore((s) => s.furniture.clockFace === 'dials');
  const toggleClockFace = useWorkspaceStore((s) => s.toggleClockFace);
  const toggleTimer = useWorkspaceStore((s) => s.toggleTimer);
  const resetTimer = useWorkspaceStore((s) => s.resetTimer);
  const skipTimerPhase = useWorkspaceStore((s) => s.skipTimerPhase);
  const setTimerMode = useWorkspaceStore((s) => s.setTimerMode);
  const setTimerPhase = useWorkspaceStore((s) => s.setTimerPhase);
  const setActiveFocusMode = useWorkspaceStore((s) => s.setActiveFocusMode);
  const bindTaskToTimer = useWorkspaceStore((s) => s.bindTaskToTimer);
  const toggleTaskComplete = useWorkspaceStore((s) => s.toggleTaskComplete);
  const addTask = useWorkspaceStore((s) => s.addTask);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const [quickTaskInput, setQuickTaskInput] = useState('');

  const modeMenuRef = useRef<HTMLDivElement>(null);
  const taskPickerRef = useRef<HTMLDivElement>(null);

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId) ?? focusModes[0];
  const accentColor = activeMode?.color || 'var(--scene-accent)';

  const activeTask = useMemo(
    () => tasks.find((task) => task.id === timer.activeTaskId && !task.completed) ?? null,
    [tasks, timer.activeTaskId]
  );

  const uncompletedTasks = useMemo(() => tasks.filter((task) => !task.completed), [tasks]);

  useEffect(() => {
    if (!modeMenuOpen && !taskPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (modeMenuOpen && modeMenuRef.current && !modeMenuRef.current.contains(target)) {
        setModeMenuOpen(false);
      }
      if (taskPickerOpen && taskPickerRef.current && !taskPickerRef.current.contains(target)) {
        setTaskPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModeMenuOpen(false);
        setTaskPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [modeMenuOpen, taskPickerOpen]);

  const isStopwatch = timer.mode === 'stopwatch';
  const displaySeconds = isStopwatch ? timer.elapsedSeconds : timer.remainingSeconds;
  const formattedTime = formatDurationMMSS(displaySeconds);

  const isPausedMidway = isStopwatch
    ? !timer.isRunning && timer.elapsedSeconds > 0
    : !timer.isRunning && timer.remainingSeconds < timer.totalPhaseSeconds;

  const progress = isStopwatch
    ? (timer.elapsedSeconds % 60) / 60
    : timer.totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, 1 - timer.remainingSeconds / timer.totalPhaseSeconds))
      : 0;

  const phaseShortLabel = isStopwatch
    ? t.focus.modeStopwatch
    : timer.phase === 'shortBreak'
      ? t.focus.phaseShortBreak
      : timer.phase === 'longBreak'
        ? t.focus.phaseLongBreak
        : t.focus.phaseFocus;

  const statusLine = (() => {
    if (isStopwatch) {
      if (timer.isRunning) return '正计时中';
      if (isPausedMidway) return '已暂停 · 正计时';
      return '准备正计时';
    }
    if (timer.isRunning) {
      return timer.phase === 'shortBreak'
        ? '短休中'
        : timer.phase === 'longBreak'
          ? '长休中'
          : '专注中';
    }
    if (isPausedMidway) {
      return `已暂停 · ${phaseShortLabel}`;
    }
    return timer.phase === 'shortBreak'
      ? '准备短休'
      : timer.phase === 'longBreak'
        ? '准备长休'
        : '准备专注';
  })();

  const primaryButtonLabel = (() => {
    if (timer.isRunning) return t.focus.pause;
    if (isStopwatch) return isPausedMidway ? t.focus.resumeStopwatch : t.focus.startStopwatch;
    if (timer.phase === 'shortBreak') {
      return isPausedMidway ? t.focus.resumeShortBreak : t.focus.startShortBreak;
    }
    if (timer.phase === 'longBreak') {
      return isPausedMidway ? t.focus.resumeLongBreak : t.focus.startLongBreak;
    }
    return isPausedMidway ? t.focus.resume : t.focus.start;
  })();

  const currentRound = timer.completedRounds + 1;
  const hideSecondary = timer.isRunning;

  const handleSelectMode = (modeId: string) => {
    setModeMenuOpen(false);
    if (modeId === timer.activeFocusModeId) {
      // Bug fix: re-selecting the active mode keeps timer intact
      return;
    }
    setActiveFocusMode(modeId);
    const chosen = focusModes.find((m) => m.id === modeId);
    if (chosen) {
      pushToast(`已切换至「${chosen.nameZh}」`, 'info');
    }
  };

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTaskInput.trim();
    if (!title) return;
    const id = addTask({ title, dueDate: toDateKey(new Date()) });
    bindTaskToTimer(id);
    setQuickTaskInput('');
    setTaskPickerOpen(false);
    pushToast(`已添加并关联「${title}」`, 'success');
  };

  const phaseTabLabel = (phase: TimerPhase) =>
    phase === 'focus'
      ? t.focus.phaseFocus
      : phase === 'shortBreak'
        ? t.focus.phaseShortBreak
        : t.focus.phaseLongBreak;

  return (
    <section
      aria-label="中央专注时钟"
      className={
        studio
          ? 'panel-content'
          : 'z-clock flex w-full max-w-[404px] flex-col items-center px-3 select-none'
      }
    >
      <ClockSurface studio={studio}>
        {/* Row 1 (Fixed h-8): Inline Focus Mode Dropdown + Quiet Phase Tabs */}
        <div
          inert={hideSecondary}
          className={cn(
            'clock-phases flex h-8 w-full items-center justify-between gap-2 transition-opacity duration-200 ease-out',
            hideSecondary && 'pointer-events-none opacity-0'
          )}
        >
          {/* Focus Mode selector dropdown */}
          <div ref={modeMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={modeMenuOpen}
              aria-haspopup="menu"
              onClick={() => setModeMenuOpen((prev) => !prev)}
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-white/10 hover:text-white"
            >
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
              />
              <span className="max-w-[84px] truncate">{activeMode?.nameZh}</span>
              <ChevronDown
                className={cn(
                  'size-3 opacity-75 transition-transform duration-150',
                  modeMenuOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>

            {modeMenuOpen && (
              <LiquidGlassSurface
                variant="elevated"
                role="menu"
                aria-label={t.focus.modesTitle}
                className="anim-glass-enter absolute left-0 top-full z-popover mt-2 w-48 rounded-2xl p-1.5"
              >
                {focusModes.map((mode) => {
                  const selected = mode.id === activeMode?.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectMode(mode.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors duration-150',
                        selected
                          ? 'bg-white/16 font-medium text-white'
                          : 'text-[var(--glass-text-secondary)] hover:bg-white/10 hover:text-white'
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span style={{ color: mode.color }}>
                          <FocusModeIcon iconKey={mode.icon} className="size-3.5 shrink-0" />
                        </span>
                        <span className="truncate">{mode.nameZh}</span>
                      </span>
                      {selected && <Check className="size-3.5 shrink-0 text-emerald-400" />}
                    </button>
                  );
                })}
                <div className="my-1 h-px bg-[var(--glass-divider)]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setModeMenuOpen(false);
                    setActiveRoute('focus');
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] text-[var(--glass-text-muted)] transition-colors duration-150 hover:bg-white/10 hover:text-white"
                >
                  <Settings2 className="size-3" aria-hidden="true" />
                  <span>自定义专注模式…</span>
                </button>
              </LiquidGlassSurface>
            )}
          </div>

          {/* Quiet text phase tabs */}
          <div className="flex items-center gap-0.5" role="group" aria-label="计时阶段切换">
            {PHASE_OPTIONS.map((phase) => {
              const active = !isStopwatch && timer.phase === phase;
              return (
                <button
                  key={phase}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTimerPhase(phase)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors duration-150',
                    active
                      ? 'bg-white/16 text-white'
                      : 'text-[var(--glass-text-muted)] hover:text-white'
                  )}
                >
                  {phaseTabLabel(phase)}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={isStopwatch}
              aria-label="切换正计时"
              title="正计时"
              onClick={() => setTimerMode(isStopwatch ? 'pomodoro' : 'stopwatch')}
              className={cn(
                'ml-0.5 inline-flex size-6 items-center justify-center rounded-full transition-colors duration-150',
                isStopwatch
                  ? 'bg-white/16 text-white'
                  : 'text-[var(--glass-text-muted)] hover:text-white'
              )}
            >
              <Timer className="size-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2 (Fixed h-9): Prominent Active Task Row with 1-Click Complete + Popover Switcher */}
        <div ref={taskPickerRef} className="clock-task relative mt-3 flex h-9 w-full items-center">
          <div className="flex h-full w-full items-center gap-1.5 rounded-xl bg-white/[0.06] px-2 transition-colors duration-150 hover:bg-white/[0.09]">
            <button
              type="button"
              aria-label={activeTask ? `完成任务：${activeTask.title}` : '新增或关联任务'}
              onClick={() => {
                if (!activeTask) {
                  setTaskPickerOpen(true);
                  return;
                }
                toggleTaskComplete(activeTask.id);
                pushToast(`已完成「${activeTask.title}」`, 'success');
              }}
              className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] transition-colors duration-150 hover:text-emerald-400"
            >
              {activeTask ? (
                <Circle className="size-3.5" aria-hidden="true" />
              ) : (
                <Plus className="size-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-expanded={taskPickerOpen}
              aria-haspopup="dialog"
              onClick={() => setTaskPickerOpen((prev) => !prev)}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-xs"
            >
              <span
                className={cn(
                  'truncate font-medium',
                  activeTask ? 'text-[var(--glass-text)]' : 'text-[var(--glass-text-muted)]'
                )}
              >
                {activeTask ? activeTask.title : studio ? '添加本轮任务' : t.focus.noTask}
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                {activeTask && (
                  <span className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                    {activeTask.completedPomodoros}/{activeTask.estimatedPomodoros}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    'size-3.5 text-[var(--glass-text-muted)] transition-transform duration-150',
                    taskPickerOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </span>
            </button>
          </div>

          {taskPickerOpen && (
            <LiquidGlassSurface
              variant="elevated"
              role="dialog"
              aria-label={t.focus.pickTask}
              className="anim-glass-enter absolute left-0 top-full z-popover mt-2 w-full rounded-2xl p-2.5"
            >
              <form onSubmit={handleQuickAddTask} className="mb-2 flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={quickTaskInput}
                  onChange={(e) => setQuickTaskInput(e.target.value)}
                  placeholder="输入待办，回车添加并专注…"
                  className="h-8 min-w-0 flex-1 rounded-xl border border-[var(--glass-border-subtle)] bg-white/[0.06] px-2.5 text-xs text-white placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
                />
              </form>

              <div className="mb-1 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">待办任务</span>
                {activeTask && (
                  <button
                    type="button"
                    onClick={() => {
                      bindTaskToTimer(null);
                      setTaskPickerOpen(false);
                    }}
                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] text-[var(--glass-text-muted)] hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-3" aria-hidden="true" />
                    <span>取消关联</span>
                  </button>
                )}
              </div>

              {uncompletedTasks.length === 0 ? (
                <div className="px-2 py-3 text-center text-xs text-[var(--glass-text-muted)]">
                  暂无未完成任务，上方直接输入回车即可添加。
                </div>
              ) : (
                <ul className="glass-scroll max-h-48 space-y-0.5 overflow-y-auto">
                  {uncompletedTasks.map((task) => {
                    const isBound = task.id === timer.activeTaskId;
                    return (
                      <li key={task.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`完成任务：${task.title}`}
                          onClick={() => {
                            toggleTaskComplete(task.id);
                            pushToast(`已完成「${task.title}」`, 'success');
                          }}
                          className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] hover:bg-white/10 hover:text-emerald-400"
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
                            'flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition-colors duration-150',
                            isBound
                              ? 'bg-white/14 font-medium text-white'
                              : 'text-[var(--glass-text-secondary)] hover:bg-white/10 hover:text-white'
                          )}
                        >
                          <span className="truncate">{task.title}</span>
                          <span className="font-numeric flex shrink-0 items-center gap-1 text-[11px] text-[var(--glass-text-muted)]">
                            {task.completedPomodoros}/{task.estimatedPomodoros}
                            {isBound && <Check className="size-3 text-emerald-400" />}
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

        {/* Row 3: Statement Tabular-Nums Countdown + Status Line + Hairline Progress Bar */}
        <div className="clock-display mt-5 flex w-full flex-col items-center [@media(max-height:800px)]:mt-4">
          <div
            role="timer"
            aria-live="off"
            aria-label={`${statusLine} ${formattedTime}`}
            className="font-numeric text-[70px] font-light leading-none tracking-[-0.035em] text-[var(--glass-text)] [@media(max-height:800px)]:text-[60px]"
            style={
              studio
                ? { fontSize: `min(23cqw, ${140 / formattedTime.length}cqw)` }
                : { textShadow: '0 6px 28px rgba(0,0,0,0.34)' }
            }
          >
            {studio ? (
              <button
                type="button"
                className="clock-face"
                onClick={toggleClockFace}
                aria-label={dials ? '切换数字时钟' : '切换指针时钟'}
              >
                {dials ? <DialClock time={formattedTime} /> : formattedTime}
                <span className="clock-face-hint" aria-hidden="true">
                  {dials ? '数字表盘' : '指针表盘'}
                </span>
              </button>
            ) : (
              formattedTime
            )}
          </div>

          <div className="clock-status mt-3 flex items-center gap-2 text-xs font-medium text-[var(--glass-text-secondary)]">
            <span
              className={cn('size-1.5 rounded-full', timer.isRunning && 'opacity-100')}
              style={{ backgroundColor: timer.isRunning ? accentColor : 'rgba(255,255,255,0.45)' }}
              aria-hidden="true"
            />
            <span>{statusLine}</span>
            {!isStopwatch && (
              <>
                <span className="opacity-40">·</span>
                <span className="font-numeric text-[var(--glass-text-muted)]">
                  {t.focus.roundLabel.replace('{n}', String(currentRound))}
                </span>
              </>
            )}
          </div>

          {/* Minimal 2px hairline progress track */}
          <div
            className="clock-progress mt-4 h-[2px] w-full overflow-hidden rounded-full bg-white/12"
            aria-hidden="true"
          >
            <div
              className="h-full origin-left rounded-full transition-transform duration-200 ease-out"
              style={{
                backgroundColor: accentColor,
                transform: `scaleX(${progress})`,
              }}
            />
          </div>
        </div>

        {studio && !timer.isRunning && !isStopwatch && timer.phase === 'focus' && <DurationPicker />}

        {/* Row 4 (Fixed h-11): Primary CTA locked dead-center; Reset & Skip fade via opacity */}
        <div className="clock-actions mt-5 flex h-11 w-full items-center justify-center gap-4 [@media(max-height:800px)]:mt-4">
          <button
            type="button"
            aria-label={t.focus.reset}
            title={t.focus.reset}
            disabled={hideSecondary}
            onClick={resetTimer}
            className={cn(
              'lg-interactive inline-flex size-10 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-[var(--glass-text-secondary)] hover:text-white',
              hideSecondary && 'pointer-events-none opacity-0'
            )}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-primary
            onClick={toggleTimer}
            aria-label={primaryButtonLabel}
            className="inline-flex h-11 w-[152px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#f4f6f9] text-sm font-semibold text-[#11151b] shadow-[0_10px_28px_-10px_rgba(0,0,0,0.55)] transition-[transform,background-color,opacity] duration-150 ease-out hover:-translate-y-[2px] hover:bg-white active:scale-[0.98]"
          >
            {timer.isRunning ? (
              <>
                <Pause className="size-4 fill-current" aria-hidden="true" />
                <span>{primaryButtonLabel}</span>
              </>
            ) : (
              <>
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                <span>{primaryButtonLabel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label={t.focus.skip}
            title={isStopwatch ? '正计时没有下一阶段' : t.focus.skip}
            disabled={hideSecondary || isStopwatch}
            onClick={skipTimerPhase}
            className={cn(
              'lg-interactive inline-flex size-10 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-[var(--glass-text-secondary)] hover:text-white',
              hideSecondary && 'pointer-events-none opacity-0'
            )}
          >
            <SkipForward className="size-4" aria-hidden="true" />
          </button>
        </div>
      </ClockSurface>
    </section>
  );
}
