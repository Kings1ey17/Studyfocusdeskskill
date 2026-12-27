import React, { useMemo, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  FlaskConical,
  Folder,
  GraduationCap,
  Inbox,
  Pencil,
  Plus,
  Star,
  Target,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { LiquidGlassSurface, GlassButton, GlassPill } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { filterTasksBySmartList, useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { ReminderList, ReminderTask, SmartListId, TaskPriority } from '../../types/workspace';

type SelectionKey =
  | { kind: 'smart'; id: SmartListId }
  | { kind: 'list'; id: string };

const MUTED_LIST_COLORS = [
  '#5b8def',
  '#5fa378',
  '#d9913b',
  '#de8352',
  '#c97e91',
  '#7da2d4',
  '#8a9a86',
  '#a68a64',
];

const SMART_LIST_META: Record<
  SmartListId,
  { color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  today: { color: '#5b8def', icon: CalendarDays },
  scheduled: { color: '#de8352', icon: CalendarClock },
  all: { color: '#64748b', icon: Inbox },
  flagged: { color: '#d9913b', icon: Flag },
  completed: { color: '#5fa378', icon: CheckCircle2 },
};

function renderListIcon(icon: ReminderList['icon'], className?: string) {
  switch (icon) {
    case 'book':
      return <BookOpen className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'inbox':
      return <Inbox className={className} />;
    case 'folder':
    default:
      return <Folder className={className} />;
  }
}

function getPriorityMarker(priority: TaskPriority): string | null {
  if (priority === 'low') return '!';
  if (priority === 'medium') return '!!';
  if (priority === 'high') return '!!!';
  return null;
}

function getPriorityBadgeClass(priority: TaskPriority): string {
  switch (priority) {
    case 'high':
      return 'border-rose-400/35 bg-rose-500/15 text-rose-200';
    case 'medium':
      return 'border-amber-400/35 bg-amber-500/15 text-amber-200';
    case 'low':
      return 'border-sky-400/30 bg-sky-500/15 text-sky-200';
    default:
      return '';
  }
}

function parseMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function buildCalendarCells(monthStart: Date): Array<{ date: Date; key: string; inMonth: boolean }> {
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const firstDayWeekday = new Date(year, month, 1).getDay();
  const startOffset = -firstDayWeekday;
  const cells: Array<{ date: Date; key: string; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, month, 1 + startOffset + i);
    cells.push({
      date: d,
      key: toDateKey(d),
      inMonth: d.getMonth() === month,
    });
  }
  return cells;
}

function formatDateLabel(dateKey: string, todayKey: string, isZh: boolean): string {
  if (dateKey === todayKey) return isZh ? '今天' : 'Today';
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const todayYear = Number(todayKey.slice(0, 4));
  if (y === todayYear) return isZh ? `${m}月${d}日` : `${m}/${d}`;
  return dateKey;
}

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}

function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-xs" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 outline-none">
          <LiquidGlassSurface variant="elevated" className="rounded-2xl p-6">
            <AlertDialog.Title className="text-balance text-base font-semibold text-[var(--glass-text)]">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-pretty text-sm text-[var(--glass-text-secondary)]">
              {description}
            </AlertDialog.Description>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <AlertDialog.Cancel asChild>
                <GlassButton variant="default" size="sm">
                  {cancelLabel}
                </GlassButton>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <GlassButton
                  variant="danger"
                  size="sm"
                  onClick={onConfirm}
                >
                  {confirmLabel}
                </GlassButton>
              </AlertDialog.Action>
            </div>
          </LiquidGlassSurface>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

interface TaskEditDraft {
  title: string;
  notes: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  estimatedPomodoros: number;
  listId: string;
}

export function CalendarRemindersView() {
  const { t, isZh } = useI18n();
  const tasks = useWorkspaceStore((s) => s.tasks);
  const reminderLists = useWorkspaceStore((s) => s.reminderLists);
  const activeTaskId = useWorkspaceStore((s) => s.timer.activeTaskId);
  const bindTaskToTimer = useWorkspaceStore((s) => s.bindTaskToTimer);
  const addReminderList = useWorkspaceStore((s) => s.addReminderList);
  const deleteReminderList = useWorkspaceStore((s) => s.deleteReminderList);
  const addTask = useWorkspaceStore((s) => s.addTask);
  const updateTask = useWorkspaceStore((s) => s.updateTask);
  const toggleTaskComplete = useWorkspaceStore((s) => s.toggleTaskComplete);
  const toggleTaskFlag = useWorkspaceStore((s) => s.toggleTaskFlag);
  const deleteTask = useWorkspaceStore((s) => s.deleteTask);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [selection, setSelection] = useState<SelectionKey>({ kind: 'smart', id: 'today' });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => parseMonthStart(new Date()));

  const [quickTitle, setQuickTitle] = useState('');
  const quickInputRef = useRef<HTMLInputElement>(null);

  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(MUTED_LIST_COLORS[0]);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TaskEditDraft | null>(null);

  const [pendingDeleteTask, setPendingDeleteTask] = useState<ReminderTask | null>(null);
  const [pendingDeleteList, setPendingDeleteList] = useState<ReminderList | null>(null);

  const listById = useMemo(() => {
    const map = new Map<string, ReminderList>();
    for (const list of reminderLists) map.set(list.id, list);
    return map;
  }, [reminderLists]);

  const smartCounts = useMemo<Record<SmartListId, number>>(
    () => ({
      today: filterTasksBySmartList(tasks, 'today', todayKey).length,
      scheduled: filterTasksBySmartList(tasks, 'scheduled', todayKey).length,
      all: filterTasksBySmartList(tasks, 'all', todayKey).length,
      flagged: filterTasksBySmartList(tasks, 'flagged', todayKey).length,
      completed: filterTasksBySmartList(tasks, 'completed', todayKey).length,
    }),
    [tasks, todayKey]
  );

  const listCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const task of tasks) {
      if (!task.completed) {
        counts.set(task.listId, (counts.get(task.listId) ?? 0) + 1);
      }
    }
    return counts;
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    let base: ReminderTask[];
    if (selectedDate) {
      base = tasks.filter((item) => item.dueDate === selectedDate);
      if (selection.kind === 'list') {
        base = base.filter((item) => item.listId === selection.id);
      }
    } else if (selection.kind === 'smart') {
      base = filterTasksBySmartList(tasks, selection.id, todayKey);
    } else {
      base = tasks.filter((item) => item.listId === selection.id && !item.completed);
    }

    const priorityRank: Record<TaskPriority, number> = {
      high: 3,
      medium: 2,
      low: 1,
      none: 0,
    };

    return [...base].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (Boolean(a.dueDate) !== Boolean(b.dueDate)) return a.dueDate ? -1 : 1;
      if (a.dueTime && b.dueTime && a.dueTime !== b.dueTime) {
        return a.dueTime.localeCompare(b.dueTime);
      }
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[b.priority] - priorityRank[a.priority];
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [tasks, selection, selectedDate, todayKey]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, { incompleteColors: string[]; hasCompleted: boolean }>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const entry = map.get(task.dueDate) ?? { incompleteColors: [], hasCompleted: false };
      if (task.completed) {
        entry.hasCompleted = true;
      } else {
        const color = listById.get(task.listId)?.color ?? '#5b8def';
        if (entry.incompleteColors.length < 3 && !entry.incompleteColors.includes(color)) {
          entry.incompleteColors.push(color);
        } else if (entry.incompleteColors.length < 3) {
          entry.incompleteColors.push(color);
        }
      }
      map.set(task.dueDate, entry);
    }
    return map;
  }, [tasks, listById]);

  const todayStats = useMemo(() => {
    const todayAll = tasks.filter((item) => item.dueDate === todayKey);
    const done = todayAll.filter((item) => item.completed).length;
    const total = todayAll.length;
    const ratio = total > 0 ? done / total : 0;
    return { done, total, ratio, pct: Math.round(ratio * 100) };
  }, [tasks, todayKey]);

  const calendarCells = useMemo(() => buildCalendarCells(calendarMonth), [calendarMonth]);

  const monthHeaderLabel = useMemo(() => {
    const y = calendarMonth.getFullYear();
    const m = calendarMonth.getMonth() + 1;
    if (isZh) return `${y}年 ${m}月`;
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
      calendarMonth
    );
  }, [calendarMonth, isZh]);

  const weekdayLabels = useMemo(
    () => (isZh ? ['日', '一', '二', '三', '四', '五', '六'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']),
    [isZh]
  );

  const activeHeader = useMemo(() => {
    if (selection.kind === 'list') {
      const found = listById.get(selection.id);
      if (found) {
        return {
          title: isZh ? found.nameZh : found.nameEn,
          color: found.color,
          icon: renderListIcon(found.icon, 'size-4 text-white'),
        };
      }
    }
    const id = selection.kind === 'smart' ? selection.id : 'today';
    const meta = SMART_LIST_META[id];
    const Icon = meta.icon;
    const labels: Record<SmartListId, string> = {
      today: t.calendar.smartToday,
      scheduled: t.calendar.smartScheduled,
      all: t.calendar.smartAll,
      flagged: t.calendar.smartFlagged,
      completed: t.calendar.smartCompleted,
    };
    return {
      title: labels[id],
      color: meta.color,
      icon: <Icon className="size-4 text-white" />,
    };
  }, [selection, listById, isZh, t]);

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;

    const dueDate =
      selectedDate ??
      (selection.kind === 'smart' && (selection.id === 'today' || selection.id === 'scheduled')
        ? todayKey
        : null);

    const listId =
      selection.kind === 'list' ? selection.id : reminderLists[0]?.id ?? 'list-study';

    addTask({
      title: trimmed,
      listId,
      dueDate,
      flagged: selection.kind === 'smart' && selection.id === 'flagged',
      estimatedPomodoros: 1,
    });
    setQuickTitle('');
    pushToast(isZh ? '已添加待办提醒' : 'Reminder added', 'success');
  }

  function handleCreateList(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    const id = addReminderList({
      nameZh: trimmed,
      nameEn: trimmed,
      color: newListColor,
      icon: 'folder',
    });
    setNewListName('');
    setCreatingList(false);
    setSelection({ kind: 'list', id });
    setSelectedDate(null);
    pushToast(isZh ? `已创建清单「${trimmed}」` : `Created list "${trimmed}"`, 'success');
  }

  function startEditing(task: ReminderTask) {
    if (editingTaskId === task.id) {
      setEditingTaskId(null);
      setEditDraft(null);
      return;
    }
    setEditingTaskId(task.id);
    setEditDraft({
      title: task.title,
      notes: task.notes,
      dueDate: task.dueDate ?? '',
      dueTime: task.dueTime ?? '',
      priority: task.priority,
      estimatedPomodoros: task.estimatedPomodoros,
      listId: task.listId,
    });
  }

  function commitEdit(taskId: string) {
    if (!editDraft) return;
    const trimmedTitle = editDraft.title.trim();
    if (!trimmedTitle) return;
    updateTask(taskId, {
      title: trimmedTitle,
      notes: editDraft.notes,
      dueDate: editDraft.dueDate || null,
      dueTime: editDraft.dueTime || null,
      priority: editDraft.priority,
      estimatedPomodoros: Math.max(1, Math.min(20, Math.round(editDraft.estimatedPomodoros || 1))),
      listId: editDraft.listId,
    });
    setEditingTaskId(null);
    setEditDraft(null);
    pushToast(isZh ? '已更新任务详情' : 'Reminder updated', 'success');
  }

  function handleBindTask(task: ReminderTask) {
    if (activeTaskId === task.id) {
      bindTaskToTimer(null);
      pushToast(isZh ? '已取消当前专注绑定' : 'Unbound focus task', 'info');
      return;
    }
    bindTaskToTimer(task.id);
    pushToast(
      isZh ? `已设为当前专注：${task.title}` : `Now focusing on: ${task.title}`,
      'success'
    );
  }

  function handleShiftMonth(delta: number) {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function handleJumpToday() {
    const now = new Date();
    setCalendarMonth(parseMonthStart(now));
    setSelectedDate(todayKey);
  }

  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - todayStats.ratio);

  const primarySmartIds: SmartListId[] = ['today', 'scheduled', 'all', 'flagged'];
  const smartLabels: Record<SmartListId, string> = {
    today: t.calendar.smartToday,
    scheduled: t.calendar.smartScheduled,
    all: t.calendar.smartAll,
    flagged: t.calendar.smartFlagged,
    completed: t.calendar.smartCompleted,
  };

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-1 gap-4 p-4 lg:grid-cols-[260px_minmax(0,1fr)_280px] xl:grid-cols-[280px_minmax(0,1fr)_300px]">
      {/* Left Column: Smart Lists & Custom Lists */}
      <LiquidGlassSurface
        variant="frosted"
        className="flex min-h-0 flex-col overflow-hidden rounded-3xl p-4"
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-balance text-sm font-semibold tracking-tight text-[var(--glass-text)]">
            {t.calendar.title}
          </h2>
          <GlassPill className="font-numeric tabular-nums">
            {smartCounts.all}
          </GlassPill>
        </div>

        <div className="glass-scroll min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
          {/* 2x2 Smart List Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {primarySmartIds.map((id) => {
              const meta = SMART_LIST_META[id];
              const Icon = meta.icon;
              const isActive = selection.kind === 'smart' && selection.id === id && !selectedDate;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelection({ kind: 'smart', id });
                    setSelectedDate(null);
                  }}
                  aria-pressed={isActive}
                  className={cn(
                    'flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition-[transform,opacity,background-color,border-color] duration-150 ease-out active:scale-[0.98]',
                    isActive
                      ? 'border-white/35 bg-[var(--glass-surface-active)] shadow-sm'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]'
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="flex size-7 items-center justify-center rounded-full shadow-xs"
                      style={{ backgroundColor: meta.color }}
                    >
                      <Icon className="size-3.5 text-white" />
                    </span>
                    <span className="font-numeric text-xl font-semibold leading-none tabular-nums text-[var(--glass-text)]">
                      {smartCounts[id]}
                    </span>
                  </div>
                  <span className="mt-2.5 truncate text-xs font-medium text-[var(--glass-text-secondary)]">
                    {smartLabels[id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Completed Smart Card */}
          {(() => {
            const meta = SMART_LIST_META.completed;
            const Icon = meta.icon;
            const isActive =
              selection.kind === 'smart' && selection.id === 'completed' && !selectedDate;
            return (
              <button
                type="button"
                onClick={() => {
                  setSelection({ kind: 'smart', id: 'completed' });
                  setSelectedDate(null);
                }}
                aria-pressed={isActive}
                className={cn(
                  'flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 transition-[transform,opacity,background-color,border-color] duration-150 ease-out active:scale-[0.99]',
                  isActive
                    ? 'border-white/35 bg-[var(--glass-surface-active)]'
                    : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="flex size-7 items-center justify-center rounded-full"
                    style={{ backgroundColor: meta.color }}
                  >
                    <Icon className="size-3.5 text-white" />
                  </span>
                  <span className="text-xs font-medium text-[var(--glass-text)]">
                    {smartLabels.completed}
                  </span>
                </span>
                <span className="font-numeric text-sm font-semibold tabular-nums text-[var(--glass-text-secondary)]">
                  {smartCounts.completed}
                </span>
              </button>
            );
          })()}

          {/* Custom Lists Section */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--glass-text-muted)]">
                {t.calendar.myLists}
              </span>
              <button
                type="button"
                onClick={() => setCreatingList((v) => !v)}
                aria-label={t.calendar.newList}
                className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
              >
                <Plus className="size-3" />
                {t.calendar.newList}
              </button>
            </div>

            <div className="space-y-1">
              {reminderLists.map((list) => {
                const isActive = selection.kind === 'list' && selection.id === list.id;
                const count = listCounts.get(list.id) ?? 0;
                const label = isZh ? list.nameZh : list.nameEn;
                return (
                  <div
                    key={list.id}
                    className={cn(
                      'group flex items-center gap-1 rounded-xl border pr-1 transition-colors duration-150',
                      isActive
                        ? 'border-white/25 bg-[var(--glass-surface-active)]'
                        : 'border-transparent hover:bg-[var(--glass-surface-hover)]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelection({ kind: 'list', id: list.id })}
                      aria-pressed={isActive}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left"
                    >
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: list.color }}
                      >
                        {renderListIcon(list.icon, 'size-3.5 text-white')}
                      </span>
                      <span className="truncate text-xs font-medium text-[var(--glass-text)]">
                        {label}
                      </span>
                      <span className="font-numeric ml-auto text-xs tabular-nums text-[var(--glass-text-muted)]">
                        {count}
                      </span>
                    </button>
                    {reminderLists.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteList(list)}
                        aria-label={
                          isZh ? `删除清单 ${label}` : `Delete list ${label}`
                        }
                        className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] opacity-0 transition-[opacity,background-color,color] duration-150 hover:bg-rose-500/20 hover:text-rose-200 focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {creatingList && (
              <form
                onSubmit={handleCreateList}
                className="mt-2.5 space-y-2.5 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-3"
              >
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder={isZh ? '输入清单名称…' : 'List name…'}
                  aria-label={isZh ? '新清单名称' : 'New list name'}
                  autoFocus
                  className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-2.5 py-1.5 text-xs text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {MUTED_LIST_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewListColor(hex)}
                      aria-label={isZh ? `选择颜色 ${hex}` : `Select color ${hex}`}
                      aria-pressed={newListColor === hex}
                      className={cn(
                        'size-5 rounded-full border transition-transform duration-150',
                        newListColor === hex
                          ? 'scale-110 border-white shadow-xs'
                          : 'border-white/20 opacity-80 hover:opacity-100'
                      )}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCreatingList(false);
                      setNewListName('');
                    }}
                  >
                    {t.common.cancel}
                  </GlassButton>
                  <GlassButton
                    type="submit"
                    size="sm"
                    variant="accent"
                    disabled={!newListName.trim()}
                  >
                    {t.common.add}
                  </GlassButton>
                </div>
              </form>
            )}
          </div>
        </div>
      </LiquidGlassSurface>

      {/* Main Column: Header, Quick Add & Reminder Tasks */}
      <LiquidGlassSurface
        variant="frosted"
        className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl p-5"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-divider)] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-2xl shadow-xs"
              style={{ backgroundColor: activeHeader.color }}
            >
              {activeHeader.icon}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-balance text-lg font-semibold tracking-tight text-[var(--glass-text)]">
                {selectedDate
                  ? isZh
                    ? `${formatDateLabel(selectedDate, todayKey, true)} 的日程`
                    : `Tasks for ${formatDateLabel(selectedDate, todayKey, false)}`
                  : activeHeader.title}
              </h1>
              <p className="text-xs text-[var(--glass-text-muted)]">
                {selectedDate && selection.kind === 'list'
                  ? `${activeHeader.title} · `
                  : ''}
                <span className="font-numeric tabular-nums">{visibleTasks.length}</span>{' '}
                {isZh ? '项提醒' : visibleTasks.length === 1 ? 'reminder' : 'reminders'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--scene-accent)]/45 bg-[var(--scene-accent-soft)] px-3 py-1 text-xs font-medium text-[var(--glass-text)] transition-colors duration-150 hover:brightness-105"
              >
                <span className="font-numeric tabular-nums">{selectedDate}</span>
                <span>{t.calendar.clearDate}</span>
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Inline Quick-Add */}
        <form onSubmit={handleQuickAdd} className="mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Plus className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--glass-text-muted)]" />
            <input
              ref={quickInputRef}
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={t.calendar.addTaskPlaceholder}
              aria-label={t.calendar.addTaskPlaceholder}
              className="h-10 w-full rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] pl-9 pr-3 text-sm text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
            />
          </div>
          <GlassButton
            type="submit"
            variant="accent"
            className="h-10 shrink-0 rounded-2xl px-4"
            disabled={!quickTitle.trim()}
          >
            {t.common.add}
          </GlassButton>
        </form>

        {/* Task List */}
        <div className="glass-scroll mt-4 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {visibleTasks.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]/50 px-6 py-10 text-center">
              <CheckCircle2 className="size-9 text-[var(--glass-text-muted)] opacity-70" />
              <p className="mt-3 text-pretty text-sm text-[var(--glass-text-secondary)]">
                {t.calendar.noTasks}
              </p>
              <GlassButton
                variant="default"
                size="sm"
                className="mt-4"
                onClick={() => {
                  if (selectedDate) {
                    setSelectedDate(null);
                  } else {
                    quickInputRef.current?.focus();
                  }
                }}
              >
                {selectedDate
                  ? t.calendar.clearDate
                  : isZh
                    ? '立即添加任务'
                    : 'Add your first task'}
              </GlassButton>
            </div>
          ) : (
            visibleTasks.map((task) => {
              const list = listById.get(task.listId);
              const accentColor = list?.color ?? '#5b8def';
              const isFocused = activeTaskId === task.id;
              const isEditing = editingTaskId === task.id && editDraft !== null;
              const priorityMarker = getPriorityMarker(task.priority);
              const isOverdue = Boolean(task.dueDate && task.dueDate < todayKey && !task.completed);

              return (
                <div
                  key={task.id}
                  className={cn(
                    'rounded-2xl border p-3.5 transition-[background-color,border-color,opacity] duration-150 ease-out',
                    isFocused
                      ? 'border-[var(--scene-accent)]/60 bg-[var(--scene-accent-soft)]'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]',
                    task.completed && 'opacity-72'
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Apple-style circular completion check button */}
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        task.completed
                          ? isZh
                            ? `标记「${task.title}」为未完成`
                            : `Mark "${task.title}" incomplete`
                          : isZh
                            ? `标记「${task.title}」为已完成`
                            : `Mark "${task.title}" complete`
                      }
                      aria-pressed={task.completed}
                      className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-90"
                      style={{
                        borderColor: task.completed ? accentColor : 'rgba(255,255,255,0.42)',
                        backgroundColor: task.completed ? accentColor : 'transparent',
                      }}
                    >
                      {task.completed && <Check className="size-3 text-white" strokeWidth={3} />}
                    </button>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {priorityMarker && (
                          <span
                            className={cn(
                              'font-numeric rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums',
                              getPriorityBadgeClass(task.priority)
                            )}
                          >
                            {priorityMarker}
                          </span>
                        )}
                        <span
                          className={cn(
                            'text-sm font-medium leading-snug text-[var(--glass-text)]',
                            task.completed && 'line-through text-[var(--glass-text-muted)]'
                          )}
                        >
                          {task.title}
                        </span>
                        {isFocused && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--scene-accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                            <Target className="size-2.5" />
                            {t.calendar.boundActive}
                          </span>
                        )}
                      </div>

                      {task.notes && (
                        <p className="mt-1 line-clamp-2 text-pretty text-xs text-[var(--glass-text-secondary)]">
                          {task.notes}
                        </p>
                      )}

                      {/* Badges Row */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--glass-text-muted)]">
                        {(task.dueDate || task.dueTime) && (
                          <span
                            className={cn(
                              'font-numeric inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 tabular-nums',
                              isOverdue
                                ? 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                                : 'border-[var(--glass-border-subtle)] bg-black/10 text-[var(--glass-text-secondary)]'
                            )}
                          >
                            <Clock className="size-3" />
                            {task.dueDate ? formatDateLabel(task.dueDate, todayKey, isZh) : ''}
                            {task.dueTime ? ` ${task.dueTime}` : ''}
                          </span>
                        )}

                        <span className="font-numeric inline-flex items-center gap-1 rounded-lg border border-[var(--glass-border-subtle)] bg-black/10 px-2 py-0.5 tabular-nums text-[var(--glass-text-secondary)]">
                          <Timer className="size-3" />
                          {task.completedPomodoros}/{task.estimatedPomodoros}
                        </span>

                        {list && selection.kind === 'smart' && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--glass-border-subtle)] bg-black/10 px-2 py-0.5 text-[var(--glass-text-secondary)]">
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: list.color }}
                            />
                            {isZh ? list.nameZh : list.nameEn}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 items-center gap-1">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => handleBindTask(task)}
                          className={cn(
                            'hidden h-7 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-95 sm:inline-flex',
                            isFocused
                              ? 'border-[var(--scene-accent)] bg-[var(--scene-accent)] text-white'
                              : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                          )}
                        >
                          <Target className="size-3" />
                          <span>
                            {isFocused ? t.calendar.boundActive : t.calendar.bindToPomodoro}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleTaskFlag(task.id)}
                        aria-label={
                          task.flagged
                            ? isZh
                              ? '取消旗标'
                              : 'Remove flag'
                            : isZh
                              ? '添加旗标'
                              : 'Flag task'
                        }
                        aria-pressed={task.flagged}
                        className={cn(
                          'flex size-7 items-center justify-center rounded-xl transition-colors duration-150',
                          task.flagged
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-[var(--glass-text-muted)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                        )}
                      >
                        <Flag className="size-3.5" fill={task.flagged ? 'currentColor' : 'none'} />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditing(task)}
                        aria-label={isZh ? '编辑任务' : 'Edit task'}
                        aria-expanded={isEditing}
                        className={cn(
                          'flex size-7 items-center justify-center rounded-xl transition-colors duration-150',
                          isEditing
                            ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                            : 'text-[var(--glass-text-muted)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                        )}
                      >
                        <Pencil className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPendingDeleteTask(task)}
                        aria-label={isZh ? `删除任务 ${task.title}` : `Delete task ${task.title}`}
                        className="flex size-7 items-center justify-center rounded-xl text-[var(--glass-text-muted)] transition-colors duration-150 hover:bg-rose-500/20 hover:text-rose-200"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Mobile bind focus button */}
                  {!task.completed && (
                    <div className="mt-2.5 pl-8 sm:hidden">
                      <button
                        type="button"
                        onClick={() => handleBindTask(task)}
                        className={cn(
                          'inline-flex h-7 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium transition-colors duration-150',
                          isFocused
                            ? 'border-[var(--scene-accent)] bg-[var(--scene-accent)] text-white'
                            : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]'
                        )}
                      >
                        <Target className="size-3" />
                        <span>
                          {isFocused ? t.calendar.boundActive : t.calendar.bindToPomodoro}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Inline Edit Drawer */}
                  {isEditing && editDraft && (
                    <div className="mt-3 space-y-3 border-t border-[var(--glass-divider)] pt-3">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <label className="space-y-1 sm:col-span-2">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '标题' : 'Title'}
                          </span>
                          <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, title: e.target.value })
                            }
                            className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          />
                        </label>

                        <label className="space-y-1 sm:col-span-2">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '备注' : 'Notes'}
                          </span>
                          <textarea
                            rows={2}
                            value={editDraft.notes}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, notes: e.target.value })
                            }
                            className="w-full resize-none rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '日期' : 'Date'}
                          </span>
                          <input
                            type="date"
                            value={editDraft.dueDate}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, dueDate: e.target.value })
                            }
                            className="font-numeric w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-3 py-1.5 text-xs tabular-nums text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '时间' : 'Time'}
                          </span>
                          <input
                            type="time"
                            value={editDraft.dueTime}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, dueTime: e.target.value })
                            }
                            className="font-numeric w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-3 py-1.5 text-xs tabular-nums text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '优先级' : 'Priority'}
                          </span>
                          <select
                            value={editDraft.priority}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                priority: e.target.value as TaskPriority,
                              })
                            }
                            className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/20 px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          >
                            <option value="none">{t.calendar.priorityNone}</option>
                            <option value="low">{t.calendar.priorityLow} (!)</option>
                            <option value="medium">{t.calendar.priorityMedium} (!!)</option>
                            <option value="high">{t.calendar.priorityHigh} (!!!)</option>
                          </select>
                        </label>

                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '预计番茄数' : 'Est. Pomodoros'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={editDraft.estimatedPomodoros}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                estimatedPomodoros: Number(e.target.value) || 1,
                              })
                            }
                            className="font-numeric w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-3 py-1.5 text-xs tabular-nums text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          />
                        </label>

                        <label className="space-y-1 sm:col-span-2">
                          <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                            {isZh ? '所属清单' : 'List'}
                          </span>
                          <select
                            value={editDraft.listId}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, listId: e.target.value })
                            }
                            className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-black/20 px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                          >
                            {reminderLists.map((item) => (
                              <option key={item.id} value={item.id}>
                                {isZh ? item.nameZh : item.nameEn}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingTaskId(null);
                            setEditDraft(null);
                          }}
                        >
                          {t.common.cancel}
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="accent"
                          onClick={() => commitEdit(task.id)}
                          disabled={!editDraft.title.trim()}
                        >
                          {t.common.save}
                        </GlassButton>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </LiquidGlassSurface>

      {/* Right Column: Interactive Monthly Calendar & Progress Ring */}
      <div className="flex min-h-0 flex-col gap-4">
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-numeric text-sm font-semibold tabular-nums text-[var(--glass-text)]">
              {monthHeaderLabel}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleJumpToday}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
              >
                {t.calendar.smartToday}
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                aria-label={isZh ? '上一月' : 'Previous month'}
                className="flex size-7 items-center justify-center rounded-xl text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                aria-label={isZh ? '下一月' : 'Next month'}
                className="flex size-7 items-center justify-center rounded-xl text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {weekdayLabels.map((label) => (
              <span
                key={label}
                className="py-1 text-[11px] font-medium text-[var(--glass-text-muted)]"
              >
                {label}
              </span>
            ))}

            {calendarCells.map((cell) => {
              const isToday = cell.key === todayKey;
              const isSelected = selectedDate === cell.key;
              const info = tasksByDate.get(cell.key);

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() =>
                    setSelectedDate((prev) => (prev === cell.key ? null : cell.key))
                  }
                  aria-label={cell.key}
                  aria-pressed={isSelected}
                  className={cn(
                    'relative flex h-9 flex-col items-center justify-center rounded-xl text-xs transition-[transform,background-color,border-color,opacity] duration-150 ease-out active:scale-95',
                    cell.inMonth
                      ? 'text-[var(--glass-text)]'
                      : 'text-[var(--glass-text-muted)] opacity-45',
                    isSelected
                      ? 'bg-[var(--scene-accent)] font-semibold text-white shadow-xs'
                      : isToday
                        ? 'border border-[var(--scene-accent)]/70 bg-[var(--scene-accent-soft)] font-semibold'
                        : 'border border-transparent hover:bg-[var(--glass-surface-hover)]'
                  )}
                >
                  <span className="font-numeric leading-none tabular-nums">
                    {cell.date.getDate()}
                  </span>
                  <span className="mt-0.5 flex h-1.5 items-center justify-center gap-0.5">
                    {info?.incompleteColors.map((hex, idx) => (
                      <span
                        key={`${cell.key}-${idx}`}
                        className="size-1 rounded-full"
                        style={{ backgroundColor: isSelected ? '#ffffff' : hex }}
                      />
                    ))}
                    {!info?.incompleteColors.length && info?.hasCompleted && (
                      <span
                        className={cn(
                          'size-1 rounded-full',
                          isSelected ? 'bg-white/75' : 'bg-[var(--glass-text-muted)]/60'
                        )}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--glass-divider)] pt-3">
            <span className="text-[11px] text-[var(--glass-text-muted)]">
              {selectedDate
                ? formatDateLabel(selectedDate, todayKey, isZh)
                : t.calendar.selectDateHint}
            </span>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="shrink-0 rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--glass-text)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)]"
              >
                {t.calendar.clearDate}
              </button>
            )}
          </div>
        </LiquidGlassSurface>

        {/* Today's Circular Completion Progress Ring */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex size-20 shrink-0 items-center justify-center">
              <svg className="size-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-white/15"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--scene-accent)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="font-numeric absolute text-sm font-semibold tabular-nums text-[var(--glass-text)]">
                {todayStats.pct}%
              </span>
            </div>

            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-[var(--glass-text)]">
                {t.calendar.todayProgress}
              </h3>
              <p className="font-numeric mt-1 text-xl font-semibold tabular-nums text-[var(--glass-text)]">
                {todayStats.done}
                <span className="text-sm font-normal text-[var(--glass-text-muted)]">
                  {' '}
                  / {todayStats.total}
                </span>
              </p>
              <p className="mt-1 text-pretty text-[11px] text-[var(--glass-text-muted)]">
                {todayStats.total === 0
                  ? isZh
                    ? '今日暂无截止任务'
                    : 'No tasks due today'
                  : todayStats.done === todayStats.total
                    ? isZh
                      ? '今日目标已全部完成'
                      : 'All tasks completed today'
                    : isZh
                      ? `还有 ${todayStats.total - todayStats.done} 项待完成`
                      : `${todayStats.total - todayStats.done} remaining today`}
              </p>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>

      {/* Delete Task AlertDialog */}
      <ConfirmDeleteDialog
        open={pendingDeleteTask !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteTask(null);
        }}
        title={isZh ? '确认删除这条提醒？' : 'Delete this reminder?'}
        description={
          pendingDeleteTask
            ? isZh
              ? `「${pendingDeleteTask.title}」将被永久移除。`
              : `"${pendingDeleteTask.title}" will be permanently removed.`
            : ''
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (pendingDeleteTask) {
            deleteTask(pendingDeleteTask.id);
            pushToast(isZh ? '已删除提醒' : 'Reminder deleted', 'info');
            setPendingDeleteTask(null);
          }
        }}
      />

      {/* Delete List AlertDialog */}
      <ConfirmDeleteDialog
        open={pendingDeleteList !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteList(null);
        }}
        title={isZh ? '确认删除该清单？' : 'Delete this list?'}
        description={
          pendingDeleteList
            ? (() => {
                const count = tasks.filter((item) => item.listId === pendingDeleteList.id).length;
                const name = isZh ? pendingDeleteList.nameZh : pendingDeleteList.nameEn;
                return isZh
                  ? `删除清单「${name}」将同时移除其中的 ${count} 项任务。`
                  : `Deleting "${name}" will also remove ${count} task${count === 1 ? '' : 's'} inside it.`;
              })()
            : ''
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (pendingDeleteList) {
            const deletedId = pendingDeleteList.id;
            deleteReminderList(deletedId);
            if (selection.kind === 'list' && selection.id === deletedId) {
              setSelection({ kind: 'smart', id: 'today' });
            }
            pushToast(isZh ? '已删除清单' : 'List deleted', 'info');
            setPendingDeleteList(null);
          }
        }}
      />
    </div>
  );
}
