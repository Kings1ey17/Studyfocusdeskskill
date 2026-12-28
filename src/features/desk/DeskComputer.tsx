import { useEffect, useState } from 'react';
import type { ComputerStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { formatClockParts, formatDurationMMSS } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';

export interface DeskComputerProps {
  isLampOn?: boolean;
  className?: string;
}

function formatFinishHHMM(nowMs: number, remainingSeconds: number, use24Hour: boolean): string {
  const end = new Date(nowMs + Math.max(0, remainingSeconds) * 1000);
  const parts = formatClockParts(end, undefined, use24Hour);
  return `${parts.hours}:${parts.minutes}${!use24Hour && parts.period ? ` ${parts.period}` : ''}`;
}

/**
 * Photorealistic architectural display workstation inspired by reference Photos 3–6:
 * - Sleek brushed-silver & matte-black floating linear studio light bar (Photo 3)
 * - Ultra-thin anodized display bezel + aluminum riser shelf
 * - Live OLED clock, accurate focus/break status & estimated finish time
 * - Real Hasselblad 75% mechanical keyboard & raytraced satin-silver mouse in front plane
 */
export function DeskComputer({ isLampOn = true, className }: DeskComputerProps) {
  const computerStyle = useWorkspaceStore((s) => s.furniture.computerStyle);
  const clock24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);

  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId) ?? focusModes[0];
  const parts = formatClockParts(now, undefined, clock24Hour);
  const dateLine = `${now.getMonth() + 1}月${now.getDate()}日 周${['日', '一', '二', '三', '四', '五', '六'][now.getDay()]}`;
  const modeLabel = activeMode?.nameZh ?? '专注模式';
  const accentColor = activeMode?.color ?? '#d9913b';

  const isStopwatch = timer.mode === 'stopwatch';
  const isPausedMidway = isStopwatch
    ? !timer.isRunning && timer.elapsedSeconds > 0
    : !timer.isRunning && timer.remainingSeconds < timer.totalPhaseSeconds;

  const statusTag = (() => {
    if (isStopwatch) {
      if (timer.isRunning) return '计时中';
      if (isPausedMidway) return '已暂停';
      return '待机';
    }
    if (timer.isRunning) {
      return timer.phase === 'shortBreak'
        ? '短休中'
        : timer.phase === 'longBreak'
          ? '长休中'
          : '专注中';
    }
    if (isPausedMidway) return '已暂停';
    return '待机';
  })();

  const finishLine = (() => {
    if (isStopwatch) {
      return `已计时 ${formatDurationMMSS(timer.elapsedSeconds)}`;
    }
    const hhmm = formatFinishHHMM(now.getTime(), timer.remainingSeconds, clock24Hour);
    return timer.isRunning ? `预计 ${hhmm} 结束` : `预计 ${hhmm} 完成`;
  })();

  const screenContent = (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[4px] bg-[#080a0e] px-3.5 py-2 text-white">
      {/* Subtle OLED panel depth & cool architectural window glass reflection */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 64% 8%, rgba(168,192,224,0.12) 0%, transparent 56%), linear-gradient(124deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 28%, transparent 31%)',
        }}
      />

      {/* Top status bar */}
      <div className="relative flex items-center justify-between gap-2 text-[9px] text-slate-200/90">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          <span className="truncate font-medium">{modeLabel}</span>
        </span>
        <span
          className={cn(
            'font-numeric shrink-0 text-[9px] font-medium',
            timer.isRunning ? 'text-emerald-300' : 'text-slate-300/85'
          )}
        >
          {statusTag}
        </span>
      </div>

      {/* Live local time HH:MM:SS */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="font-numeric flex items-baseline gap-0.5">
          <span className="text-[26px] font-light leading-none tracking-[-0.025em] text-white [@media(max-height:800px)]:text-[22px]">
            {parts.hours}:{parts.minutes}
          </span>
          <span className="text-[10.5px] font-normal text-slate-300/85">:{parts.seconds}</span>
          {!clock24Hour && parts.period && (
            <span className="ml-0.5 text-[8.5px] font-medium text-slate-300">{parts.period}</span>
          )}
        </div>
        <span className="font-numeric mt-0.5 text-[9px] text-slate-300/80">{dateLine}</span>
      </div>

      {/* Bottom estimated finish readout */}
      <div className="relative flex items-center justify-center border-t border-white/10 pt-1">
        <span className="font-numeric text-[8.5px] font-medium tracking-wide text-slate-200/90">
          {finishLine}
        </span>
      </div>
    </div>
  );

  return (
    <button
      type="button"
      onClick={() => setActiveRoute('focus')}
      aria-label={`桌面电脑，当前时间 ${parts.hours}:${parts.minutes}:${parts.seconds}，${statusTag}，${finishLine}，点击管理专注模式`}
      className={cn(
        'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
        className
      )}
    >
      {/* Back-Mid plane display & brushed aluminum floating overhead lightbar breaking window sill naturally */}
      <div className="relative -mt-6 [@media(max-height:800px)]:-mt-3">
        <ComputerChassis
          styleVariant={computerStyle}
          screen={screenContent}
          accentColor={accentColor}
          isLampOn={isLampOn}
        />
      </div>

      {/* Front plane: Hasselblad 75% mechanical keyboard & raytraced satin-silver mouse flush on wool-felt mat */}
      <div
        className="pointer-events-none relative z-30 mt-5 flex items-end gap-4 [@media(max-height:800px)]:mt-3.5 [@media(max-height:800px)]:gap-3"
        aria-hidden="true"
      >
        <div className="relative flex flex-col items-center">
          <img
            src="/props/keyboard_mech.png"
            alt=""
            draggable={false}
            className="h-[46px] w-[184px] select-none object-contain object-bottom [@media(max-height:800px)]:h-[38px] [@media(max-height:800px)]:w-[152px]"
            style={{ filter: 'contrast(1.04) brightness(1.02)' }}
          />
          <div
            className="-mt-1.5 h-2 w-[94%] rounded-full blur-[1px]"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(4, 6, 10, 0.85) 0%, rgba(4, 6, 10, 0.35) 65%, transparent 90%)',
            }}
          />
        </div>

        <div className="relative flex flex-col items-center">
          <img
            src="/props/mouse_silver.png"
            alt=""
            draggable={false}
            className="h-[34px] w-[42px] select-none object-contain object-bottom [@media(max-height:800px)]:h-[28px] [@media(max-height:800px)]:w-[34px]"
            style={{ filter: 'brightness(1.04) contrast(1.03)' }}
          />
          <div
            className="-mt-1.5 h-2 w-[88%] rounded-full blur-[1px]"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(4, 6, 10, 0.82) 0%, rgba(4, 6, 10, 0.32) 65%, transparent 90%)',
            }}
          />
        </div>
      </div>
    </button>
  );
}

/**
 * Floating brushed-silver architectural linear studio light bar directly inspired by Photo 3.
 * Positioned compactly above the monitor so it never collides with FrostedFocusClock on 1180x740.
 */
function OverheadLinearLightBar({ wide = false }: { wide?: boolean }) {
  return (
    <div
      className="pointer-events-none relative mb-3 flex flex-col items-center [@media(max-height:800px)]:mb-1.5"
      aria-hidden="true"
    >
      {/* Brushed silver linear housing */}
      <div
        className={cn(
          'relative z-10 h-[7px] rounded-full border border-white/24 [@media(max-height:800px)]:h-[5.5px]',
          wide
            ? 'w-[282px] [@media(max-height:800px)]:w-[218px]'
            : 'w-[228px] [@media(max-height:800px)]:w-[186px]'
        )}
        style={{
          background:
            'linear-gradient(180deg, #c6ccd6 0%, #6d7480 42%, #232730 74%, #fff8eb 100%)',
          boxShadow:
            '0 6px 24px rgba(244, 248, 255, 0.44), 0 12px 32px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255,255,255,0.72)',
        }}
      />
      {/* Clean slender metallic mounting stem reaching toward monitor back */}
      <div
        className="h-[13px] w-[10px] [@media(max-height:800px)]:h-[7px]"
        style={{
          background: 'linear-gradient(90deg, #5c636e 0%, #d2d7e0 48%, #4b525c 100%)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
        }}
      />
      {/* Crisp neutral-cool linear wash down across display bezel */}
      <div
        className={cn(
          'absolute top-[6px] h-[34px] [@media(max-height:800px)]:h-[22px]',
          wide ? 'w-[300px] [@media(max-height:800px)]:w-[230px]' : 'w-[240px]'
        )}
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(244, 248, 255, 0.34) 0%, rgba(235, 242, 255, 0.08) 54%, transparent 78%)',
        }}
      />
    </div>
  );
}

function AnodizedRiserShelf({ widthClass = 'w-[272px]' }: { widthClass?: string }) {
  return (
    <div
      className={cn('pointer-events-none relative -mt-[1px] flex flex-col items-center', widthClass)}
      aria-hidden="true"
    >
      {/* Brushed dark-titanium architectural monitor tray matching Photo 3/4 */}
      <div
        className="h-[8px] w-full rounded-[3px]"
        style={{
          background: 'linear-gradient(180deg, #5a616c 0%, #2b3038 56%, #14171c 100%)',
          boxShadow:
            '0 10px 20px -4px rgba(0,0,0,0.82), 0 2px 6px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.34)',
        }}
      />
      <div className="flex w-[88%] justify-between px-1">
        <span className="h-[5px] w-[6px] rounded-b-[1px] bg-gradient-to-b from-[#2f343d] to-[#0a0c10]" />
        <span className="h-[5px] w-[6px] rounded-b-[1px] bg-gradient-to-b from-[#2f343d] to-[#0a0c10]" />
      </div>
    </div>
  );
}

function ComputerChassis({
  styleVariant,
  screen,
  accentColor,
  isLampOn,
}: {
  styleVariant: ComputerStyle;
  screen: React.ReactNode;
  accentColor: string;
  isLampOn: boolean;
}) {
  const leftRim = isLampOn
    ? 'inset 2px 0 9px -2px rgba(255, 212, 144, 0.45)'
    : 'inset 1px 0 0 rgba(255,255,255,0.12)';

  if (styleVariant === 'studio-display') {
    return (
      <div className="flex flex-col items-center">
        <OverheadLinearLightBar wide />
        <div
          className="h-[138px] w-[244px] rounded-[11px] p-[4px] [@media(max-height:800px)]:h-[112px] [@media(max-height:800px)]:w-[202px]"
          style={{
            background: 'linear-gradient(180deg, #323740 0%, #171a20 55%, #0c0e12 100%)',
            boxShadow: `0 24px 40px -14px rgba(0,0,0,0.82), 8px 16px 28px -10px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.28), ${leftRim}`,
          }}
        >
          <div className="h-full w-full overflow-hidden rounded-[7px] bg-[#080a0e] p-[2px]">
            {screen}
          </div>
        </div>
        <div
          className="h-[18px] w-[26px] [@media(max-height:800px)]:h-[11px]"
          style={{
            background: 'linear-gradient(90deg, #626975 0%, #c8ced8 46%, #4e5560 100%)',
            boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.45)',
          }}
        />
        <div
          className="h-[4.5px] w-24 rounded-full"
          style={{
            background: 'linear-gradient(180deg, #d8dde5 0%, #6f7682 100%)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.85)',
          }}
        />
        <AnodizedRiserShelf />
      </div>
    );
  }

  if (styleVariant === 'dual-monitor') {
    return (
      <div className="flex flex-col items-center">
        <OverheadLinearLightBar wide />
        <div className="flex items-end gap-2">
          <div className="flex flex-col items-center">
            <div
              className="flex h-[126px] w-[62px] flex-col gap-1.5 rounded-[8px] border border-white/14 bg-[#101318] p-2 [@media(max-height:800px)]:h-[104px] [@media(max-height:800px)]:w-[52px]"
              style={{
                boxShadow: `0 18px 28px -10px rgba(0,0,0,0.75), ${leftRim}`,
              }}
              aria-hidden="true"
            >
              <div className="h-1.5 w-7 rounded-full opacity-85" style={{ backgroundColor: accentColor }} />
              <div className="h-1 w-full rounded-full bg-white/18" />
              <div className="h-1 w-4/5 rounded-full bg-white/12" />
              <div className="mt-1 h-1 w-full rounded-full bg-white/14" />
              <div className="h-1 w-3/4 rounded-full bg-white/10" />
              <div className="mt-auto h-5 w-full rounded-md border border-white/10 bg-white/5" />
            </div>
            <div className="h-3 w-3 bg-[#1e232b]" />
          </div>

          <div className="flex flex-col items-center">
            <div
              className="h-[118px] w-[200px] rounded-[9px] border border-white/14 bg-[#12161c] p-[3.5px] [@media(max-height:800px)]:h-[98px] [@media(max-height:800px)]:w-[172px]"
              style={{
                boxShadow: `0 20px 32px -10px rgba(0,0,0,0.78), 6px 12px 22px -10px rgba(0,0,0,0.44), ${leftRim}`,
              }}
            >
              {screen}
            </div>
            <div className="h-3.5 w-4 bg-gradient-to-b from-[#3b424d] to-[#14171d]" />
          </div>
        </div>
        <AnodizedRiserShelf widthClass="w-[292px]" />
      </div>
    );
  }

  if (styleVariant === 'retro-cream') {
    return (
      <div className="flex flex-col items-center">
        <div
          className="flex h-[132px] w-[198px] flex-col rounded-[14px] border border-[#b0a490] p-2.5 pb-2 [@media(max-height:800px)]:h-[108px] [@media(max-height:800px)]:w-[170px]"
          style={{
            background: 'linear-gradient(180deg, #ede5d4 0%, #d3c6af 100%)',
            boxShadow: `0 18px 30px -10px rgba(0,0,0,0.68), inset 0 1.5px 0 rgba(255,252,244,0.85), ${leftRim}`,
          }}
        >
          <div className="flex-1 overflow-hidden rounded-[8px] border-2 border-[#a29680] bg-[#080a0e]">
            {screen}
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1">
            <div className="flex gap-1" aria-hidden="true">
              <span className="h-1 w-5 rounded-full bg-[#a89c87]" />
              <span className="h-1 w-2.5 rounded-full bg-[#a89c87]" />
            </div>
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
          </div>
        </div>
        <div
          className="h-2.5 w-32 rounded-b-lg"
          style={{ background: 'linear-gradient(180deg, #b8ac94 0%, #928670 100%)' }}
        />
      </div>
    );
  }

  // 'silver-laptop'
  return (
    <div className="flex flex-col items-center">
      <div
        className="h-[126px] w-[212px] rounded-t-[12px] rounded-b-[4px] border border-white/35 p-[4px] [@media(max-height:800px)]:h-[104px] [@media(max-height:800px)]:w-[184px]"
        style={{
          background: 'linear-gradient(180deg, #e2e6ed 0%, #b4bcc8 100%)',
          boxShadow: `0 18px 30px -10px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,255,255,0.9), ${leftRim}`,
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[7px] bg-[#080a0e]">
          <div
            className="absolute left-1/2 top-0 z-10 h-[3.5px] w-6 -translate-x-1/2 rounded-b-sm bg-[#06090d]"
            aria-hidden="true"
          />
          {screen}
        </div>
      </div>
      <div
        className="relative h-[10px] w-[244px] rounded-t-[2px] rounded-b-[8px] [@media(max-height:800px)]:w-[214px]"
        style={{
          background: 'linear-gradient(180deg, #eff2f6 0%, #c8cfd9 55%, #959da9 100%)',
          boxShadow: '0 8px 18px -4px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.95)',
        }}
      >
        <div
          className="absolute left-1/2 top-0 h-[3px] w-10 -translate-x-1/2 rounded-b-full bg-[#87909e]/75"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
