import { useEffect, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { playWaterDropletChime } from '../../lib/chime';
import { cn } from '../../lib/cn';

/**
 * Interactive anchor over the Blender 3D ceramic mug.
 * Anchors the sip counter (+1 · X/Y), hydration whisper pill, and delicate rim vapor
 * right beside the mug opening instead of floating high near the window sill.
 */
export function WaterCup() {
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
    <div className="studio-cup relative size-full">
      {/* Subtle rim vapor / warm glow cue directly over the ceramic mug opening */}
      {guardEnabled && (
        <div
          className={cn(
            'pointer-events-none absolute -top-2 left-1/2 flex -translate-x-1/2 gap-1.5 transition-opacity duration-300',
            reminderActive ? 'opacity-90' : 'opacity-30'
          )}
          aria-hidden="true"
        >
          <span className="anim-steam h-4 w-1.5 rounded-full bg-white/55 blur-[2px]" />
          <span
            className="anim-steam h-5 w-2 rounded-full bg-white/40 blur-[2.5px]"
            style={{ animationDelay: '0.9s' }}
          />
        </div>
      )}

      {/* Feedback & whisper pills anchored right above the mug rim */}
      {sipFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="anim-local-badge lg-surface lg-elevated font-numeric pointer-events-none absolute -top-3 left-1/2 z-popover -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-200"
        >
          {sipFeedback}
        </div>
      )}

      {reminderActive && !sipFeedback && (
        <div
          role="status"
          className="lg-surface lg-clear anim-glass-enter pointer-events-none absolute -top-3 left-1/2 z-popover flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[var(--glass-text)]"
        >
          <Droplets className="size-3 text-sky-300" aria-hidden="true" />
          <span>喝口水</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleDrink}
        aria-label={`桌面陶瓷杯，今日已饮水 ${hydration.todayCups}/${hydration.dailyGoalCups} 杯，点击记录一杯`}
        className={cn('studio-target group size-full', sipping && 'anim-cup-sip')}
      >
        {!sipFeedback && !reminderActive && (
          <span aria-hidden="true" className="target-tip">
            记录喝水 · {hydration.todayCups}/{hydration.dailyGoalCups}
          </span>
        )}
      </button>
    </div>
  );
}
