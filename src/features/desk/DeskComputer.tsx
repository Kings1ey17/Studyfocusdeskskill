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
 * Photorealistic desk workstation centered on the desk mat:
 * - Monitor Light Bar casting soft warm-neutral downward glow
 * - Accurate phase/paused status readout + estimated finish time (预计 HH:MM 结束/完成)
 * - Walnut riser shelf + low-profile mechanical keyboard & silver wireless mouse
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
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[6px] bg-[#0a0d12] px-3.5 py-2 text-white">
      {/* Subtle OLED depth & glass diagonal glare */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 68% 12%, rgba(160,185,220,0.12) 0%, transparent 56%), linear-gradient(124deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 30%, transparent 32%)',
        }}
      />

      {/* Top status bar */}
      <div className="relative flex items-center justify-between gap-2 text-[9px] text-slate-200/88">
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
            timer.isRunning ? 'text-emerald-300' : 'text-slate-300/80'
          )}
        >
          {statusTag}
        </span>
      </div>

      {/* Live local time HH:MM:SS */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="font-numeric flex items-baseline gap-0.5">
          <span className="text-[24px] font-light leading-none tracking-[-0.02em] text-white">
            {parts.hours}:{parts.minutes}
          </span>
          <span className="text-[10px] font-normal text-slate-300/85">:{parts.seconds}</span>
          {!clock24Hour && parts.period && (
            <span className="ml-0.5 text-[8.5px] font-medium text-slate-300">{parts.period}</span>
          )}
        </div>
        <span className="font-numeric mt-0.5 text-[9px] text-slate-300/80">{dateLine}</span>
      </div>

      {/* Bottom estimated finish readout */}
      <div className="relative flex items-center justify-center border-t border-white/10 pt-1">
        <span className="font-numeric text-[8.5px] font-medium tracking-wide text-slate-200/88">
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
        'lg-prop-btn group relative -mt-8 flex flex-col items-center focus:outline-none [@media(max-height:800px)]:-mt-4',
        className
      )}
    >
      <ComputerChassis
        styleVariant={computerStyle}
        screen={screenContent}
        accentColor={accentColor}
        isLampOn={isLampOn}
      />

      {/* Minimal Low-Profile Mechanical Keyboard & Silver Wireless Mouse resting flush on desk mat */}
      <div className="pointer-events-none mt-2 flex items-center gap-3.5 [@media(max-height:800px)]:mt-1.5" aria-hidden="true">
        {/* Compact 65% mechanical keyboard */}
        <div
          className="flex h-[16px] w-[124px] flex-col justify-center gap-[2px] rounded-[4px] border border-white/16 px-1.5"
          style={{
            background: 'linear-gradient(180deg, #2b3039 0%, #15181e 100%)',
            boxShadow:
              '0 6px 12px -2px rgba(0,0,0,0.68), 0 1px 0 rgba(255,255,255,0.12) inset',
          }}
        >
          <div className="flex gap-[2px]">
            {Array.from({ length: 13 }).map((_, i) => (
              <span key={i} className="h-[3.2px] flex-1 rounded-[0.8px] bg-[#454c58] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18)]" />
            ))}
          </div>
          <div className="flex gap-[2px]">
            <span className="h-[3.2px] w-3.5 rounded-[0.8px] bg-[#363c46]" />
            <span className="h-[3.2px] flex-1 rounded-[0.8px] bg-[#4e5563]" />
            <span className="h-[3.2px] w-4 rounded-[0.8px] bg-[#363c46]" />
          </div>
        </div>
        {/* Machined silver wireless mouse */}
        <div
          className="h-[13.5px] w-[24px] rounded-[9px] border border-white/50"
          style={{
            background: 'linear-gradient(155deg, #f3f5f8 0%, #bec5cf 58%, #828a96 100%)',
            boxShadow:
              '0 5px 10px -2px rgba(0,0,0,0.64), inset 0 1px 0 rgba(255,255,255,0.92)',
          }}
        />
      </div>
    </button>
  );
}

function MonitorLightBar({ wide = false }: { wide?: boolean }) {
  return (
    <div className="pointer-events-none relative -mb-[2px] flex flex-col items-center" aria-hidden="true">
      {/* Slim brushed-aluminum ScreenBar body with specular ridge and warm LED strip */}
      <div
        className={cn(
          'relative z-10 h-[6px] rounded-full border border-white/14',
          wide ? 'w-[164px] [@media(max-height:800px)]:w-[138px]' : 'w-[138px] [@media(max-height:800px)]:w-[120px]'
        )}
        style={{
          background: 'linear-gradient(180deg, #4b525e 0%, #1c2028 48%, #0e1116 78%, #ffefd2 100%)',
          boxShadow:
            '0 5px 18px rgba(255,234,192,0.38), inset 0 1px 0 rgba(255,255,255,0.28)',
        }}
      />
      {/* Delicate warm-neutral downward halo spilling onto top bezel */}
      <div
        className={cn(
          'pointer-events-none absolute top-[5px] h-[24px]',
          wide ? 'w-[196px]' : 'w-[164px]'
        )}
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(255, 240, 210, 0.34) 0%, rgba(255, 232, 194, 0.10) 48%, transparent 74%)',
        }}
      />
      <div className="relative z-10 h-[3.5px] w-[24px] rounded-b-sm bg-gradient-to-b from-[#252a33] to-[#111419]" />
    </div>
  );
}

function RiserShelf({ widthClass = 'w-[238px]' }: { widthClass?: string }) {
  return (
    <div className={cn('pointer-events-none -mt-[1px] flex flex-col items-center', widthClass)} aria-hidden="true">
      <div
        className="h-[8px] w-full rounded-[3px]"
        style={{
          background: 'linear-gradient(180deg, #745137 0%, #4b3322 65%, #322116 100%)',
          boxShadow:
            '0 6px 14px -2px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,224,186,0.32)',
        }}
      />
      <div className="flex w-[86%] justify-between px-1">
        <span className="h-[6px] w-[4.5px] rounded-b-[1px] bg-gradient-to-b from-[#2f343d] to-[#0f1216] shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
        <span className="h-[6px] w-[4.5px] rounded-b-[1px] bg-gradient-to-b from-[#2f343d] to-[#0f1216] shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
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
    ? 'inset 2px 0 7px -2px rgba(255, 206, 130, 0.52)'
    : 'inset 1px 0 0 rgba(255,255,255,0.10)';

  if (styleVariant === 'studio-display') {
    return (
      <div className="flex flex-col items-center">
        <MonitorLightBar wide />
        <div
          className="h-[128px] w-[224px] rounded-[12px] p-[4.5px] [@media(max-height:800px)]:h-[106px] [@media(max-height:800px)]:w-[192px]"
          style={{
            background: 'linear-gradient(180deg, #e2e6ec 0%, #c0c6d0 55%, #9da5b2 100%)',
            boxShadow: `0 20px 36px -12px rgba(0,0,0,0.68), 6px 14px 26px -10px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.92), ${leftRim}`,
          }}
        >
          <div className="h-full w-full overflow-hidden rounded-[8px] bg-[#0a0d12] p-[2px]">
            {screen}
          </div>
        </div>
        <div
          className="h-[16px] w-7 [@media(max-height:800px)]:h-[10px]"
          style={{
            background: 'linear-gradient(90deg, #8e96a3 0%, #e4e8ee 46%, #777f8c 100%)',
          }}
        />
        <div
          className="h-[5.5px] w-22 rounded-full"
          style={{
            background: 'linear-gradient(180deg, #f2f4f7 0%, #99a1ad 100%)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.95)',
          }}
        />
        <RiserShelf />
      </div>
    );
  }

  if (styleVariant === 'dual-monitor') {
    return (
      <div className="flex flex-col items-center">
        <div className="flex items-end gap-2">
          {/* Vertical reference monitor on left (matches user photo 1!) */}
          <div className="flex flex-col items-center">
            <div
              className="flex h-[116px] w-[58px] flex-col gap-1.5 rounded-[8px] border border-white/14 bg-[#12161d] p-2 [@media(max-height:800px)]:h-[98px] [@media(max-height:800px)]:w-[50px]"
              style={{
                boxShadow: `0 14px 26px -10px rgba(0,0,0,0.6), ${leftRim}`,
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

          {/* Main horizontal ultrawide */}
          <div className="flex flex-col items-center">
            <MonitorLightBar />
            <div
              className="h-[108px] w-[184px] rounded-[9px] border border-white/14 bg-[#151920] p-[3.5px] [@media(max-height:800px)]:h-[92px] [@media(max-height:800px)]:w-[164px]"
              style={{
                boxShadow: `0 16px 28px -10px rgba(0,0,0,0.64), 6px 12px 22px -10px rgba(0,0,0,0.36), ${leftRim}`,
              }}
            >
              {screen}
            </div>
            <div className="h-3 w-4 bg-gradient-to-b from-[#2b313a] to-[#161a20]" />
          </div>
        </div>
        <RiserShelf widthClass="w-[262px]" />
      </div>
    );
  }

  if (styleVariant === 'retro-cream') {
    return (
      <div className="flex flex-col items-center">
        <div
          className="flex h-[122px] w-[184px] flex-col rounded-[14px] border border-[#b0a490] p-2.5 pb-2 [@media(max-height:800px)]:h-[104px] [@media(max-height:800px)]:w-[164px]"
          style={{
            background: 'linear-gradient(180deg, #ede5d4 0%, #d3c6af 100%)',
            boxShadow: `0 16px 28px -10px rgba(0,0,0,0.58), inset 0 1.5px 0 rgba(255,252,244,0.85), ${leftRim}`,
          }}
        >
          <div className="flex-1 overflow-hidden rounded-[8px] border-2 border-[#a29680] bg-[#0a0d12]">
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
        className="h-[116px] w-[198px] rounded-t-[12px] rounded-b-[4px] border border-white/35 p-[4px] [@media(max-height:800px)]:h-[100px] [@media(max-height:800px)]:w-[178px]"
        style={{
          background: 'linear-gradient(180deg, #e2e6ed 0%, #b4bcc8 100%)',
          boxShadow: `0 16px 28px -10px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.9), ${leftRim}`,
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[7px] bg-[#0a0d12]">
          <div
            className="absolute left-1/2 top-0 z-10 h-[3.5px] w-6 -translate-x-1/2 rounded-b-sm bg-[#06090d]"
            aria-hidden="true"
          />
          {screen}
        </div>
      </div>
      <div
        className="relative h-[10px] w-[228px] rounded-t-[2px] rounded-b-[8px] [@media(max-height:800px)]:w-[206px]"
        style={{
          background: 'linear-gradient(180deg, #eff2f6 0%, #c8cfd9 55%, #959da9 100%)',
          boxShadow: '0 8px 18px -4px rgba(0,0,0,0.56), inset 0 1px 0 rgba(255,255,255,0.95)',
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
