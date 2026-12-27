import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Clock,
  Droplets,
  Flame,
  Layers,
  Puzzle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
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

function formatMinutesLabel(minutes: number): string {
  if (minutes <= 0) return '0 分钟';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} 分钟`;
  if (m === 0) return `${h} 小时`;
  return `${h} 小时 ${m} 分`;
}

function formatShortMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = (minutes / 60).toFixed(minutes % 60 === 0 ? 0 : 1);
  return `${h}h`;
}

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-[var(--glass-border-subtle)] bg-white/[0.04]',
  1: 'border-emerald-500/25 bg-emerald-500/22',
  2: 'border-emerald-500/35 bg-emerald-500/42',
  3: 'border-emerald-500/45 bg-emerald-500/66',
  4: 'border-emerald-400/55 bg-emerald-500/90',
};

export function FocusAnalyticsView() {
  const focusLogs = useWorkspaceStore((s) => s.focusLogs);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['focus-analytics']));
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const loadDemoFocusLogs = useWorkspaceStore((s) => s.loadDemoFocusLogs);
  const clearDemoFocusLogs = useWorkspaceStore((s) => s.clearDemoFocusLogs);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const hasDemoLogs = focusLogs.some((l) => l.isDemo);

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

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const offset = i - 6;
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      const dateKey = toDateKey(d);
      const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'short' }).format(d);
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

    let streakDays = 0;
    const startOffset = (minutesByDate.get(today) ?? 0) > 0 ? 0 : -1;
    for (let i = startOffset; i >= -365; i -= 1) {
      const key = addDaysKey(now, i);
      if ((minutesByDate.get(key) ?? 0) > 0) streakDays += 1;
      else break;
    }

    const endOfWeek = new Date(now);
    endOfWeek.setDate(endOfWeek.getDate() + (6 - now.getDay()));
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
            label: new Intl.DateTimeFormat('zh-CN', { month: 'short' }).format(d),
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
          name: profile ? profile.nameZh : '已归档模式',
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
  }, [focusLogs, focusModes]);

  if (!enabled) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <LiquidGlassSurface variant="elevated" className="max-w-md rounded-3xl p-8 text-center">
          <Puzzle className="mx-auto mb-3 size-9 text-[var(--glass-text-muted)]" />
          <h2 className="text-lg font-semibold text-white">专注统计扩展未启用</h2>
          <p className="text-pretty mt-2 text-sm text-[var(--glass-text-secondary)]">
            请前往扩展中心重新启用「专注热力图与统计」模块。
          </p>
          <GlassButton variant="accent" className="mt-5" onClick={() => setActiveRoute('extensions')}>
            前往扩展中心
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

  const weekdayTicks = ['', '一', '', '三', '', '五', ''];

  return (
    <div className="h-full overflow-y-auto glass-scroll px-3 py-3 sm:px-5 sm:py-4">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-balance text-2xl font-semibold tracking-tight text-white">
              专注统计与热力图
            </h1>
            <p className="text-pretty mt-0.5 text-xs text-[var(--glass-text-secondary)]">
              只记录你真实完成的专注区块；首次体验可按需载入演示数据预览图表。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasDemoLogs ? (
              <GlassButton
                size="sm"
                variant="default"
                onClick={() => {
                  clearDemoFocusLogs();
                  pushToast('已清除演示统计数据', 'info');
                }}
              >
                <Trash2 className="size-3.5" />
                <span>演示数据 · 点击清除</span>
              </GlassButton>
            ) : (
              focusLogs.length === 0 && (
                <GlassButton
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    loadDemoFocusLogs();
                    pushToast('已载入演示统计数据（不会混入备份）', 'info');
                  }}
                >
                  <Sparkles className="size-3.5" />
                  <span>载入演示示例数据</span>
                </GlassButton>
              )
            )}
            <GlassPill className="font-numeric px-3 py-1">
              <Layers className="size-3.5" style={{ color: 'var(--scene-accent)' }} />
              累计 {analytics.totalSessionsAll} 次 · {formatMinutesLabel(analytics.totalMinutesAll)}
            </GlassPill>
          </div>
        </header>

        {/* Honest Empty State Prompt (keeps real layout clean while never fabricating history) */}
        {focusLogs.length === 0 && (
          <LiquidGlassSurface variant="frosted" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
            <div className="text-xs text-[var(--glass-text-secondary)]">
              还没有真实专注记录。回到首页书桌完成第 1 个番茄钟，这里就会自动点亮热力图与趋势柱状图。
            </div>
            <GlassButton size="sm" variant="default" onClick={() => setActiveRoute('home')}>
              返回首页书桌
            </GlassButton>
          </LiquidGlassSurface>
        )}

        {/* Top 4 KPI summary cards */}
        <section aria-label="核心专注指标" className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
          <LiquidGlassSurface variant="frosted" className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">今日专注时长</span>
              <Clock className="size-4" style={{ color: 'var(--scene-accent)' }} />
            </div>
            <div className="font-numeric mt-2 text-2xl font-semibold tracking-tight text-white">
              {formatMinutesLabel(analytics.todayMinutes)}
            </div>
            <p className="font-numeric mt-0.5 text-[11px] text-[var(--glass-text-muted)]">
              已完成 {analytics.todaySessions} 次专注
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">本周总专注</span>
              <CalendarDays className="size-4 text-emerald-400" />
            </div>
            <div className="font-numeric mt-2 text-2xl font-semibold tracking-tight text-white">
              {formatMinutesLabel(analytics.weekMinutes)}
            </div>
            <p className="font-numeric mt-0.5 text-[11px] text-[var(--glass-text-muted)]">
              日均 {Math.round(analytics.weekMinutes / 7)} 分钟
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">当前连续打卡</span>
              <Flame className="size-4 text-amber-400" />
            </div>
            <div className="font-numeric mt-2 flex items-baseline gap-1 text-2xl font-semibold tracking-tight text-white">
              <span>{analytics.streakDays}</span>
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">天</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--glass-text-muted)]">
              {analytics.streakPendingToday
                ? '今天完成 1 次即可延续'
                : analytics.streakDays > 0
                  ? '保持稳定节律'
                  : '从今天开启第一轮专注'}
            </p>
          </LiquidGlassSurface>

          <LiquidGlassSurface variant="frosted" className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">今日饮水完成</span>
              <Droplets className="size-4 text-sky-300" />
            </div>
            <div className="font-numeric mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight text-white">
                {hydration.todayCups}/{hydration.dailyGoalCups}
              </span>
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {hydrationPct}%
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/14"
              role="progressbar"
              aria-valuenow={hydrationPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="今日饮水进度"
            >
              <div
                className="h-full rounded-full bg-sky-400/85 transition-transform duration-200 ease-out"
                style={{ transform: `scaleX(${hydrationPct / 100})`, transformOrigin: 'left center' }}
              />
            </div>
          </LiquidGlassSurface>
        </section>

        {/* 16-week Heatmap (compact height so 7-day chart sits cleanly above 1440×900 fold) */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">近 16 周专注贡献热力图</h2>
              <p className="font-numeric mt-0.5 text-[11px] text-[var(--glass-text-muted)]">
                {hoveredCell && !hoveredCell.isFuture
                  ? `${hoveredCell.dateKey} · ${hoveredCell.minutes} 分钟（${hoveredCell.sessions} 次）`
                  : `过去 16 周累计专注 ${formatMinutesLabel(analytics.heatmap16wMinutes)}`}
              </p>
            </div>

            <div className="flex items-center gap-1 text-[10px] text-[var(--glass-text-muted)]">
              <span>少</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span key={lvl} className={cn('size-2.5 rounded-[3px] border', HEATMAP_LEVEL_CLASSES[lvl])} aria-hidden="true" />
              ))}
              <span>多</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1 glass-scroll">
            <div className="flex w-full min-w-[640px] flex-col gap-1">
              <div className="grid w-full grid-cols-[24px_repeat(16,minmax(0,1fr))] items-center gap-1.5 text-[10px] text-[var(--glass-text-muted)]">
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

              <div className="grid w-full grid-cols-[24px_minmax(0,1fr)] gap-1.5">
                <div className="grid grid-rows-7 gap-1 text-[10px] text-[var(--glass-text-muted)]">
                  {weekdayTicks.map((lbl, idx) => (
                    <span key={idx} className="flex items-center justify-end pr-0.5 leading-none">
                      {lbl}
                    </span>
                  ))}
                </div>

                <div
                  className="grid w-full grid-cols-16 gap-1.5"
                  role="grid"
                  aria-label="16周专注热力图"
                  onMouseLeave={() => setHoveredCell(null)}
                >
                  {analytics.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="grid grid-rows-7 gap-1">
                      {week.map((cell) =>
                        cell.isFuture ? (
                          <span key={cell.dateKey} className="h-4 w-full rounded-[4px]" aria-hidden="true" />
                        ) : (
                          <button
                            key={cell.dateKey}
                            type="button"
                            onMouseEnter={() => setHoveredCell(cell)}
                            onFocus={() => setHoveredCell(cell)}
                            onBlur={() => setHoveredCell(null)}
                            aria-label={`${cell.dateKey}: ${cell.minutes} 分钟`}
                            title={`${cell.dateKey} · ${cell.minutes}m`}
                            className={cn(
                              'h-4 w-full rounded-[4px] border transition-transform duration-150 ease-out hover:scale-110 focus-visible:scale-110',
                              HEATMAP_LEVEL_CLASSES[cell.level],
                              cell.isToday && 'ring-1 ring-[var(--scene-accent)]'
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
        </LiquidGlassSurface>

        {/* Bottom 2-column charts — fit cleanly inside 1440×900 viewport */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-4 sm:p-5 lg:col-span-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4" style={{ color: 'var(--scene-accent)' }} />
                <h2 className="text-sm font-semibold text-white">近 7 天专注时长（分钟）</h2>
              </div>
              <span className="font-numeric text-xs text-[var(--glass-text-muted)]">
                峰值 {analytics.maxDayMinutes}m
              </span>
            </div>

            <div className="relative h-44">
              <div
                className="pointer-events-none absolute inset-x-0 bottom-8 top-0 flex flex-col justify-between"
                aria-hidden="true"
              >
                {[1, 0.5, 0].map((mark) => (
                  <div key={mark} className="w-full border-t border-dashed border-white/10" />
                ))}
              </div>

              <div className="relative flex h-full items-end justify-between gap-2 sm:gap-3">
                {analytics.last7Days.map((day) => {
                  const pct =
                    day.minutes > 0
                      ? Math.max(8, Math.round((day.minutes / analytics.maxDayMinutes) * 100))
                      : 0;
                  return (
                    <div key={day.dateKey} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <span className="font-numeric text-[11px] font-medium text-[var(--glass-text-secondary)]">
                        {day.minutes > 0 ? formatShortMinutes(day.minutes) : '0'}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={cn(
                            'w-full max-w-[44px] rounded-t-xl border transition-[transform,opacity] duration-200 ease-out',
                            day.minutes > 0
                              ? 'border-white/20'
                              : 'border-[var(--glass-border-subtle)] bg-white/[0.04]'
                          )}
                          style={{
                            height: day.minutes > 0 ? `${pct}%` : '4px',
                            backgroundColor:
                              day.minutes > 0
                                ? day.isToday
                                  ? 'var(--scene-accent)'
                                  : 'rgba(99, 168, 125, 0.72)'
                                : undefined,
                          }}
                          role="img"
                          aria-label={`${day.monthDay} ${day.weekday}: ${day.minutes} 分钟`}
                          title={`${day.dateKey} · ${day.minutes}m`}
                        />
                      </div>
                      <div className="text-center leading-tight">
                        <div className={cn('text-[11px] font-medium', day.isToday ? 'text-white' : 'text-[var(--glass-text-secondary)]')}>
                          {day.isToday ? '今天' : day.weekday}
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

          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-4 sm:p-5 lg:col-span-2">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">专注模式时长分布</h2>
              <span className="font-numeric text-xs text-[var(--glass-text-muted)]">
                {formatMinutesLabel(analytics.totalMinutesAll)}
              </span>
            </div>

            <div className="space-y-3.5">
              {analytics.modeBreakdown.map((item) => {
                const barScale = Math.max(0.02, item.minutes / analytics.maxModeMinutes);
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-white">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-numeric shrink-0 text-[var(--glass-text-secondary)]">
                        {formatMinutesLabel(item.minutes)} · {item.share}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/12">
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
            </div>
          </LiquidGlassSurface>
        </div>
      </div>
    </div>
  );
}
