import { useEffect, useMemo, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dialog from '@radix-ui/react-dialog';
import * as Slider from '@radix-ui/react-slider';
import {
  Clock3,
  Timer,
  FolderOpen,
  Layers,
  LayoutGrid,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { launchWorkspace } from './launchWorkspace';
import { desktopBridge } from '../../platform/desktopBridge';
import { cn } from '../../lib/cn';
import type { AppConnector, GlassBoardWorkspace } from '../../types/workspace';
import { ConnectorGlyph } from '../sidebar/ConnectorGlyph';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

type CategoryFilter = 'all' | 'search' | 'ai' | 'dev' | 'study' | 'custom' | 'folders';

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'ai', label: 'AI 助手' },
  { id: 'search', label: '检索' },
  { id: 'dev', label: '开发' },
  { id: 'study', label: '学习' },
  { id: 'custom', label: '自定义' },
  { id: 'folders', label: '文件夹' },
];

/**
 * GlassBoard-inspired smoked frosted glass Launchpad ("大面板").
 * Provides unified search, category count pills, grouped app/folder grid,
 * 1-click Study Workspaces, and a live bottom-right global glass opacity slider.
 */
export function GlassBoardModal() {
  const studio = useWorkspaceStore((s) => s.furniture.layout === 'studio');
  const focus = useWorkspaceStore((s) => s.studioFocus);
  const running = useWorkspaceStore((s) => s.timer.isRunning);
  const setFocus = useWorkspaceStore((s) => s.setStudioFocus);
  const open = useWorkspaceStore((s) => s.glassBoardOpen);
  const setOpen = useWorkspaceStore((s) => s.setGlassBoardOpen);
  const connectors = useWorkspaceStore((s) => s.connectors);
  const studyFolders = useWorkspaceStore((s) => s.studyFolders);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const settings = useWorkspaceStore((s) => s.settings);

  const checkConnectorAccess = useWorkspaceStore((s) => s.checkConnectorAccess);
  const setPendingGuardConnector = useWorkspaceStore((s) => s.setPendingGuardConnector);
  const addWorkspace = useWorkspaceStore((s) => s.addWorkspace);
  const deleteWorkspace = useWorkspaceStore((s) => s.deleteWorkspace);
  const updateSettings = useWorkspaceStore((s) => s.updateSettings);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [wsCreating, setWsCreating] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsConnectorIds, setWsConnectorIds] = useState<string[]>([]);
  const [wsFolderIds, setWsFolderIds] = useState<string[]>([]);
  const [wsToDelete, setWsToDelete] = useState<GlassBoardWorkspace | null>(null);

  const q = query.trim().toLowerCase();
  const [cursor, setCursor] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const matches =
    category === 'all'
      ? workspaces.filter(
          (w) => !q || [w.name, w.description].some((text) => text.toLowerCase().includes(q))
        )
      : [];

  useEffect(() => {
    if (open) {
      setQuery('');
      setCategory('all');
      setCursor(0);
      setWsCreating(false);
    }
  }, [open]);

  const navigate = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || wsCreating || !q) return;
    const items = listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-launch]');
    if (!items?.length) return;
    if (event.key === 'Enter' && q) {
      event.preventDefault();
      items[cursor]?.click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = (cursor + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      setCursor(next);
      items[next].scrollIntoView({ block: 'nearest' });
    }
  };
  const selected = (index: number) => Boolean(q) && index === cursor && !wsCreating;

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: connectors.length + studyFolders.length,
      search: 0,
      ai: 0,
      dev: 0,
      study: 0,
      custom: 0,
      folders: studyFolders.length,
    };
    connectors.forEach((c) => {
      counts[c.category] = (counts[c.category] ?? 0) + 1;
    });
    return counts;
  }, [connectors, studyFolders]);

  const filteredConnectors = useMemo(() => {
    if (category === 'folders') return [];
    return connectors.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.target.toLowerCase().includes(q);
    });
  }, [connectors, category, q]);

  const filteredFolders = useMemo(() => {
    if (category !== 'all' && category !== 'folders') return [];
    return studyFolders.filter((f) => {
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q);
    });
  }, [studyFolders, category, q]);

  const handleLaunchConnector = async (connector: AppConnector) => {
    const access = checkConnectorAccess(connector);
    if (!access.allowed) {
      setOpen(false);
      setPendingGuardConnector(connector);
      return;
    }
    try {
      if (connector.kind === 'url') {
        await desktopBridge.openExternalUrl(connector.target);
        pushToast(`已打开「${connector.name}」`, 'success');
      } else {
        const res = await desktopBridge.launchLocalApp(connector.target);
        pushToast(
          res.simulated
            ? `网页预览：桌面端将启动「${connector.name}」`
            : `正在启动「${connector.name}」`,
          res.simulated ? 'info' : 'success'
        );
      }
      setOpen(false);
    } catch {
      pushToast(`无法打开「${connector.name}」`, 'warning');
    }
  };

  const handleOpenFolder = async (folderPath: string, name: string) => {
    try {
      const res = await desktopBridge.openLocalPath(folderPath);
      pushToast(
        res.simulated ? `网页预览：桌面端将打开「${name}」` : `已打开「${name}」`,
        res.simulated ? 'info' : 'success'
      );
      setOpen(false);
    } catch {
      pushToast(`无法打开「${name}」`, 'warning');
    }
  };

  const handleLaunchWorkspace = async (ws: GlassBoardWorkspace) => {
    setOpen(false);
    const { message, warning } = await launchWorkspace(ws);
    pushToast(message, warning ? 'warning' : 'info');
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = wsName.trim();
    if (!cleanName) return;
    addWorkspace({
      name: cleanName,
      description: wsDesc.trim() || '一键启动常用学习工具与资料目录。',
      connectorIds: wsConnectorIds,
      folderIds: wsFolderIds,
    });
    pushToast(`已新建工作区「${cleanName}」`, 'success');
    setWsName('');
    setWsDesc('');
    setWsConnectorIds([]);
    setWsFolderIds([]);
    setWsCreating(false);
  };

  const opacityPct = Math.round(settings.glassOpacity * 100);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-modal bg-black/42 backdrop-blur-[6px]" />
        <Dialog.Content
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            searchRef.current?.focus();
          }}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-modal flex max-h-[86dvh] w-[min(900px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col outline-none"
        >
          <Dialog.Title className="sr-only">GlassBoard 大面板</Dialog.Title>
          <LiquidGlassSurface
            variant="frosted"
            refractionLens
            className="anim-glass-enter flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-[28px]"
          >
            {/* Top Search Header (GlassBoard Launchpad style) */}
            <div className="flex shrink-0 items-center gap-3 px-6 pb-3 pt-5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[var(--glass-border)] bg-white/[0.06] px-4 py-2.5">
                <Search className="size-4 shrink-0 text-[var(--glass-text-muted)]" aria-hidden="true" />
                <input
                  type="text"
                  ref={searchRef}
                  aria-label="搜索应用、文件夹或工作区"
                  onKeyDown={navigate}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setCursor(0);
                  }}
                  placeholder="搜索应用、学习文件夹或工作区…"
                  className="w-full bg-transparent text-sm text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="清空搜索"
                    onClick={() => setQuery('')}
                    className="rounded-full p-0.5 text-[var(--glass-text-muted)] hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setWsCreating((prev) => !prev)}
                className="lg-interactive inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[var(--glass-border)] bg-white/[0.07] px-4 text-xs font-medium text-[var(--glass-text)]"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>新建工作区</span>
              </button>

              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="关闭大面板"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--glass-border)] bg-white/[0.06] text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-white/12 hover:text-white"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            {studio && !q && (
              <div className="mx-6 mb-4 flex shrink-0 items-center justify-between gap-2 border-b border-white/10 pb-4 text-sm text-white">
                <span className="hidden sm:inline">笔记本屏幕</span>
                {running && <span className="text-xs text-white/75">切回时钟会暂停计时</span>}
                <div
                  className="flex rounded-full bg-black/20 p-1 text-xs"
                  role="group"
                  aria-label="笔记本模式"
                >
                  {(
                    [
                      ['时钟', Clock3, false],
                      ['专注计时', Timer, true],
                    ] as const
                  ).map(([name, Icon, value]) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={focus === value}
                      onClick={() => setFocus(value)}
                      className={cn(
                        'flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 transition-colors',
                        focus === value ? 'bg-white text-zinc-900' : 'hover:bg-white/15'
                      )}
                    >
                      <Icon size={15} />
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Category Count Pills */}
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 px-6 pb-4">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                const count = categoryCounts[tab.id];
                if (tab.id !== 'all' && tab.id !== 'folders' && count === 0) return null;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setCategory(tab.id);
                      setCursor(0);
                      searchRef.current?.focus();
                    }}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98]',
                      active
                        ? 'border-white/28 bg-white/18 text-white'
                        : 'border-white/10 bg-white/[0.04] text-[var(--glass-text-secondary)] hover:bg-white/[0.09] hover:text-white'
                    )}
                  >
                    <LayoutGrid className="size-3 opacity-75" aria-hidden="true" />
                    <span>{tab.label}</span>
                    <span className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div ref={listRef} className="glass-scroll min-h-0 space-y-6 overflow-y-auto px-6 pb-5">
              {/* Optional Inline Workspace Creator */}
              {wsCreating && (
                <form
                  onSubmit={handleCreateWorkspace}
                  className="anim-glass-enter rounded-2xl border border-[var(--glass-border)] bg-white/[0.05] p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">创建一键学习工作区</span>
                    <button
                      type="button"
                      onClick={() => setWsCreating(false)}
                      className="text-xs text-[var(--glass-text-muted)] hover:text-white"
                    >
                      收起
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                      placeholder="工作区名称（例如：算法刷题）"
                      className="h-9 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 text-xs text-white placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={wsDesc}
                      onChange={(e) => setWsDesc(e.target.value)}
                      placeholder="简短说明（可选）"
                      className="h-9 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 text-xs text-white placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {connectors.map((c) => {
                      const picked = wsConnectorIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setWsConnectorIds((prev) =>
                              picked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            )
                          }
                          className={cn(
                            'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                            picked
                              ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                              : 'border-white/12 bg-white/[0.04] text-[var(--glass-text-secondary)]'
                          )}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                    {studyFolders.map((f) => {
                      const picked = wsFolderIds.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            setWsFolderIds((prev) =>
                              picked ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                            )
                          }
                          className={cn(
                            'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                            picked
                              ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                              : 'border-white/12 bg-white/[0.04] text-[var(--glass-text-secondary)]'
                          )}
                        >
                          📁 {f.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <GlassButton size="sm" variant="ghost" onClick={() => setWsCreating(false)}>
                      取消
                    </GlassButton>
                    <GlassButton size="sm" variant="accent" type="submit">
                      保存工作区
                    </GlassButton>
                  </div>
                </form>
              )}

              {/* Grouped App Launch Grid */}
              {filteredConnectors.length > 0 || filteredFolders.length > 0 ? (
                <section>
                  <div className="mb-3 flex items-center gap-2 text-[11px] font-medium tracking-wider text-[var(--glass-text-muted)]">
                    <span>常用入口</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 md:grid-cols-6">
                    {filteredConnectors.map((connector, i) => {
                      const blocked = !checkConnectorAccess(connector).allowed;
                      return (
                        <button
                          key={connector.id}
                          data-launch
                          data-selected={selected(i)}
                          type="button"
                          onClick={() => void handleLaunchConnector(connector)}
                          className={cn(
                            'lg-interactive data-[selected=true]:bg-white/15 group flex flex-col items-center gap-2 rounded-2xl p-3 text-center',
                            blocked && 'opacity-70'
                          )}
                        >
                          <span className="flex size-12 items-center justify-center rounded-2xl border border-white/18 bg-white/[0.08] shadow-[0_8px_18px_-8px_rgba(0,0,0,0.65)] transition-transform duration-150 group-hover:scale-[1.03]">
                            <ConnectorGlyph
                              iconKey={connector.iconKey}
                              accentColor={connector.accentColor}
                              className="size-6"
                            />
                          </span>
                          <span className="max-w-full truncate text-xs font-medium text-[var(--glass-text)]">
                            {connector.name}
                          </span>
                        </button>
                      );
                    })}

                    {filteredFolders.map((folder, i) => (
                      <button
                        key={folder.id}
                        data-launch
                        data-selected={selected(filteredConnectors.length + i)}
                        type="button"
                        onClick={() => void handleOpenFolder(folder.path, folder.name)}
                        className="lg-interactive data-[selected=true]:bg-white/15 group flex flex-col items-center gap-2 rounded-2xl p-3 text-center"
                      >
                        <span
                          className="flex size-12 items-center justify-center rounded-2xl border border-white/18 bg-white/[0.08] shadow-[0_8px_18px_-8px_rgba(0,0,0,0.65)] transition-transform duration-150 group-hover:scale-[1.03]"
                          style={{ color: 'var(--scene-accent)' }}
                        >
                          <FolderOpen className="size-6" aria-hidden="true" />
                        </span>
                        <span className="max-w-full truncate text-xs font-medium text-[var(--glass-text)]">
                          {folder.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ) : matches.length ? null : (
                <div className="py-10 text-center text-xs text-[var(--glass-text-muted)]">
                  没有匹配「{query}」的入口，试试清空搜索或切换分类。
                </div>
              )}

              {/* One-Click Study Workspaces */}
              {matches.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[var(--glass-text-muted)]">
                    <Layers className="size-3.5" aria-hidden="true" />
                    <span>一键学习工作区</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {matches.map((ws, i) => {
                      const modeName = ws.focusModeId
                        ? focusModes.find((m) => m.id === ws.focusModeId)?.nameZh
                        : null;
                      return (
                        <div
                          key={ws.id}
                          className="group flex items-start justify-between gap-3 rounded-2xl border border-[var(--glass-border-subtle)] bg-white/[0.045] p-4 transition-colors duration-150 hover:bg-white/[0.08]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-white">
                                {ws.name}
                              </span>
                              {modeName && (
                                <span className="shrink-0 rounded-full border border-white/14 bg-white/[0.06] px-2 py-0.5 text-[10px] text-[var(--glass-text-secondary)]">
                                  {modeName}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--glass-text-secondary)]">
                              {ws.description}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setWsToDelete(ws)}
                              aria-label={`删除工作区 ${ws.name}`}
                              className="flex size-8 items-center justify-center rounded-xl text-[var(--glass-text-muted)] opacity-0 transition-opacity hover:bg-rose-500/20 hover:text-rose-200 group-hover:opacity-100 focus-visible:opacity-100"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-launch
                              data-selected={selected(
                                filteredConnectors.length + filteredFolders.length + i
                              )}
                              onClick={() => void handleLaunchWorkspace(ws)}
                              aria-label={`启动 ${ws.name}`}
                              className="lg-interactive data-[selected=true]:ring-2 data-[selected=true]:ring-white/80 inline-flex h-8 items-center gap-1 rounded-xl border border-white/22 bg-white/14 px-3 text-xs font-medium text-white"
                            >
                              <Play className="size-3 fill-current" aria-hidden="true" />
                              <span>启动</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Bottom-Right Live Glass Opacity Slider (GlassBoard signature control) */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[var(--glass-divider)] px-6 py-3">
              <span className="text-[11px] text-[var(--glass-text-muted)]">
                ↑ ↓ 选择 · 回车打开搜索结果 · Esc 收起
              </span>

              <div className="flex items-center gap-3">
                <span className="font-numeric whitespace-nowrap text-[11px] font-medium text-[var(--glass-text-secondary)]">
                  玻璃浓度 {opacityPct}%
                </span>
                <Slider.Root
                  className="relative flex h-5 w-32 touch-none select-none items-center"
                  min={46}
                  max={82}
                  step={1}
                  value={[opacityPct]}
                  onValueChange={([v]) => updateSettings({ glassOpacity: v / 100 })}
                  aria-label="全局玻璃浓度"
                >
                  <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-white/18">
                    <Slider.Range className="absolute h-full rounded-full bg-white/85" />
                  </Slider.Track>
                  <Slider.Thumb className="block size-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 hover:scale-110" />
                </Slider.Root>
              </div>
            </div>
          </LiquidGlassSurface>
        </Dialog.Content>
      </Dialog.Portal>

      {/* Confirm workspace deletion */}
      <AlertDialog.Root
        open={wsToDelete !== null}
        onOpenChange={(next) => {
          if (!next) setWsToDelete(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/50 backdrop-blur-xs" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none">
            <LiquidGlassSurface variant="elevated" className="anim-glass-enter rounded-3xl p-6">
              <AlertDialog.Title className="text-base font-semibold text-white">
                删除该工作区？
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-xs text-[var(--glass-text-secondary)]">
                确定移除「{wsToDelete?.name}」吗？不会删除任何已绑定的应用入口或本地文件夹。
              </AlertDialog.Description>
              <div className="mt-5 flex justify-end gap-2">
                <AlertDialog.Cancel asChild>
                  <GlassButton size="sm" variant="default">
                    取消
                  </GlassButton>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <GlassButton
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      if (wsToDelete) {
                        deleteWorkspace(wsToDelete.id);
                        pushToast(`已删除工作区「${wsToDelete.name}」`, 'info');
                      }
                      setWsToDelete(null);
                    }}
                  >
                    确认删除
                  </GlassButton>
                </AlertDialog.Action>
              </div>
            </LiquidGlassSurface>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Dialog.Root>
  );
}
