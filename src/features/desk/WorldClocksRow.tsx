import { useEffect, useRef, useState } from 'react';
import { Check, Globe, X } from 'lucide-react';
import type { WorldClockConfig, WorldClockStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { formatClockParts } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

export interface WorldClocksRowProps {
  isLampOn?: boolean;
  className?: string;
}

const TIMEZONE_PRESETS: Array<{ tz: string; zh: string }> = [
  { tz: 'Asia/Shanghai', zh: '北京' },
  { tz: 'Asia/Tokyo', zh: '东京' },
  { tz: 'America/Vancouver', zh: '温哥华' },
  { tz: 'America/New_York', zh: '纽约' },
  { tz: 'Europe/London', zh: '伦敦' },
  { tz: 'Europe/Paris', zh: '巴黎' },
  { tz: 'Australia/Sydney', zh: '悉尼' },
  { tz: 'Asia/Singapore', zh: '新加坡' },
];

/**
 * Slim smoked-glass 3-city world clock dock sitting cleanly inside the left tabletop zone.
 * Reacts subtly to the warm left architect lamp and keeps crisp WCAG contrast.
 */
export function WorldClocksRow({ isLampOn = true, className }: WorldClocksRowProps) {
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['world-clocks']));
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const clock24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);
  const updateWorldClock = useWorkspaceStore((s) => s.updateWorldClock);
  const { t } = useI18n();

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
      if (e.key === 'Escape') {
        e.preventDefault();
        setEditingId(null);
      }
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
      <div
        className={cn(
          'flex items-center gap-1 rounded-[14px] border bg-[#0b0d12]/88 px-2.5 py-1.5 backdrop-blur-xl transition-shadow duration-200',
          isLampOn
            ? 'border-amber-100/20 shadow-[0_14px_26px_-8px_rgba(0,0,0,0.82),0_3px_8px_-1px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,232,196,0.34),inset_0_-1px_0_rgba(0,0,0,0.65)]'
            : 'border-white/14 shadow-[0_14px_26px_-8px_rgba(0,0,0,0.82),0_3px_8px_-1px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(0,0,0,0.65)]'
        )}
        style={{
          backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(10,12,16,0) 45%, rgba(0,0,0,0.28) 100%)',
        }}
      >
        {worldClocks.slice(0, 3).map((clock, idx) => {
          const isEditing = editingId === clock.id;
          return (
            <div key={clock.id} className="flex items-center">
              {idx > 0 && (
                <span className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={() => setEditingId((prev) => (prev === clock.id ? null : clock.id))}
                aria-label={`${clock.cityZh}时钟，点击编辑时区与样式`}
                className={cn(
                  'group relative flex flex-col items-center rounded-xl px-1.5 py-0.5 transition-[transform,background-color] duration-150 ease-out hover:bg-white/[0.08] active:scale-[0.98] focus:outline-none',
                  isEditing && 'ring-1 ring-[var(--scene-accent)]'
                )}
              >
                <ClockFace clock={clock} now={now} clock24Hour={clock24Hour} />
              </button>
            </div>
          );
        })}
      </div>

      {editingClock && (
        <ClockEditorPopover
          clock={editingClock}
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
}: {
  clock: WorldClockConfig;
  now: Date;
  clock24Hour: boolean;
}) {
  const parts = formatClockParts(now, clock.timeZone, clock24Hour);

  if (clock.style === 'analog') {
    const { hours, minutes, seconds } = formatClockParts(now, clock.timeZone, true);
    const h = Number(hours) % 12;
    const m = Number(minutes);
    const s = Number(seconds);
    const hourAngle = h * 30 + m * 0.5;
    const minuteAngle = m * 6 + s * 0.1;
    const secondAngle = s * 6;
    return (
      <div className="flex w-[48px] flex-col items-center gap-0.5">
        <div className="relative flex size-[34px] items-center justify-center rounded-full border border-white/22 bg-[#0c0f14]">
          <svg viewBox="0 0 60 60" className="size-full" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={i}
                x1="30"
                y1={i % 3 === 0 ? '6' : '8'}
                x2="30"
                y2="11"
                stroke={i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.32)'}
                strokeWidth={i % 3 === 0 ? '1.8' : '1'}
                strokeLinecap="round"
                transform={`rotate(${i * 30} 30 30)`}
              />
            ))}
            <line x1="30" y1="30" x2="30" y2="18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${hourAngle} 30 30)`} />
            <line x1="30" y1="30" x2="30" y2="13" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${minuteAngle} 30 30)`} />
            <line x1="30" y1="33" x2="30" y2="12" stroke="var(--scene-accent)" strokeWidth="1.1" strokeLinecap="round" transform={`rotate(${secondAngle} 30 30)`} />
          </svg>
        </div>
        <span className="max-w-[46px] truncate text-[9.5px] font-medium text-slate-200">{clock.cityZh}</span>
      </div>
    );
  }

  if (clock.style === 'flip') {
    return (
      <div className="flex w-[60px] flex-col items-center gap-0.5">
        <div className="font-numeric relative flex items-center gap-0.5 rounded-md border border-white/14 bg-[#0b0e13] px-1.5 py-0.5 text-[13px] font-semibold text-white">
          <span>{parts.hours}</span>
          <span className="text-white/40">:</span>
          <span>{parts.minutes}</span>
          <span className="pointer-events-none absolute inset-x-1 top-1/2 h-px bg-black/55" aria-hidden="true" />
        </div>
        <span className="max-w-[56px] truncate text-[9.5px] font-medium text-slate-200">{clock.cityZh}</span>
      </div>
    );
  }

  return (
    <div className="flex min-w-[54px] flex-col items-center px-1 py-0.5">
      <span className="max-w-[54px] truncate text-[9.5px] font-medium text-slate-300">{clock.cityZh}</span>
      <span className="font-numeric text-[14px] font-semibold leading-tight tracking-tight text-white">
        {parts.hours}:{parts.minutes}
      </span>
    </div>
  );
}

function ClockEditorPopover({
  clock,
  labels,
  onUpdate,
  onClose,
}: {
  clock: WorldClockConfig;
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
  const [cityInput, setCityInput] = useState(clock.cityZh);
  const [tzInput, setTzInput] = useState(clock.timeZone);
  const [tzError, setTzError] = useState(false);

  const applyTz = (nextTz: string) => {
    setTzInput(nextTz);
    try {
      new Intl.DateTimeFormat('zh-CN', { timeZone: nextTz }).format(new Date());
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
      aria-label="编辑世界时钟"
      className="anim-glass-enter absolute bottom-full left-0 z-popover mb-2.5 w-[264px] rounded-2xl p-3.5 text-left"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--glass-text)]">
          <Globe className="size-3.5 text-[var(--scene-accent)]" aria-hidden="true" />
          自定义地区时钟
        </span>
        <button
          type="button"
          aria-label={labels.close}
          onClick={onClose}
          className="rounded-lg p-1 text-[var(--glass-text-muted)] hover:bg-white/10 hover:text-white"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mb-2.5 flex flex-wrap gap-1">
        {TIMEZONE_PRESETS.map((preset) => {
          const active = clock.timeZone === preset.tz;
          return (
            <button
              key={preset.tz}
              type="button"
              onClick={() => {
                setCityInput(preset.zh);
                setTzInput(preset.tz);
                setTzError(false);
                onUpdate({ cityZh: preset.zh, timeZone: preset.tz });
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors duration-150',
                active
                  ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                  : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-white/10'
              )}
            >
              {active && <Check className="size-2.5" aria-hidden="true" />}
              {preset.zh}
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
              onUpdate({ cityZh: e.target.value });
            }}
            className="mt-1 h-8 w-full rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 text-xs text-white focus:border-[var(--scene-accent)] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-medium text-[var(--glass-text-muted)]">{labels.tz}</span>
          <input
            type="text"
            value={tzInput}
            onChange={(e) => applyTz(e.target.value)}
            className={cn(
              'font-numeric mt-1 h-8 w-full rounded-lg border bg-[var(--glass-input-bg)] px-2.5 text-xs text-white focus:outline-none',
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
                    ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                    : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-white/10'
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
