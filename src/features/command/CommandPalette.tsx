import { useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Armchair,
  BarChart3,
  CalendarDays,
  CheckSquare,
  CornerDownLeft,
  Droplets,
  Eye,
  ExternalLink,
  Focus,
  Home,
  Image,
  Pause,
  PenTool,
  Play,
  PlusCircle,
  Puzzle,
  RotateCcw,
  Search,
  Settings,
  SkipForward,
  Sparkles,
  Waves,
} from 'lucide-react';
import { WALLPAPER_PRESETS } from '../../types/workspace';
import { OFFICIAL_EXTENSIONS } from '../../extensions/registry';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { desktopBridge } from '../../platform/desktopBridge';
import { playWaterDropletChime } from '../../lib/chime';
import { toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  keywords: string;
  icon: React.ReactNode;
  badge?: string;
  perform: () => void;
}

function fuzzyScore(text: string, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const target = text.toLowerCase();
  const exactIdx = target.indexOf(q);
  if (exactIdx !== -1) {
    return exactIdx === 0 ? 100 : 75 - Math.min(30, exactIdx);
  }
  // Ordered character subsequence match
  let ti = 0;
  let score = 0;
  let consecutive = 0;
  for (let qi = 0; qi < q.length; qi += 1) {
    const ch = q[qi];
    const found = target.indexOf(ch, ti);
    if (found === -1) return 0;
    if (found === ti) {
      consecutive += 1;
      score += 5 + consecutive * 2;
    } else {
      consecutive = 0;
      score += 2;
    }
    ti = found + 1;
  }
  return score;
}

export function CommandPalette() {
  const { t, isZh } = useI18n();
  const open = useWorkspaceStore((s) => s.commandPaletteOpen);
  const setOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const paletteEnabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['command-palette']));

  const activeRoute = useWorkspaceStore((s) => s.activeRoute);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const timer = useWorkspaceStore((s) => s.timer);
  const toggleTimer = useWorkspaceStore((s) => s.toggleTimer);
  const resetTimer = useWorkspaceStore((s) => s.resetTimer);
  const skipTimerPhase = useWorkspaceStore((s) => s.skipTimerPhase);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const setActiveFocusMode = useWorkspaceStore((s) => s.setActiveFocusMode);
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const drinkWater = useWorkspaceStore((s) => s.drinkWater);
  const triggerHydrationReminderNow = useWorkspaceStore((s) => s.triggerHydrationReminderNow);
  const updateHydrationSettings = useWorkspaceStore((s) => s.updateHydrationSettings);
  const resetEyeBreak = useWorkspaceStore((s) => s.resetEyeBreak);
  const furnitureDrawerOpen = useWorkspaceStore((s) => s.furnitureDrawerOpen);
  const setFurnitureDrawerOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const mixerOpen = useWorkspaceStore((s) => s.mixerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const connectors = useWorkspaceStore((s) => s.connectors);
  const checkConnectorAccess = useWorkspaceStore((s) => s.checkConnectorAccess);
  const setPendingGuardConnector = useWorkspaceStore((s) => s.setPendingGuardConnector);
  const addTask = useWorkspaceStore((s) => s.addTask);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const setExtensionEnabled = useWorkspaceStore((s) => s.setExtensionEnabled);
  const soundEffectsEnabled = useWorkspaceStore((s) => s.settings.soundEffectsEnabled);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Global Cmd+K / Ctrl+K shortcut (guarded against duplicate listeners)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!paletteEnabled) return;
      if (event.defaultPrevented) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const cur = useWorkspaceStore.getState().commandPaletteOpen;
        useWorkspaceStore.getState().setCommandPaletteOpen(!cur);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteEnabled]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const baseItems = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];
    const navGroup = isZh ? '页面导航' : 'Navigate';
    const timerGroup = isZh ? '计时控制' : 'Timer';
    const modeGroup = isZh ? '专注模式' : 'Focus Modes';
    const wallGroup = isZh ? '窗外风景' : 'Wallpapers';
    const hydrationGroup = isZh ? '饮水与护眼' : 'Hydration & Eye Care';
    const toolsGroup = isZh ? '桌面工具' : 'Desk Tools';
    const appGroup = isZh ? 'App 连接口' : 'App Connectors';
    const extGroup = isZh ? '官方扩展' : 'Extensions';

    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    // 1. Navigate views
    const navEntries: Array<{
      id: typeof activeRoute;
      label: string;
      keywords: string;
      icon: React.ReactNode;
      available?: boolean;
    }> = [
      { id: 'home', label: t.nav.home, keywords: 'home desk 首页 书桌', icon: <Home className="size-4" /> },
      { id: 'focus', label: t.nav.focus, keywords: 'focus mode 专注 模式', icon: <Focus className="size-4" /> },
      { id: 'calendar', label: t.nav.calendar, keywords: 'calendar reminder task 日历 提醒 待办', icon: <CalendarDays className="size-4" /> },
      {
        id: 'penbox',
        label: t.nav.penbox,
        keywords: 'pen box mindmap drawing notes 笔盒 导图 白板 笔记',
        icon: <PenTool className="size-4" />,
        available: Boolean(enabledExtensions['pen-box-studio']),
      },
      {
        id: 'analytics',
        label: t.nav.analytics,
        keywords: 'analytics heatmap stats 统计 热力图',
        icon: <BarChart3 className="size-4" />,
        available: Boolean(enabledExtensions['focus-analytics']),
      },
      { id: 'extensions', label: t.nav.extensions, keywords: 'extensions plugin marketplace 扩展 插件', icon: <Puzzle className="size-4" /> },
      { id: 'settings', label: t.nav.settings, keywords: 'settings preference backup 设置 备份', icon: <Settings className="size-4" /> },
    ];

    navEntries.forEach((entry) => {
      if (entry.available === false) return;
      list.push({
        id: `nav-${entry.id}`,
        group: navGroup,
        label: entry.label,
        subtitle: activeRoute === entry.id ? (isZh ? '当前页面' : 'Current view') : undefined,
        keywords: `${entry.label} ${entry.keywords}`,
        icon: entry.icon,
        badge: activeRoute === entry.id ? (isZh ? '当前' : 'Here') : undefined,
        perform: closeAnd(() => setActiveRoute(entry.id)),
      });
    });

    // 2. Timer actions
    list.push(
      {
        id: 'timer-toggle',
        group: timerGroup,
        label: timer.isRunning
          ? isZh
            ? '暂停专注计时'
            : 'Pause Focus Timer'
          : isZh
            ? '开始专注计时'
            : 'Start Focus Timer',
        keywords: 'start pause timer pomodoro 开始 暂停 番茄',
        icon: timer.isRunning ? <Pause className="size-4" /> : <Play className="size-4" />,
        perform: closeAnd(() => {
          toggleTimer();
          pushToast(
            timer.isRunning
              ? isZh
                ? '计时已暂停'
                : 'Timer paused'
              : isZh
                ? '开始专注'
                : 'Focus started',
            'info'
          );
        }),
      },
      {
        id: 'timer-reset',
        group: timerGroup,
        label: isZh ? '重置计时器' : 'Reset Timer',
        keywords: 'reset timer 重置 计时器',
        icon: <RotateCcw className="size-4" />,
        perform: closeAnd(() => {
          resetTimer();
          pushToast(isZh ? '计时器已重置' : 'Timer reset', 'info');
        }),
      },
      {
        id: 'timer-skip',
        group: timerGroup,
        label: isZh ? '跳过当前阶段' : 'Skip Current Phase',
        keywords: 'skip break next phase 跳过 休息',
        icon: <SkipForward className="size-4" />,
        perform: closeAnd(() => {
          skipTimerPhase();
          pushToast(isZh ? '已切换至下一阶段' : 'Skipped to next phase', 'info');
        }),
      }
    );

    // 3. Switch Focus Modes
    focusModes.forEach((mode) => {
      const modeName = isZh ? mode.nameZh : mode.nameEn;
      const isCurrent = timer.activeFocusModeId === mode.id;
      list.push({
        id: `mode-${mode.id}`,
        group: modeGroup,
        label: isZh ? `切换专注模式：${modeName}` : `Switch Focus Mode: ${modeName}`,
        subtitle: isZh ? `${mode.focusMinutes} 分钟专注` : `${mode.focusMinutes}m focus`,
        keywords: `${mode.nameZh} ${mode.nameEn} focus mode 专注模式`,
        icon: (
          <span
            className="size-3 rounded-full border border-white/30"
            style={{ backgroundColor: mode.color }}
          />
        ),
        badge: isCurrent ? (isZh ? '使用中' : 'Active') : undefined,
        perform: closeAnd(() => {
          setActiveFocusMode(mode.id);
          pushToast(
            isZh ? `已切换至「${modeName}」` : `Switched to "${modeName}"`,
            'success'
          );
        }),
      });
    });

    // 4. Switch Wallpapers (5 scenic presets)
    WALLPAPER_PRESETS.forEach((preset) => {
      const name = isZh ? preset.nameZh : preset.nameEn;
      const active = wallpaperId === preset.id;
      list.push({
        id: `wall-${preset.id}`,
        group: wallGroup,
        label: isZh ? `切换窗景：${name}` : `Switch Wallpaper: ${name}`,
        subtitle: isZh ? preset.subtitleZh : preset.subtitleEn,
        keywords: `${preset.nameZh} ${preset.nameEn} ${preset.subtitleZh} wallpaper 窗景 壁纸`,
        icon: <Image className="size-4" />,
        badge: active ? (isZh ? '当前' : 'Active') : undefined,
        perform: closeAnd(() => {
          setWallpaper(preset.id);
          setActiveRoute('home');
          pushToast(
            isZh ? `窗景已切换为「${name}」` : `Wallpaper set to "${name}"`,
            'info'
          );
        }),
      });
    });

    // 5. Hydration actions
    list.push(
      {
        id: 'hydration-sip',
        group: hydrationGroup,
        label: isZh ? '记录喝一口水 (+1)' : 'Drink a Sip (+1 cup)',
        subtitle: `${hydration.todayCups}/${hydration.dailyGoalCups}`,
        keywords: 'drink water sip hydration 喝水 饮水',
        icon: <Droplets className="size-4 text-sky-400" />,
        perform: closeAnd(() => {
          const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
          drinkWater();
          if (
            soundEffectsEnabled &&
            hydration.soundEnabled &&
            activeMode?.hydrationAlertMode !== 'visual-only' &&
            activeMode?.hydrationAlertMode !== 'paused'
          ) {
            playWaterDropletChime();
          }
          pushToast(
            `${t.desk.sipToast} · ${hydration.todayCups + 1}/${hydration.dailyGoalCups}`,
            'success'
          );
        }),
      },
      {
        id: 'hydration-preview',
        group: hydrationGroup,
        label: isZh ? '预览水杯提醒动效' : 'Preview Water Cup Reminder',
        subtitle: isZh ? '触发提醒并回到桌面' : 'Trigger due animation on desk',
        keywords: 'preview cup ripple animation 预览 水杯 动效 提醒',
        icon: <Sparkles className="size-4 text-amber-400" />,
        perform: closeAnd(() => {
          triggerHydrationReminderNow();
          setActiveRoute('home');
          pushToast(
            isZh ? '已触发水杯提醒动效' : 'Water cup reminder previewed',
            'info'
          );
        }),
      },
      {
        id: 'hydration-eyecare-toggle',
        group: hydrationGroup,
        label: hydration.eyeCare202020Enabled
          ? isZh
            ? '关闭 20-20-20 护眼提醒'
            : 'Disable 20-20-20 Eye Care'
          : isZh
            ? '开启 20-20-20 护眼提醒'
            : 'Enable 20-20-20 Eye Care',
        subtitle: hydration.eyeBreakDue
          ? isZh
            ? '当前有待完成远眺提醒'
            : 'Eye break currently due'
          : undefined,
        keywords: 'eye care break 20-20-20 护眼 远眺',
        icon: <Eye className="size-4" />,
        perform: closeAnd(() => {
          const next = !hydration.eyeCare202020Enabled;
          updateHydrationSettings({ eyeCare202020Enabled: next });
          if (!next && hydration.eyeBreakDue) {
            resetEyeBreak();
          }
          pushToast(
            next
              ? isZh
                ? '已开启 20-20-20 护眼提醒'
                : 'Eye-care reminders enabled'
              : isZh
                ? '已关闭 20-20-20 护眼提醒'
                : 'Eye-care reminders disabled',
            'info'
          );
        }),
      }
    );

    // 6. Toggle Desk Tools
    list.push(
      {
        id: 'tool-furniture',
        group: toolsGroup,
        label: furnitureDrawerOpen
          ? isZh
            ? '关闭家具与摆件工坊'
            : 'Close Furniture Studio'
          : isZh
            ? '打开家具与摆件工坊'
            : 'Open Furniture Studio',
        keywords: 'furniture decor studio desk 家具 摆件 工坊',
        icon: <Armchair className="size-4" />,
        perform: closeAnd(() => {
          if (!enabledExtensions['furniture-studio']) {
            setExtensionEnabled('furniture-studio', true);
          }
          setActiveRoute('home');
          setFurnitureDrawerOpen(!furnitureDrawerOpen);
        }),
      },
      {
        id: 'tool-mixer',
        group: toolsGroup,
        label: mixerOpen
          ? isZh
            ? '关闭白噪音混音台'
            : 'Close Ambient Mixer'
          : isZh
            ? '打开白噪音混音台'
            : 'Open Ambient Mixer',
        keywords: 'ambient sound mixer rain wind fireplace cafe 白噪音 混音',
        icon: <Waves className="size-4" />,
        perform: closeAnd(() => {
          if (!enabledExtensions['ambient-soundscape']) {
            setExtensionEnabled('ambient-soundscape', true);
          }
          setMixerOpen(!mixerOpen);
        }),
      }
    );

    // 7. Launch App Connectors (respect Focus Mode guard!)
    connectors.forEach((connector) => {
      const access = checkConnectorAccess(connector);
      list.push({
        id: `connector-${connector.id}`,
        group: appGroup,
        label: isZh ? `打开应用：${connector.name}` : `Launch App: ${connector.name}`,
        subtitle: connector.target,
        keywords: `${connector.name} ${connector.category} ${connector.target} app launch 打开 应用`,
        icon: <ExternalLink className="size-4" />,
        badge: !access.allowed ? (isZh ? '专注受限' : 'Guarded') : undefined,
        perform: closeAnd(() => {
          const check = checkConnectorAccess(connector);
          if (!check.allowed) {
            setPendingGuardConnector(connector);
            return;
          }
          if (connector.kind === 'url') {
            desktopBridge.openExternalUrl(connector.target).catch(() => {
              pushToast(isZh ? '无法打开该网址' : 'Unable to open URL', 'warning');
            });
          } else {
            desktopBridge.launchLocalApp(connector.target).then((res) => {
              if (res.simulated) {
                pushToast(
                  isZh
                    ? `网页预览模式下已模拟启动「${connector.name}」`
                    : `Simulated launching "${connector.name}" in web preview`,
                  'info'
                );
              }
            });
          }
        }),
      });
    });

    // 8. Toggle Official Extensions
    OFFICIAL_EXTENSIONS.forEach((ext) => {
      const isOn = Boolean(enabledExtensions[ext.id]);
      const extName = isZh ? ext.nameZh : ext.nameEn;
      list.push({
        id: `ext-${ext.id}`,
        group: extGroup,
        label: isZh
          ? `${isOn ? '停用' : '启用'}扩展：${extName}`
          : `${isOn ? 'Disable' : 'Enable'} Extension: ${extName}`,
        keywords: `${ext.nameZh} ${ext.nameEn} extension toggle 扩展 开关`,
        icon: <Puzzle className="size-4" />,
        badge: isOn ? (isZh ? '已开' : 'On') : isZh ? '已关' : 'Off',
        perform: closeAnd(() => {
          setExtensionEnabled(ext.id, !isOn);
          pushToast(
            isZh
              ? `${!isOn ? '已启用' : '已停用'}「${extName}」`
              : `${!isOn ? 'Enabled' : 'Disabled'} "${extName}"`,
            !isOn ? 'success' : 'info'
          );
        }),
      });
    });

    return list;
  }, [
    activeRoute,
    checkConnectorAccess,
    connectors,
    drinkWater,
    enabledExtensions,
    focusModes,
    furnitureDrawerOpen,
    hydration.dailyGoalCups,
    hydration.eyeBreakDue,
    hydration.eyeCare202020Enabled,
    hydration.soundEnabled,
    hydration.todayCups,
    isZh,
    mixerOpen,
    pushToast,
    resetEyeBreak,
    resetTimer,
    setActiveFocusMode,
    setActiveRoute,
    setExtensionEnabled,
    setFurnitureDrawerOpen,
    setMixerOpen,
    setOpen,
    setPendingGuardConnector,
    setWallpaper,
    skipTimerPhase,
    soundEffectsEnabled,
    t.desk.sipToast,
    t.nav,
    timer.activeFocusModeId,
    timer.isRunning,
    toggleTimer,
    triggerHydrationReminderNow,
    updateHydrationSettings,
    wallpaperId,
  ]);

  const results = useMemo<CommandItem[]>(() => {
    const trimmed = query.trim();
    const createTaskItem: CommandItem | null = trimmed
      ? {
          id: 'quick-create-task',
          group: isZh ? '快速创建' : 'Quick Create',
          label: isZh ? `创建待办: ${trimmed}` : `Create reminder: ${trimmed}`,
          subtitle: isZh ? '添加到今天清单' : 'Add to Today list',
          keywords: trimmed,
          icon: <PlusCircle className="size-4" style={{ color: 'var(--scene-accent)' }} />,
          badge: isZh ? '回车添加' : 'Enter',
          perform: () => {
            addTask({ title: trimmed, dueDate: toDateKey(new Date()) });
            setOpen(false);
            pushToast(
              isZh ? `已创建待办「${trimmed}」` : `Added reminder "${trimmed}"`,
              'success'
            );
          },
        }
      : null;

    if (!trimmed) {
      return baseItems;
    }

    const scored = baseItems
      .map((item) => ({
        item,
        score: Math.max(
          fuzzyScore(item.label, trimmed),
          fuzzyScore(item.keywords, trimmed),
          item.subtitle ? fuzzyScore(item.subtitle, trimmed) * 0.7 : 0
        ),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

    if (!createTaskItem) return scored;
    return scored.length === 0 ? [createTaskItem] : [createTaskItem, ...scored];
  }, [addTask, baseItems, isZh, pushToast, query, setOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= results.length && results.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, results.length]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) =>
        results.length > 0 ? (i - 1 + results.length) % results.length : 0
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) target.perform();
    }
  };

  if (!paletteEnabled) return null;

  // Group results while preserving flat keyboard index order
  const grouped = results.reduce<Array<{ group: string; items: Array<{ item: CommandItem; flatIndex: number }> }>>(
    (acc, item, flatIndex) => {
      const last = acc[acc.length - 1];
      if (last && last.group === item.group) {
        last.items.push({ item, flatIndex });
      } else {
        acc.push({ group: item.group, items: [{ item, flatIndex }] });
      }
      return acc;
    },
    []
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-modal w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 outline-none"
        >
          <Dialog.Title className="sr-only">
            {isZh ? '全局快捷指令面板' : 'Command Palette'}
          </Dialog.Title>
          <LiquidGlassSurface
            variant="elevated"
            refractionLens
            className="anim-glass-enter overflow-hidden rounded-3xl"
          >
            {/* Search Header */}
            <div className="flex items-center gap-3 border-b border-[var(--glass-divider)] px-4 py-3.5">
              <Search className="size-4.5 shrink-0 text-[var(--glass-text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder={
                  isZh
                    ? '搜索页面、模式、窗景、应用，或输入待办回车创建…'
                    : 'Search views, modes, wallpapers, apps, or type a reminder…'
                }
                aria-label={isZh ? '搜索快捷指令' : 'Search commands'}
                className="min-w-0 flex-1 bg-transparent text-sm text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:outline-none"
              />
              <span className="font-numeric shrink-0 text-[11px] text-[var(--glass-text-muted)]">
                {results.length}
              </span>
              <kbd className="rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--glass-text-muted)]">
                ESC
              </kbd>
            </div>

            {/* Results List */}
            <div
              role="listbox"
              aria-label={isZh ? '指令列表' : 'Command results'}
              className="max-h-[56vh] overflow-y-auto glass-scroll p-2"
            >
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-xs text-[var(--glass-text-muted)]">
                  <CheckSquare className="mb-2 size-6 opacity-50" />
                  <p>{isZh ? '没有匹配的指令' : 'No matching commands'}</p>
                </div>
              ) : (
                grouped.map((section) => (
                  <div key={section.group} className="mb-2 last:mb-0">
                    <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--glass-text-muted)]">
                      {section.group}
                    </div>
                    <div className="space-y-0.5">
                      {section.items.map(({ item, flatIndex }) => {
                        const selected = flatIndex === activeIndex;
                        return (
                          <button
                            key={item.id}
                            ref={(el) => {
                              itemRefs.current[flatIndex] = el;
                            }}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={item.perform}
                            className={cn(
                              'flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-100 ease-out',
                              selected
                                ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                                : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={cn(
                                  'flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]',
                                  selected && 'border-[var(--scene-accent)] text-[var(--glass-text)]'
                                )}
                              >
                                {item.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-[var(--glass-text)]">
                                  {item.label}
                                </div>
                                {item.subtitle && (
                                  <div className="truncate text-[11px] text-[var(--glass-text-muted)]">
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {item.badge && (
                                <span className="rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--glass-text-secondary)]">
                                  {item.badge}
                                </span>
                              )}
                              {selected && (
                                <CornerDownLeft className="size-3.5 text-[var(--glass-text-muted)]" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Keycap Hints */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-divider)] px-4 py-2.5 text-[11px] text-[var(--glass-text-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ↑↓
                  </kbd>
                  {isZh ? '导航' : 'Navigate'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ↵
                  </kbd>
                  {isZh ? '执行' : 'Run'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ESC
                  </kbd>
                  {isZh ? '关闭' : 'Close'}
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-75">⌘/Ctrl + K</span>
            </div>
          </LiquidGlassSurface>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
