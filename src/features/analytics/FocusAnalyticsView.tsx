import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Clock,
  Droplets,
  Flame,
  Layers,
  Puzzle,
} from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { addDaysKey, toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { GlassButton, GlassPill, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

interface HeatmapCell {
  dateKey: string;
  minutes: number;
  sessions: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
}

function getLevel(minutes: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 105) return 3;
  return 4;
}

function formatMinutesLabel(minutes: number, isZh: boolean): string {
  if (minutes <= 0) return isZh ? '0 分钟' : '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return isZh ? `${m} 分钟` : `${m}m`;
  if (m === 0) return isZh ? `${h} 小时` : `${h}h`;
  return isZh ? `${h} 小时 ${m} 分` : `${h}h ${m}m`;
}

function formatShortMinutes(minutes: number, isZh: boolean): string {
  if (minutes < 60) return isZh ? `${minutes}m` : `${minutes}m`;
  const h = (minutes / 60).toFixed(minutes % 60 === 0 ? 0 : 1);
  return `${h}h`;
}

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]',
  1: 'border-emerald-500/25 bg-emerald-500/22',
  2: 'border-emerald-500/35 bg-emerald-500/42',
  3: 'border-emerald-500/45 bg-emerald-500/66',
  4: 'border-emerald-400/55 bg-emerald-500/90',
};

export function FocusAnalyticsView() {
  const { isZh } = useI18n();
  const focusLogs = useWorkspaceStore((s) => s.focusLogs);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['focus-analytics']));
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);

  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const analytics = useMemo(() => {
    const now = new Date();
    const today = toDateKey(now);

    const minutesByDate = new Map<string, number>();
    const sessionsByDate = new Map<string, number>();
    const minutesByMode = new Map<string, number>();
    const sessionsByMode = new Map<string, number>();

    let totalMinutesAll = 0;

    for (const log of focusLogs) {
      totalMinutesAll += log.durationMinutes;
      minutesByDate.set(log.date, (minutesByDate.get(log.date) ?? 0) + log.durationMinutes);
      sessionsByDate.set(log.date, (sessionsByDate.get(log.date) ?? 0) + 1);
      minutesByMode.set(
        log.focusModeId,
        (minutesByMode.get(log.focusModeId) ?? 0) + log.durationMinutes
      );
      sessionsByMode.set(log.focusModeId, (sessionsByMode.get(log.focusModeId) ?? 0) + 1);
    }

    const todayMinutes = minutesByDate.get(today) ?? 0;
    const todaySessions = sessionsByDate.get(today) ?? 0;

    // Last 7 days (including today)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const offset = i - 6;
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      const dateKey = toDateKey(d);
      const weekday = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
        weekday: 'short',
      }).format(d);
      const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;
      return {
        dateKey,
        weekday,
        monthDay,
        minutes: minutesByDate.get(dateKey) ?? 0,
        sessions: sessionsByDate.get(dateKey) ?? 0,
        isToday: offset === 0,
      };
    });

    const weekMinutes = last7Days.reduce((sum, day) => sum + day.minutes, 0);
    const maxDayMinutes = Math.max(30, ...last7Days.map((d) => d.minutes));

    // Current consecutive streak
    let streakDays = 0;
    const startOffset = (minutesByDate.get(today) ?? 0) > 0 ? 0 : -1;
    for (let i = startOffset; i >= -365; i -= 1) {
      const key = addDaysKey(now, i);
      if ((minutesByDate.get(key) ?? 0) > 0) {
        streakDays += 1;
      } else {
        break;
      }
    }

    // 16-week GitHub-style calendar grid (Sunday-Saturday columns)
    const endOfWeek = new Date(now);
    const dayOfWeek = now.getDay(); // 0 = Sun
    endOfWeek.setDate(endOfWeek.getDate() + (6 - dayOfWeek));

    const startOfGrid = new Date(endOfWeek);
    startOfGrid.setDate(startOfGrid.getDate() - (16 * 7 - 1));

    const weeks: HeatmapCell[][] = [];
    const monthLabels: Array<{ col: number; label: string }> = [];
    let lastMonth = -1;

    for (let w = 0; w < 16; w += 1) {
      const col: HeatmapCell[] = [];
      for (let r = 0; r < 7; r += 1) {
        const d = new Date(startOfGrid);
        d.setDate(startOfGrid.getDate() + w * 7 + r);
        const dateKey = toDateKey(d);
        const isFuture = d > now && dateKey !== today;
        const minutes = isFuture ? 0 : (minutesByDate.get(dateKey) ?? 0);
        const sessions = isFuture ? 0 : (sessionsByDate.get(dateKey) ?? 0);

        if (r === 0 && d.getMonth() !== lastMonth) {
          lastMonth = d.getMonth();
          monthLabels.push({
            col: w,
            label: new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
              month: 'short',
            }).format(d),
          });
        }

        col.push({
          dateKey,
          minutes,
          sessions,
          level: isFuture ? 0 : getLevel(minutes),
          isToday: dateKey === today,
          isFuture,
        });
      }
      weeks.push(col);
    }

    const heatmap16wMinutes = weeks
      .flat()
      .reduce((sum, cell) => sum + (cell.isFuture ? 0 : cell.minutes), 0);

    // Focus mode breakdown
    const modeIds = new Set<string>([
      ...focusModes.map((m) => m.id),
      ...Array.from(minutesByMode.keys()),
    ]);
    const modeBreakdown = Array.from(modeIds)
      .map((modeId) => {
        const profile = focusModes.find((m) => m.id === modeId);
        const minutes = minutesByMode.get(modeId) ?? 0;
        const sessions = sessionsByMode.get(modeId) ?? 0;
        return {
          id: modeId,
          name: profile
            ? isZh
              ? profile.nameZh
              : profile.nameEn
            : isZh
              ? '已归档模式'
              : 'Archived Mode',
          color: profile?.color ?? '#64748b',
          minutes,
          sessions,
          share: totalMinutesAll > 0 ? Math.round((minutes / totalMinutesAll) * 100) : 0,
        };
      })
      .filter((entry) => entry.minutes > 0 || focusModes.some((m) => m.id === entry.id))
      .sort((a, b) => b.minutes - a.minutes);

    const maxModeMinutes = Math.max(1, ...modeBreakdown.map((m) => m.minutes));

    return {
      today,
      todayMinutes,
      todaySessions,
      weekMinutes,
      streakDays,
      streakPendingToday: (minutesByDate.get(today) ?? 0) === 0 && streakDays > 0,
      last7Days,
      maxDayMinutes,
      weeks,
      monthLabels,
      heatmap16wMinutes,
      modeBreakdown,
      maxModeMinutes,
      totalMinutesAll,
      totalSessionsAll: focusLogs.length,
    };
  }, [focusLogs, focusModes, isZh]);

  if (!enabled) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <LiquidGlassSurface variant="elevated" className="max-w-md rounded-3xl p-8 text-center">
          <Puzzle className="mx-auto mb-3 size-9 text-[var(--glass-text-muted)]" />
          <h2 className="text-lg font-semibold text-[var(--glass-text)]">
            {isZh ? '专注统计扩展未启用' : 'Focus Analytics Disabled'}
          </h2>
          <p className="text-pretty mt-2 text-sm text-[var(--glass-text-secondary)]">
            {isZh
              ? '请前往扩展中心重新启用「专注热力图与统计」模块。'
              : 'Enable "Focus Heatmap & Analytics" in the Extension Center to view your stats.'}
          </p>
          <GlassButton
            variant="accent"
            className="mt-5"
            onClick={() => setActiveRoute('extensions')}
          >
            {isZh ? '前往扩展中心' : 'Open Extensions'}
          </GlassButton>
        </LiquidGlassSurface>
      </div>
    );
  }

  const hydrationPct = Math.min(
    100,
    hydration.dailyGoalCups > 0
      ? Math.round((hydration.todayCups / hydration.dailyGoalCups) * 100)
      : 0
  );

  const weekdayTicks = isZh
    ? ['', '一', '', '三', '', '五', '']
    : ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <div className="h-full overflow-y-auto glass-scroll p-5 sm:p-7 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-balance text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
              {isZh ? '专注统计与热力图' : 'Focus Analytics'}
            </h1>
            <p className="text-pretty mt-1 text-sm text-[var(--glass-text-secondary)]">
              {isZh
                ? '回看每日专注节律、连续打卡轨迹与不同模式的投入分布。'
                : 'Review your daily focus rhythm, study streak, and time spent per focus mode.'}
            </p>
          </div>
          <GlassPill className="font-numeric px-3 py-1">
            <Layers className="size-3.5" style={{ color: 'var(--scene-accent)' }} />
            {isZh
              ? `累计 ${analytics.totalSessionsAll} 个专注区块 · ${formatMinutesLabel(analytics.totalMinutesAll, isZh)}`
              : `${analytics.totalSessionsAll} sessions · ${formatMinutesLabel(analytics.totalMinutesAll, isZh)} total`}
          </GlassPill>
        </header>

        {/* Top 4 KPI summary cards */}
        <section
          aria-label={isZh ? '核心专注指标' : 'Key Focus Metrics'}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '今日专注时长' : "Today's Focus"}
              </span>
              <span
                className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
                style={{ color: 'var(--scene-accent)' }}
              >
                <Clock className="size-4" />
              </span>
            </div>
            <div className="font-numeric mt-3 text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
              {formatMinutesLabel(analytics.todayMinutes, isZh)}
            </div>
            <p className="font-numeric mt-1 text-xs text-[var(--glass-text-muted)]">
              {isZh
                ? `已完成 ${analytics.todaySessions} 次专注`
                : `${analytics.todaySessions} sessions completed`}
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '本周总专注' : 'Weekly Total'}
              </span>
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-emerald-400">
                <CalendarDays className="size-4" />
              </span>
            </div>
            <div className="font-numeric mt-3 text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
              {formatMinutesLabel(analytics.weekMinutes, isZh)}
            </div>
            <p className="font-numeric mt-1 text-xs text-[var(--glass-text-muted)]">
              {isZh
                ? `日均 ${Math.round(analytics.weekMinutes / 7)} 分钟`
                : `Avg ${Math.round(analytics.weekMinutes / 7)}m / day`}
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '当前连续打卡' : 'Current Streak'}
              </span>
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-amber-400">
                <Flame className="size-4" />
              </span>
            </div>
            <div className="font-numeric mt-3 flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
              <span>{analytics.streakDays}</span>
              <span className="text-sm font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '天' : analytics.streakDays === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--glass-text-muted)]">
              {analytics.streakPendingToday
                ? isZh
                  ? '今天完成 1 次即可延续'
                  : 'Complete 1 session to keep it going'
                : isZh
                  ? '保持稳定节律'
                  : 'Steady momentum'}
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '今日饮水完成' : 'Hydration Goal'}
              </span>
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-sky-400">
                <Droplets className="size-4" />
              </span>
            </div>
            <div className="font-numeric mt-3 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
                {hydration.todayCups}/{hydration.dailyGoalCups}
              </span>
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {hydrationPct}%
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--glass-divider)]"
              role="progressbar"
              aria-valuenow={hydrationPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={isZh ? '今日饮水进度' : 'Today hydration progress'}
            >
              <div
                className="h-full rounded-full bg-sky-400/85 transition-transform duration-200 ease-out"
                style={{
                  transform: `scaleX(${hydrationPct / 100})`,
                  transformOrigin: 'left center',
                }}
              />
            </div>
          </LiquidGlassSurface>
        </section>

        {/* 16-week GitHub-style Contribution Heatmap */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--glass-text)]">
                {isZh ? '近 16 周专注贡献热力图' : '16-Week Focus Heatmap'}
              </h2>
              <p className="font-numeric mt-0.5 text-xs text-[var(--glass-text-muted)]">
                {hoveredCell && !hoveredCell.isFuture
                  ? isZh
                    ? `${hoveredCell.dateKey} · ${hoveredCell.minutes} 分钟（${hoveredCell.sessions} 次）`
                    : `${hoveredCell.dateKey} · ${hoveredCell.minutes} min (${hoveredCell.sessions} sessions)`
                  : isZh
                    ? `过去 16 周累计专注 ${formatMinutesLabel(analytics.heatmap16wMinutes, isZh)}`
                    : `${formatMinutesLabel(analytics.heatmap16wMinutes, isZh)} logged over the last 16 weeks`}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[var(--glass-text-muted)]">
              <span>{isZh ? '少' : 'Less'}</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={cn(
                    'size-3 rounded-[4px] border',
                    HEATMAP_LEVEL_CLASSES[lvl]
                  )}
                  aria-hidden="true"
                />
              ))}
              <span>{isZh ? '多' : 'More'}</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1 glass-scroll">
            <div className="flex w-full min-w-[640px] flex-col gap-1.5">
              {/* Month labels aligned with columns */}
              <div className="grid w-full grid-cols-[28px_repeat(16,minmax(0,1fr))] items-center gap-2 text-[10px] text-[var(--glass-text-muted)]">
                <span />
                {analytics.weeks.map((_, colIdx) => {
                  const found = analytics.monthLabels.find((m) => m.col === colIdx);
                  return (
                    <span key={colIdx} className="truncate leading-none">
                      {found?.label ?? ''}
                    </span>
                  );
                })}
              </div>

              <div className="grid w-full grid-cols-[28px_minmax(0,1fr)] gap-2">
                {/* Weekday ticks */}
                <div className="grid grid-rows-7 gap-1.5 text-[10px] text-[var(--glass-text-muted)]">
                  {weekdayTicks.map((lbl, idx) => (
                    <span key={idx} className="flex items-center justify-end pr-1 leading-none">
                      {lbl}
                    </span>
                  ))}
                </div>

                {/* 16 weeks x 7 days fluid full-width grid */}
                <div
                  className="grid w-full grid-cols-16 gap-2"
                  role="grid"
                  aria-label={isZh ? '16周专注热力图' : '16-week focus contribution grid'}
                  onMouseLeave={() => setHoveredCell(null)}
                >
                  {analytics.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                      {week.map((cell) =>
                        cell.isFuture ? (
                          <span
                            key={cell.dateKey}
                            className="h-5 w-full rounded-[6px] border border-transparent"
                            aria-hidden="true"
                          />
                        ) : (
                          <button
                            key={cell.dateKey}
                            type="button"
                            onMouseEnter={() => setHoveredCell(cell)}
                            onFocus={() => setHoveredCell(cell)}
                            onBlur={() => setHoveredCell(null)}
                            aria-label={
                              isZh
                                ? `${cell.dateKey}: ${cell.minutes} 分钟`
                                : `${cell.dateKey}: ${cell.minutes} minutes`
                            }
                            title={`${cell.dateKey} · ${cell.minutes}m`}
                            className={cn(
                              'h-5 w-full rounded-[6px] border transition-transform duration-150 ease-out hover:scale-110 focus-visible:scale-110',
                              HEATMAP_LEVEL_CLASSES[cell.level],
                              cell.isToday && 'ring-1 ring-[var(--scene-accent)] ring-offset-1 ring-offset-transparent'
                            )}
                          />
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {hoveredCell && !hoveredCell.isFuture && (
            <div className="mt-3 flex items-center gap-2 text-xs text-[var(--glass-text-secondary)]">
              <span
                className={cn(
                  'size-2.5 rounded-sm border',
                  HEATMAP_LEVEL_CLASSES[hoveredCell.level]
                )}
              />
              <span className="font-numeric">
                {hoveredCell.dateKey}: {formatMinutesLabel(hoveredCell.minutes, isZh)}
              </span>
              <span className="font-numeric text-[var(--glass-text-muted)]">
                ({isZh ? `${hoveredCell.sessions} 个番茄` : `${hoveredCell.sessions} sessions`})
              </span>
            </div>
          )}
        </LiquidGlassSurface>

        {/* Bottom 2-column charts */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {/* Last 7 days vertical bar chart */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6 lg:col-span-3">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4" style={{ color: 'var(--scene-accent)' }} />
                <h2 className="text-sm font-semibold text-[var(--glass-text)]">
                  {isZh ? '近 7 天专注时长（分钟）' : 'Last 7 Days (minutes)'}
                </h2>
              </div>
              <span className="font-numeric text-xs text-[var(--glass-text-muted)]">
                {isZh ? `峰值 ${analytics.maxDayMinutes}m` : `Peak ${analytics.maxDayMinutes}m`}
              </span>
            </div>

            <div className="relative h-52">
              {/* Subtle reference lines */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 bottom-8 flex flex-col justify-between"
                aria-hidden="true"
              >
                {[1, 0.5, 0].map((mark) => (
                  <div
                    key={mark}
                    className="w-full border-t border-dashed border-[var(--glass-divider)]"
                  />
                ))}
              </div>

              <div className="relative flex h-full items-end justify-between gap-2 sm:gap-3.5">
                {analytics.last7Days.map((day) => {
                  const pct =
                    day.minutes > 0
                      ? Math.max(8, Math.round((day.minutes / analytics.maxDayMinutes) * 100))
                      : 0;
                  return (
                    <div
                      key={day.dateKey}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="font-numeric text-[11px] font-medium text-[var(--glass-text-secondary)]">
                        {day.minutes > 0 ? formatShortMinutes(day.minutes, isZh) : '0'}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={cn(
                            'w-full max-w-[44px] rounded-t-xl border transition-[transform,opacity] duration-200 ease-out',
                            day.minutes > 0
                              ? 'border-white/20'
                              : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]'
                          )}
                          style={{
                            height: day.minutes > 0 ? `${pct}%` : '4px',
                            backgroundColor:
                              day.minutes > 0
                                ? day.isToday
                                  ? 'var(--scene-accent)'
                                  : 'rgba(95, 163, 120, 0.72)'
                                : undefined,
                          }}
                          role="img"
                          aria-label={
                            isZh
                              ? `${day.monthDay} ${day.weekday}: ${day.minutes} 分钟`
                              : `${day.monthDay} ${day.weekday}: ${day.minutes} minutes`
                          }
                          title={`${day.dateKey} · ${day.minutes}m`}
                        />
                      </div>
                      <div className="text-center leading-tight">
                        <div
                          className={cn(
                            'text-[11px] font-medium',
                            day.isToday
                              ? 'text-[var(--glass-text)]'
                              : 'text-[var(--glass-text-secondary)]'
                          )}
                        >
                          {day.isToday ? (isZh ? '今天' : 'Today') : day.weekday}
                        </div>
                        <div className="font-numeric text-[10px] text-[var(--glass-text-muted)]">
                          {day.monthDay}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </LiquidGlassSurface>

          {/* Focus Mode breakdown */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6 lg:col-span-2">
            <div className="mb-5 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--glass-text)]">
                {isZh ? '专注模式时长分布' : 'Breakdown by Mode'}
              </h2>
              <span className="font-numeric text-xs text-[var(--glass-text-muted)]">
                {formatMinutesLabel(analytics.totalMinutesAll, isZh)}
              </span>
            </div>

            <div className="space-y-4">
              {analytics.modeBreakdown.map((item) => {
                const barScale = Math.max(0.02, item.minutes / analytics.maxModeMinutes);
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--glass-text)]">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-numeric shrink-0 text-[var(--glass-text-secondary)]">
                        {formatMinutesLabel(item.minutes, isZh)} · {item.share}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--glass-divider)]">
                      <div
                        className="h-full w-full rounded-full transition-transform duration-200 ease-out"
                        style={{
                          backgroundColor: item.color,
                          opacity: item.minutes > 0 ? 0.85 : 0.2,
                          transform: `scaleX(${item.minutes > 0 ? barScale : 0})`,
                          transformOrigin: 'left center',
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {analytics.modeBreakdown.length === 0 && (
                <p className="py-8 text-center text-xs text-[var(--glass-text-muted)]">
                  {isZh
                    ? '完成首个专注番茄钟后这里将展示模式分布。'
                    : 'Complete your first focus session to see mode distribution.'}
                </p>
              )}
            </div>
          </LiquidGlassSurface>
        </div>
      </div>
    </div>
  );
}
