import { useEffect, useState } from 'react';
import type { ComputerStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { formatClockParts } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';

export interface DeskComputerProps {
  className?: string;
}

/**
 * High-craft industrial-design desk computer sitting solidly on the study tabletop.
 * Displays real-time local clock HH:MM:SS (tabular-nums), localized date, and active
 * Focus Mode status badge inside an anti-glare OLED display with grounded tabletop shadow.
 */
export function DeskComputer({ className }: DeskComputerProps) {
  const computerStyle = useWorkspaceStore((s) => s.furniture.computerStyle);
  const clock24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const activeFocusModeId = useWorkspaceStore((s) => s.timer.activeFocusModeId);
  const isRunning = useWorkspaceStore((s) => s.timer.isRunning);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const { isZh } = useI18n();

  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeMode = focusModes.find((m) => m.id === activeFocusModeId) ?? focusModes[0];
  const parts = formatClockParts(now, undefined, clock24Hour);

  const dateLine = isZh
    ? `${now.getMonth() + 1}月${now.getDate()}日 周${['日', '一', '二', '三', '四', '五', '六'][now.getDay()]}`
    : now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const modeLabel = activeMode ? (isZh ? activeMode.nameZh : activeMode.nameEn) : '';
  const accentColor = activeMode?.color ?? '#d9913b';

  const screenContent = (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[8px] bg-[#0b1017] px-3.5 py-2.5 text-white">
      {/* Subtle OLED ambient screen depth + diagonal glass reflection */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 72% 18%, rgba(148,185,230,0.16) 0%, transparent 58%), linear-gradient(128deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 34%, transparent 36%)',
        }}
      />

      {/* Top status bar */}
      <div className="relative flex items-center justify-between gap-2 text-[9px] text-slate-300/80">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          <span className="truncate font-medium tracking-tight">{modeLabel}</span>
        </span>
        <span className="font-numeric shrink-0 text-[8.5px] uppercase tracking-wider text-slate-400">
          {isRunning ? (isZh ? '专注中' : 'FOCUS') : 'LOCAL'}
        </span>
      </div>

      {/* Live local time HH:MM:SS */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="font-numeric flex items-baseline gap-1">
          <span className="text-[24px] font-light tracking-[-0.02em] text-white">
            {parts.hours}:{parts.minutes}
          </span>
          <span className="text-[11px] font-normal text-slate-400">:{parts.seconds}</span>
          {!clock24Hour && parts.period && (
            <span className="ml-0.5 text-[9px] font-medium text-slate-400">{parts.period}</span>
          )}
        </div>
        <span className="font-numeric mt-0.5 text-[9.5px] text-slate-400/90">{dateLine}</span>
      </div>

      {/* Subtle macOS dock hairline */}
      <div className="relative mx-auto h-[2.5px] w-10 rounded-full bg-white/18" aria-hidden="true" />
    </div>
  );

  return (
    <button
      type="button"
      onClick={() => setActiveRoute('focus')}
      aria-label={
        isZh
          ? `桌面电脑，当前时间 ${parts.hours}:${parts.minutes}:${parts.seconds}，点击管理专注模式`
          : `Desk computer showing ${parts.hours}:${parts.minutes}:${parts.seconds}, click for Focus Modes`
      }
      className={cn(
        'group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ease-out hover:-translate-y-0.5',
        className
      )}
    >
      <ComputerChassis styleVariant={computerStyle} screen={screenContent} accentColor={accentColor} />

      {/* Grounded multi-layer ambient occlusion tabletop shadow */}
      <div
        className="pointer-events-none -mt-1 h-3.5 w-[94%] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10, 8, 6, 0.52) 0%, rgba(10, 8, 6, 0.22) 55%, transparent 80%)',
        }}
        aria-hidden="true"
      />
    </button>
  );
}

function ComputerChassis({
  styleVariant,
  screen,
  accentColor,
}: {
  styleVariant: ComputerStyle;
  screen: React.ReactNode;
  accentColor: string;
}) {
  if (styleVariant === 'studio-display') {
    return (
      <div className="flex flex-col items-center">
        {/* Precision CNC Aluminum Studio Display */}
        <div
          className="h-[118px] w-[198px] rounded-[13px] p-[5px] shadow-[0_14px_28px_-8px_rgba(0,0,0,0.48)]"
          style={{
            background: 'linear-gradient(180deg, #e5e8ee 0%, #c1c7d0 100%)',
            boxShadow:
              '0 14px 28px -8px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.85)',
          }}
        >
          <div className="h-full w-full overflow-hidden rounded-[9px] bg-[#0b1017] p-[2px]">
            {screen}
          </div>
        </div>
        {/* L-Stand Neck */}
        <div
          className="h-6 w-8"
          style={{
            background: 'linear-gradient(90deg, #a7aeb8 0%, #dcdfe6 45%, #8f96a2 100%)',
          }}
        />
        {/* Aluminum Footplate */}
        <div
          className="h-[6px] w-24 rounded-full"
          style={{
            background: 'linear-gradient(180deg, #eef1f5 0%, #a4abb6 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        />
      </div>
    );
  }

  if (styleVariant === 'retro-cream') {
    return (
      <div className="flex flex-col items-center">
        <div
          className="flex h-[126px] w-[184px] flex-col rounded-[16px] border border-[#b9ad99] p-3 pb-2.5"
          style={{
            background: 'linear-gradient(180deg, #ede5d4 0%, #d8ccb6 100%)',
            boxShadow:
              '0 14px 26px -8px rgba(0,0,0,0.42), inset 0 1.5px 0 rgba(255,252,244,0.85)',
          }}
        >
          <div className="flex-1 overflow-hidden rounded-[9px] border-2 border-[#a89c87] bg-[#0b1017]">
            {screen}
          </div>
          <div className="mt-2 flex items-center justify-between px-1">
            <div className="flex gap-1" aria-hidden="true">
              <span className="h-1 w-5 rounded-full bg-[#aba08c]" />
              <span className="h-1 w-2.5 rounded-full bg-[#aba08c]" />
            </div>
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: accentColor, boxShadow: `0 0 6px ${accentColor}99` }}
              aria-hidden="true"
            />
          </div>
        </div>
        <div
          className="h-2.5 w-32 rounded-b-lg"
          style={{ background: 'linear-gradient(180deg, #bfb39c 0%, #9b8f79 100%)' }}
        />
      </div>
    );
  }

  if (styleVariant === 'dual-monitor') {
    return (
      <div className="flex items-end gap-2">
        {/* Main horizontal monitor */}
        <div className="flex flex-col items-center">
          <div
            className="h-[112px] w-[182px] rounded-[11px] border border-white/15 bg-[#191e26] p-[4px]"
            style={{ boxShadow: '0 14px 28px -8px rgba(0,0,0,0.52)' }}
          >
            {screen}
          </div>
          <div className="h-5 w-4 bg-gradient-to-b from-[#2f3641] to-[#1a1f27]" />
          <div className="h-[5px] w-16 rounded-full bg-[#2b313c]" />
        </div>

        {/* Vertical code/notes reference monitor */}
        <div className="flex flex-col items-center">
          <div
            className="flex h-[118px] w-[62px] flex-col gap-1.5 rounded-[10px] border border-white/14 bg-[#141921] p-2.5"
            style={{ boxShadow: '0 14px 26px -8px rgba(0,0,0,0.48)' }}
            aria-hidden="true"
          >
            <div className="h-1.5 w-8 rounded-full opacity-80" style={{ backgroundColor: accentColor }} />
            <div className="h-1 w-full rounded-full bg-white/18" />
            <div className="h-1 w-4/5 rounded-full bg-white/12" />
            <div className="mt-1 h-1 w-full rounded-full bg-white/14" />
            <div className="h-1 w-3/4 rounded-full bg-white/10" />
            <div className="mt-auto h-6 w-full rounded-md border border-white/8 bg-white/5" />
          </div>
          <div className="h-4 w-3 bg-[#242a33]" />
          <div className="h-[4px] w-10 rounded-full bg-[#242a33]" />
        </div>
      </div>
    );
  }

  // Default: 'silver-laptop' — Apple MacBook Pro CNC aluminum silhouette
  return (
    <div className="flex flex-col items-center">
      {/* Unibody aluminum display lid */}
      <div
        className="h-[118px] w-[196px] rounded-t-[13px] rounded-b-[4px] border border-white/35 p-[4.5px]"
        style={{
          background: 'linear-gradient(180deg, #e2e6ed 0%, #b8c0cb 100%)',
          boxShadow:
            '0 14px 30px -8px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.9)',
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[8px] bg-[#0b1017]">
          {/* Subtle webcam notch */}
          <div
            className="absolute left-1/2 top-0 z-10 h-[4px] w-6 -translate-x-1/2 rounded-b-sm bg-[#06090d]"
            aria-hidden="true"
          />
          {screen}
        </div>
      </div>

      {/* Sculpted Aluminum Deck Base */}
      <div
        className="relative h-[12px] w-[228px] rounded-t-[2px] rounded-b-[9px]"
        style={{
          background: 'linear-gradient(180deg, #eff2f6 0%, #cdd3dc 55%, #9ca4b0 100%)',
          boxShadow:
            '0 8px 18px -4px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.95)',
        }}
      >
        {/* Thumb cutout notch */}
        <div
          className="absolute left-1/2 top-0 h-[3.5px] w-10 -translate-x-1/2 rounded-b-full bg-[#8e96a3]/75"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
