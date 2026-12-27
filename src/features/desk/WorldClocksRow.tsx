import { useEffect, useRef, useState } from 'react';
import { Check, Globe, X } from 'lucide-react';
import type { WorldClockConfig, WorldClockStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { formatClockParts, getAnalogAngles } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

export interface WorldClocksRowProps {
  className?: string;
}

const TIMEZONE_PRESETS: Array<{ tz: string; zh: string; en: string }> = [
  { tz: 'Asia/Shanghai', zh: '北京', en: 'Beijing' },
  { tz: 'Asia/Tokyo', zh: '东京', en: 'Tokyo' },
  { tz: 'America/Vancouver', zh: '温哥华', en: 'Vancouver' },
  { tz: 'America/New_York', zh: '纽约', en: 'New York' },
  { tz: 'Europe/London', zh: '伦敦', en: 'London' },
  { tz: 'Europe/Paris', zh: '巴黎', en: 'Paris' },
  { tz: 'Australia/Sydney', zh: '悉尼', en: 'Sydney' },
  { tz: 'Asia/Singapore', zh: '新加坡', en: 'Singapore' },
];

/**
 * Cohesive trio of regional desk clocks sitting neatly in a shared Liquid Glass tabletop dock.
 * Ensures high WCAG contrast across every face style (pill, analog, flip) and supports inline editing.
 */
export function WorldClocksRow({ className }: WorldClocksRowProps) {
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['world-clocks']));
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const clock24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);
  const updateWorldClock = useWorkspaceStore((s) => s.updateWorldClock);
  const { t, isZh } = useI18n();

  const [now, setNow] = useState<Date>(() => new Date());
  const [editingId, setEditingId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    if (!editingId) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setEditingId(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingId(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [editingId]);

  if (!enabled) return null;

  const editingClock = worldClocks.find((wc) => wc.id === editingId) ?? null;

  return (
    <div ref={containerRef} className={cn('relative flex flex-col items-start', className)}>
      {/* Shared Architectural Desk Clock Rail */}
      <div className="flex items-end gap-2 rounded-2xl border border-white/20 bg-slate-950/48 px-2.5 py-2 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl">
        {worldClocks.slice(0, 3).map((clock) => {
          const isEditing = editingId === clock.id;
          return (
            <button
              key={clock.id}
              type="button"
              onClick={() => setEditingId((prev) => (prev === clock.id ? null : clock.id))}
              aria-label={
                isZh
                  ? `${clock.cityZh}时钟，点击编辑时区与样式`
                  : `${clock.cityEn} clock, click to edit timezone and style`
              }
              className={cn(
                'group relative flex flex-col items-center rounded-xl transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 focus:outline-none',
                isEditing && 'ring-1 ring-[var(--scene-accent)]'
              )}
            >
              <ClockFace clock={clock} now={now} clock24Hour={clock24Hour} isZh={isZh} />
            </button>
          );
        })}
      </div>

      {/* Inline Editor Popover */}
      {editingClock && (
        <ClockEditorPopover
          clock={editingClock}
          isZh={isZh}
          labels={{
            city: t.settings.cityLabel,
            tz: t.settings.timeZoneLabel,
            style: t.settings.clockStyleLabel,
            analog: t.settings.styleAnalog,
            flip: t.settings.styleFlip,
            pill: t.settings.stylePill,
            close: t.common.close,
          }}
          onUpdate={(patch) => updateWorldClock(editingClock.id, patch)}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  );
}

function ClockFace({
  clock,
  now,
  clock24Hour,
  isZh,
}: {
  clock: WorldClockConfig;
  now: Date;
  clock24Hour: boolean;
  isZh: boolean;
}) {
  const parts = formatClockParts(now, clock.timeZone, clock24Hour);
  const city = isZh ? clock.cityZh : clock.cityEn;

  if (clock.style === 'analog') {
    const { hourAngle, minuteAngle, secondAngle } = getAnalogAngles(now, clock.timeZone);
    return (
      <div className="flex w-[64px] flex-col items-center gap-1 py-0.5">
        <div className="relative flex size-[46px] items-center justify-center rounded-full border border-white/25 bg-[#12171f] shadow-inner">
          <svg viewBox="0 0 60 60" className="size-full" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => {
              const major = i % 3 === 0;
              return (
                <line
                  key={i}
                  x1="30"
                  y1={major ? '5.5' : '7'}
                  x2="30"
                  y2="10"
                  stroke={major ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.34)'}
                  strokeWidth={major ? '1.6' : '1'}
                  strokeLinecap="round"
                  transform={`rotate(${i * 30} 30 30)`}
                />
              );
            })}
            <line
              x1="30"
              y1="30"
              x2="30"
              y2="17"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${hourAngle} 30 30)`}
            />
            <line
              x1="30"
              y1="30"
              x2="30"
              y2="12"
              stroke="#e2e8f0"
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${minuteAngle} 30 30)`}
            />
            <line
              x1="30"
              y1="33"
              x2="30"
              y2="11"
              stroke="var(--scene-accent)"
              strokeWidth="1"
              strokeLinecap="round"
              transform={`rotate(${secondAngle} 30 30)`}
            />
            <circle cx="30" cy="30" r="2" fill="var(--scene-accent)" />
          </svg>
        </div>
        <span className="max-w-[60px] truncate text-[10px] font-medium text-slate-200">{city}</span>
      </div>
    );
  }

  if (clock.style === 'flip') {
    return (
      <div className="flex w-[76px] flex-col items-center gap-1 py-0.5">
        <div className="font-numeric relative flex items-center gap-1 rounded-lg border border-white/14 bg-[#0f131a] px-2 py-1.5 text-[15px] font-semibold text-white shadow-inner">
          <span>{parts.hours}</span>
          <span className="text-white/40">:</span>
          <span>{parts.minutes}</span>
          <span
            className="pointer-events-none absolute inset-x-1 top-1/2 h-px bg-black/55"
            aria-hidden="true"
          />
        </div>
        <span className="max-w-[70px] truncate text-[10px] font-medium text-slate-200">{city}</span>
      </div>
    );
  }

  // Default: 'pill' — High-contrast smoked crystal glass miniature desk clock
  return (
    <div className="flex min-w-[74px] flex-col items-center rounded-xl border border-white/14 bg-white/[0.07] px-2.5 py-1.5 transition-colors duration-150 group-hover:bg-white/[0.12]">
      <div className="flex items-center gap-1 text-[10px] font-medium text-slate-300">
        <span className="size-1.5 rounded-full bg-[var(--scene-accent)]" aria-hidden="true" />
        <span className="max-w-[54px] truncate">{city}</span>
      </div>
      <div className="font-numeric mt-0.5 text-[15px] font-semibold tracking-tight text-white">
        {parts.hours}:{parts.minutes}
      </div>
    </div>
  );
}

function ClockEditorPopover({
  clock,
  isZh,
  labels,
  onUpdate,
  onClose,
}: {
  clock: WorldClockConfig;
  isZh: boolean;
  labels: {
    city: string;
    tz: string;
    style: string;
    analog: string;
    flip: string;
    pill: string;
    close: string;
  };
  onUpdate: (patch: Partial<Omit<WorldClockConfig, 'id'>>) => void;
  onClose: () => void;
}) {
  const [cityInput, setCityInput] = useState(isZh ? clock.cityZh : clock.cityEn);
  const [tzInput, setTzInput] = useState(clock.timeZone);
  const [tzError, setTzError] = useState(false);

  const applyTz = (nextTz: string) => {
    setTzInput(nextTz);
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: nextTz }).format(new Date());
      setTzError(false);
      onUpdate({ timeZone: nextTz });
    } catch {
      setTzError(true);
    }
  };

  const styles: Array<{ value: WorldClockStyle; label: string }> = [
    { value: 'pill', label: labels.pill },
    { value: 'analog', label: labels.analog },
    { value: 'flip', label: labels.flip },
  ];

  return (
    <LiquidGlassSurface
      variant="elevated"
      role="dialog"
      aria-label={isZh ? '编辑世界时钟' : 'Edit world clock'}
      className="anim-glass-enter absolute bottom-full left-0 z-popover mb-2.5 w-[264px] rounded-2xl p-3.5 text-left"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--glass-text)]">
          <Globe className="size-3.5 text-[var(--scene-accent)]" aria-hidden="true" />
          {isZh ? '自定义地区时钟' : 'Edit Regional Clock'}
        </span>
        <button
          type="button"
          aria-label={labels.close}
          onClick={onClose}
          className="rounded-lg p-1 text-[var(--glass-text-muted)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Quick city presets */}
      <div className="mb-2.5 flex flex-wrap gap-1">
        {TIMEZONE_PRESETS.map((preset) => {
          const active = clock.timeZone === preset.tz;
          return (
            <button
              key={preset.tz}
              type="button"
              onClick={() => {
                setCityInput(isZh ? preset.zh : preset.en);
                setTzInput(preset.tz);
                setTzError(false);
                onUpdate({ cityZh: preset.zh, cityEn: preset.en, timeZone: preset.tz });
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors duration-150',
                active
                  ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
                  : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
              )}
            >
              {active && <Check className="size-2.5" aria-hidden="true" />}
              {isZh ? preset.zh : preset.en}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <label className="block">
          <span className="text-[10px] font-medium text-[var(--glass-text-muted)]">{labels.city}</span>
          <input
            type="text"
            value={cityInput}
            onChange={(e) => {
              setCityInput(e.target.value);
              onUpdate(isZh ? { cityZh: e.target.value } : { cityEn: e.target.value });
            }}
            className="mt-1 h-8 w-full rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-medium text-[var(--glass-text-muted)]">{labels.tz}</span>
          <input
            type="text"
            value={tzInput}
            onChange={(e) => applyTz(e.target.value)}
            className={cn(
              'font-numeric mt-1 h-8 w-full rounded-lg border bg-[var(--glass-input-bg)] px-2.5 text-xs text-[var(--glass-text)] focus:outline-none',
              tzError ? 'border-rose-400' : 'border-[var(--glass-border-subtle)] focus:border-[var(--scene-accent)]'
            )}
          />
        </label>

        <div>
          <span className="text-[10px] font-medium text-[var(--glass-text-muted)]">{labels.style}</span>
          <div className="mt-1 grid grid-cols-3 gap-1">
            {styles.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => onUpdate({ style: s.value })}
                className={cn(
                  'rounded-lg border py-1 text-[11px] font-medium transition-colors duration-150',
                  clock.style === s.value
                    ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
                    : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </LiquidGlassSurface>
  );
}
