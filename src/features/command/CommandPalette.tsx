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
  LayoutGrid,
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

/**
 * Deterministic scoring: exact (+120) > prefix (+80) > substring (+45) > fuzzy (+1..25)
 */
function scoreField(text: string, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const target = text.toLowerCase();
  if (target === q) return 120;
  if (target.startsWith(q)) return 80;
  if (target.includes(q)) return 45;

  let ti = 0;
  let score = 0;
  let consecutive = 0;
  for (let qi = 0; qi < q.length; qi += 1) {
    const found = target.indexOf(q[qi], ti);
    if (found === -1) return 0;
    if (found === ti) {
      consecutive += 1;
      score += 3 + consecutive;
    } else {
      consecutive = 0;
      score += 1;
    }
    ti = found + 1;
  }
  return Math.min(25, score);
}

export function CommandPalette() {
  const { t } = useI18n();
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
  const glassBoardOpen = useWorkspaceStore((s) => s.glassBoardOpen);
  const setGlassBoardOpen = useWorkspaceStore((s) => s.setGlassBoardOpen);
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      const state = useWorkspaceStore.getState();
      if (event.shiftKey) {
        event.preventDefault();
        state.setCommandPaletteOpen(false);
        state.setGlassBoardOpen(!state.glassBoardOpen);
      } else if (paletteEnabled) {
        event.preventDefault();
        state.setGlassBoardOpen(false);
        state.setCommandPaletteOpen(!state.commandPaletteOpen);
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
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    const navEntries: Array<{
      id: typeof activeRoute;
      label: string;
      keywords: string;
      icon: React.ReactNode;
      available?: boolean;
    }> = [
      { id: 'home', label: t.nav.home, keywords: '首页 书桌 desk home', icon: <Home className="size-4" /> },
      { id: 'focus', label: t.nav.focus, keywords: '专注 模式 focus', icon: <Focus className="size-4" /> },
      { id: 'calendar', label: t.nav.calendar, keywords: '日历 提醒 待办 calendar', icon: <CalendarDays className="size-4" /> },
      {
        id: 'penbox',
        label: t.nav.penbox,
        keywords: '笔盒 导图 白板 笔记 mindmap notes',
        icon: <PenTool className="size-4" />,
        available: Boolean(enabledExtensions['pen-box-studio']),
      },
      {
        id: 'analytics',
        label: t.nav.analytics,
        keywords: '统计 热力图 analytics heatmap',
        icon: <BarChart3 className="size-4" />,
        available: Boolean(enabledExtensions['focus-analytics']),
      },
      { id: 'extensions', label: t.nav.extensions, keywords: '扩展 插件 extension', icon: <Puzzle className="size-4" /> },
      { id: 'settings', label: t.nav.settings, keywords: '设置 备份 玻璃 settings', icon: <Settings className="size-4" /> },
    ];

    navEntries.forEach((entry) => {
      if (entry.available === false) return;
      list.push({
        id: `nav-${entry.id}`,
        group: '页面导航',
        label: entry.label,
        subtitle: activeRoute === entry.id ? '当前页面' : undefined,
        keywords: `${entry.label} ${entry.keywords}`,
        icon: entry.icon,
        badge: activeRoute === entry.id ? '当前' : undefined,
        perform: closeAnd(() => setActiveRoute(entry.id)),
      });
    });

    list.push(
      {
        id: 'tool-glassboard',
        group: '桌面工具',
        label: glassBoardOpen ? '关闭 GlassBoard 大面板' : '打开 GlassBoard 大面板',
        keywords: '大面板 启动台 工作区 glassboard launchpad',
        icon: <LayoutGrid className="size-4" />,
        perform: closeAnd(() => setGlassBoardOpen(!glassBoardOpen)),
      },
      {
        id: 'tool-furniture',
        group: '桌面工具',
        label: furnitureDrawerOpen ? '关闭家具与摆件工坊' : '打开家具与摆件工坊',
        keywords: '家具 摆件 桌垫 工坊 furniture',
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
        group: '桌面工具',
        label: mixerOpen ? '关闭白噪音混音台' : '打开白噪音混音台',
        keywords: '白噪音 混音 细雨 松风 mixer sound',
        icon: <Waves className="size-4" />,
        perform: closeAnd(() => {
          if (!enabledExtensions['ambient-soundscape']) {
            setExtensionEnabled('ambient-soundscape', true);
          }
          setMixerOpen(!mixerOpen);
        }),
      }
    );

    list.push(
      {
        id: 'timer-toggle',
        group: '计时控制',
        label: timer.isRunning ? '暂停计时' : '开始计时',
        keywords: '开始 暂停 番茄 计时 start pause timer',
        icon: timer.isRunning ? <Pause className="size-4" /> : <Play className="size-4" />,
        perform: closeAnd(() => toggleTimer()),
      },
      {
        id: 'timer-reset',
        group: '计时控制',
        label: '重置计时器',
        keywords: '重置 计时器 reset',
        icon: <RotateCcw className="size-4" />,
        perform: closeAnd(() => {
          resetTimer();
          pushToast('计时器已重置', 'info');
        }),
      },
      {
        id: 'timer-skip',
        group: '计时控制',
        label: '跳过当前阶段',
        keywords: '跳过 短休 长休 skip',
        icon: <SkipForward className="size-4" />,
        perform: closeAnd(() => {
          skipTimerPhase();
          pushToast('已切换至下一阶段', 'info');
        }),
      }
    );

    focusModes.forEach((mode) => {
      const isCurrent = timer.activeFocusModeId === mode.id;
      list.push({
        id: `mode-${mode.id}`,
        group: '专注模式',
        label: `切换专注模式：${mode.nameZh}`,
        subtitle: `${mode.focusMinutes} 分钟专注`,
        keywords: `${mode.nameZh} 专注模式`,
        icon: (
          <span
            className="size-3 rounded-full border border-white/30"
            style={{ backgroundColor: mode.color }}
          />
        ),
        badge: isCurrent ? '使用中' : undefined,
        perform: closeAnd(() => {
          if (mode.id === timer.activeFocusModeId) return;
          setActiveFocusMode(mode.id);
          pushToast(`已切换至「${mode.nameZh}」`, 'success');
        }),
      });
    });

    WALLPAPER_PRESETS.forEach((preset) => {
      const active = wallpaperId === preset.id;
      list.push({
        id: `wall-${preset.id}`,
        group: '窗外风景',
        label: `切换窗景：${preset.nameZh}`,
        subtitle: preset.subtitleZh,
        keywords: `${preset.nameZh} ${preset.subtitleZh} 窗景 壁纸`,
        icon: <Image className="size-4" />,
        badge: active ? '当前' : undefined,
        perform: closeAnd(() => {
          setWallpaper(preset.id);
          setActiveRoute('home');
          pushToast(`窗景已切换为「${preset.nameZh}」`, 'info');
        }),
      });
    });

    list.push(
      {
        id: 'hydration-sip',
        group: '饮水与护眼',
        label: '记录喝一口水 (+1)',
        subtitle: `${hydration.todayCups}/${hydration.dailyGoalCups}`,
        keywords: '喝水 饮水 水杯 drink water',
        icon: <Droplets className="size-4 text-sky-300" />,
        perform: closeAnd(() => {
          const activeMode = focusModes.find((m) => m.id === timer.activeFocusModeId);
          drinkWater();
          if (
            soundEffectsEnabled &&
            hydration.soundEnabled &&
            activeMode?.hydrationAlertMode === 'full'
          ) {
            playWaterDropletChime();
          }
          pushToast(`${t.desk.sipToast} · ${hydration.todayCups + 1}/${hydration.dailyGoalCups}`, 'success');
        }),
      },
      {
        id: 'hydration-preview',
        group: '饮水与护眼',
        label: '预览水杯提醒动效',
        subtitle: '触发提醒并回到桌面',
        keywords: '预览 水杯 动效 提醒',
        icon: <Sparkles className="size-4 text-amber-300" />,
        perform: closeAnd(() => {
          triggerHydrationReminderNow();
          setActiveRoute('home');
          pushToast('已触发水杯提醒动效', 'info');
        }),
      },
      {
        id: 'hydration-eyecare-toggle',
        group: '饮水与护眼',
        label: hydration.eyeCare202020Enabled
          ? '关闭 20-20-20 护眼提醒'
          : '开启 20-20-20 护眼提醒',
        subtitle: hydration.eyeBreakDue ? '当前有待完成远眺提醒' : undefined,
        keywords: '护眼 远眺 20-20-20',
        icon: <Eye className="size-4" />,
        perform: closeAnd(() => {
          const next = !hydration.eyeCare202020Enabled;
          updateHydrationSettings({ eyeCare202020Enabled: next });
          if (!next && hydration.eyeBreakDue) resetEyeBreak();
          pushToast(next ? '已开启 20-20-20 护眼提醒' : '已关闭 20-20-20 护眼提醒', 'info');
        }),
      }
    );

    connectors.forEach((connector) => {
      const access = checkConnectorAccess(connector);
      list.push({
        id: `connector-${connector.id}`,
        group: 'App 连接口',
        label: `打开应用：${connector.name}`,
        subtitle: connector.target,
        keywords: `${connector.name} ${connector.category} ${connector.target} 打开`,
        icon: <ExternalLink className="size-4" />,
        badge: !access.allowed ? '专注受限' : undefined,
        perform: closeAnd(() => {
          if (!checkConnectorAccess(connector).allowed) {
            setPendingGuardConnector(connector);
            return;
          }
          if (connector.kind === 'url') {
            desktopBridge.openExternalUrl(connector.target).catch(() => {
              pushToast('无法打开该网址', 'warning');
            });
          } else {
            desktopBridge.launchLocalApp(connector.target).then((res) => {
              if (res.simulated) {
                pushToast(`网页预览：桌面端将启动「${connector.name}」`, 'info');
              }
            });
          }
        }),
      });
    });

    OFFICIAL_EXTENSIONS.forEach((ext) => {
      const isOn = Boolean(enabledExtensions[ext.id]);
      list.push({
        id: `ext-${ext.id}`,
        group: '官方扩展',
        label: `${isOn ? '停用' : '启用'}扩展：${ext.nameZh}`,
        keywords: `${ext.nameZh} 扩展 开关`,
        icon: <Puzzle className="size-4" />,
        badge: isOn ? '已开' : '已关',
        perform: closeAnd(() => {
          setExtensionEnabled(ext.id, !isOn);
          pushToast(`${!isOn ? '已启用' : '已停用'}「${ext.nameZh}」`, !isOn ? 'success' : 'info');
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
    glassBoardOpen,
    hydration.dailyGoalCups,
    hydration.eyeBreakDue,
    hydration.eyeCare202020Enabled,
    hydration.soundEnabled,
    hydration.todayCups,
    mixerOpen,
    pushToast,
    resetEyeBreak,
    resetTimer,
    setActiveFocusMode,
    setActiveRoute,
    setExtensionEnabled,
    setFurnitureDrawerOpen,
    setGlassBoardOpen,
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
          group: '快速创建',
          label: `创建待办: ${trimmed}`,
          subtitle: '添加到今天清单',
          keywords: trimmed,
          icon: <PlusCircle className="size-4" style={{ color: 'var(--scene-accent)' }} />,
          badge: '回车添加',
          perform: () => {
            addTask({ title: trimmed, dueDate: toDateKey(new Date()) });
            setOpen(false);
            pushToast(`已创建待办「${trimmed}」`, 'success');
          },
        }
      : null;

    if (!trimmed) return baseItems;

    const scored = baseItems
      .map((item) => {
        const labelScore = scoreField(item.label, trimmed);
        const keywordScore = Math.min(35, scoreField(item.keywords, trimmed) > 0 ? 35 : 0);
        const subScore = item.subtitle ? Math.min(20, scoreField(item.subtitle, trimmed) * 0.4) : 0;
        return {
          item,
          score: Math.max(labelScore, keywordScore, subScore),
        };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

    if (!createTaskItem) return scored;
    // Bug fix: matched commands always outrank quick-create; quick-create sits at the bottom
    return scored.length === 0 ? [createTaskItem] : [...scored, createTaskItem];
  }, [addTask, baseItems, pushToast, query, setOpen]);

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
      setActiveIndex((i) => (results.length > 0 ? (i - 1 + results.length) % results.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) target.perform();
    }
  };

  if (!paletteEnabled) return null;

  const grouped = results.reduce<
    Array<{ group: string; items: Array<{ item: CommandItem; flatIndex: number }> }>
  >((acc, item, flatIndex) => {
    const last = acc[acc.length - 1];
    if (last && last.group === item.group) {
      last.items.push({ item, flatIndex });
    } else {
      acc.push({ group: item.group, items: [{ item, flatIndex }] });
    }
    return acc;
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-modal w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 outline-none"
        >
          <Dialog.Title className="sr-only">全局快捷指令面板</Dialog.Title>
          <LiquidGlassSurface
            variant="elevated"
            refractionLens
            className="anim-glass-enter overflow-hidden rounded-3xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--glass-divider)] px-4 py-3.5">
              <Search className="size-4.5 shrink-0 text-[var(--glass-text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="搜索页面、模式、窗景、应用，或输入待办回车创建…"
                aria-label="搜索快捷指令"
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-[var(--glass-text-muted)] focus:outline-none"
              />
              <span className="font-numeric shrink-0 text-[11px] text-[var(--glass-text-muted)]">
                {results.length}
              </span>
              <kbd className="rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--glass-text-muted)]">
                ESC
              </kbd>
            </div>

            <div
              role="listbox"
              aria-label="指令列表"
              className="max-h-[56vh] overflow-y-auto glass-scroll p-2"
            >
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-xs text-[var(--glass-text-muted)]">
                  <CheckSquare className="mb-2 size-6 opacity-50" />
                  <p>没有匹配的指令</p>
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
                                ? 'bg-[var(--glass-surface-active)] text-white'
                                : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={cn(
                                  'flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]',
                                  selected && 'border-[var(--scene-accent)] text-white'
                                )}
                              >
                                {item.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-divider)] px-4 py-2.5 text-[11px] text-[var(--glass-text-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ↑↓
                  </kbd>
                  导航
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ↵
                  </kbd>
                  执行
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-1 font-mono text-[10px]">
                    ESC
                  </kbd>
                  关闭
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
