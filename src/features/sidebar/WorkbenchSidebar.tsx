import { useEffect, useMemo, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  File,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Home,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  PenTool,
  Plus,
  Puzzle,
  Settings,
  Target,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  GlassButton,
  GlassPill,
  LiquidGlassSurface,
} from '../../components/glass/LiquidGlassSurface';
import { OFFICIAL_EXTENSIONS } from '../../extensions/registry';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { desktopBridge, isTauriRuntime } from '../../platform/desktopBridge';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type {
  AppConnector,
  ConnectorIconKey,
  DirectoryEntry,
  NavRoute,
  StudyFolder,
} from '../../types/workspace';
import { FOCUS_COLOR_SWATCHES } from '../focus/focusMeta';
import { CONNECTOR_ICON_KEYS, ConnectorGlyph } from './ConnectorGlyph';

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getEntryIcon(entry: DirectoryEntry): LucideIcon {
  if (entry.isDir) return Folder;
  const ext = entry.extension.toLowerCase();
  if (ext === 'md' || ext === 'txt' || ext === 'pdf') return FileText;
  if (ext === 'json' || ext === 'ts' || ext === 'tsx' || ext === 'js' || ext === 'py' || ext === 'rs') {
    return FileCode2;
  }
  return File;
}

interface ConnectorFormState {
  id: string | null;
  name: string;
  kind: 'url' | 'app';
  target: string;
  iconKey: ConnectorIconKey;
  accentColor: string;
  category: AppConnector['category'];
}

const EMPTY_CONNECTOR_FORM: ConnectorFormState = {
  id: null,
  name: '',
  kind: 'url',
  target: 'https://',
  iconKey: 'globe',
  accentColor: '#5b8def',
  category: 'custom',
};

export function WorkbenchSidebar() {
  const { t, isZh } = useI18n();

  const activeRoute = useWorkspaceStore((s) => s.activeRoute);
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const connectors = useWorkspaceStore((s) => s.connectors);
  const studyFolders = useWorkspaceStore((s) => s.studyFolders);
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const customExtensions = useWorkspaceStore((s) => s.customExtensions);
  // Subscribe to focusModes + timer so lock badges update immediately when mode changes
  const activeFocusModeId = useWorkspaceStore((s) => s.timer.activeFocusModeId);
  const focusModes = useWorkspaceStore((s) => s.focusModes);

  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const setSidebarCollapsed = useWorkspaceStore((s) => s.setSidebarCollapsed);
  const checkConnectorAccess = useWorkspaceStore((s) => s.checkConnectorAccess);
  const setPendingGuardConnector = useWorkspaceStore((s) => s.setPendingGuardConnector);
  const addConnector = useWorkspaceStore((s) => s.addConnector);
  const updateConnector = useWorkspaceStore((s) => s.updateConnector);
  const deleteConnector = useWorkspaceStore((s) => s.deleteConnector);
  const addStudyFolder = useWorkspaceStore((s) => s.addStudyFolder);
  const deleteStudyFolder = useWorkspaceStore((s) => s.deleteStudyFolder);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  // Connector Dialog state
  const [connectorDialogOpen, setConnectorDialogOpen] = useState(false);
  const [connectorForm, setConnectorForm] = useState<ConnectorFormState>(EMPTY_CONNECTOR_FORM);
  const [connectorError, setConnectorError] = useState<string | null>(null);
  const [connectorToDelete, setConnectorToDelete] = useState<AppConnector | null>(null);

  // Folder Dialog & Quick-peek state
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderPathInput, setFolderPathInput] = useState('');
  const [folderError, setFolderError] = useState<string | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<StudyFolder | null>(null);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [folderEntries, setFolderEntries] = useState<Record<string, DirectoryEntry[]>>({});
  const [loadingFolders, setLoadingFolders] = useState<Record<string, boolean>>({});

  const activeFocusMode = useMemo(
    () => focusModes.find((m) => m.id === activeFocusModeId),
    [focusModes, activeFocusModeId]
  );

  const pinnedFolders = useMemo(
    () => studyFolders.filter((f) => f.pinned),
    [studyFolders]
  );

  const activeExtensionCount = useMemo(() => {
    const allIds = new Set<string>([
      ...OFFICIAL_EXTENSIONS.map((e) => e.id),
      ...customExtensions.map((e) => e.id),
    ]);
    let count = 0;
    allIds.forEach((id) => {
      if (enabledExtensions[id]) count += 1;
    });
    return count;
  }, [enabledExtensions, customExtensions]);

  const primaryNavItems = useMemo(() => {
    const items: Array<{ route: NavRoute; label: string; Icon: LucideIcon }> = [
      { route: 'home', label: t.nav.home, Icon: Home },
      { route: 'focus', label: t.nav.focus, Icon: Target },
      { route: 'calendar', label: t.nav.calendar, Icon: CalendarDays },
    ];
    if (enabledExtensions['pen-box-studio']) {
      items.push({ route: 'penbox', label: t.nav.penbox, Icon: PenTool });
    }
    if (enabledExtensions['focus-analytics']) {
      items.push({ route: 'analytics', label: t.nav.analytics, Icon: BarChart3 });
    }
    return items;
  }, [t, enabledExtensions]);

  // Clear cached directory entries for removed folders
  useEffect(() => {
    const validIds = new Set(studyFolders.map((f) => f.id));
    setExpandedFolders((prev) => {
      const next: Record<string, boolean> = {};
      let changed = false;
      for (const [k, v] of Object.entries(prev)) {
        if (validIds.has(k)) next[k] = v;
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [studyFolders]);

  const handleLaunchConnector = async (connector: AppConnector) => {
    const access = checkConnectorAccess(connector);
    if (!access.allowed) {
      setPendingGuardConnector(connector);
      return;
    }

    try {
      if (connector.kind === 'url') {
        await desktopBridge.openExternalUrl(connector.target);
        pushToast(
          isZh ? `已打开「${connector.name}」` : `Opened "${connector.name}"`,
          'success'
        );
      } else {
        const res = await desktopBridge.launchLocalApp(connector.target);
        pushToast(
          res.simulated
            ? isZh
              ? `网页预览：桌面端将启动「${connector.name}」`
              : `Web preview: desktop app would launch "${connector.name}"`
            : isZh
              ? `正在启动「${connector.name}」`
              : `Launching "${connector.name}"`,
          res.simulated ? 'info' : 'success'
        );
      }
    } catch {
      pushToast(
        isZh ? `无法打开「${connector.name}」，请检查地址` : `Failed to open "${connector.name}"`,
        'warning'
      );
    }
  };

  const openAddConnectorDialog = () => {
    setConnectorForm(EMPTY_CONNECTOR_FORM);
    setConnectorError(null);
    setConnectorDialogOpen(true);
  };

  const openEditConnectorDialog = (connector: AppConnector) => {
    setConnectorForm({
      id: connector.id,
      name: connector.name,
      kind: connector.kind,
      target: connector.target,
      iconKey: connector.iconKey,
      accentColor: connector.accentColor,
      category: connector.category,
    });
    setConnectorError(null);
    setConnectorDialogOpen(true);
  };

  const handleSaveConnector = (e: React.FormEvent) => {
    e.preventDefault();
    const name = connectorForm.name.trim();
    let target = connectorForm.target.trim();

    if (!name) {
      setConnectorError(isZh ? '请输入应用或网站名称' : 'Please enter a name');
      return;
    }
    if (!target) {
      setConnectorError(
        connectorForm.kind === 'url'
          ? isZh
            ? '请输入有效网址（https://...）'
            : 'Please enter a valid URL'
          : isZh
            ? '请输入本地应用路径'
            : 'Please enter a local app path'
      );
      return;
    }

    if (connectorForm.kind === 'url') {
      if (!/^https?:\/\//i.test(target)) {
        if (/^[a-z]+:/i.test(target)) {
          setConnectorError(
            isZh ? '仅支持 http:// 或 https:// 协议网址' : 'Only http:// or https:// URLs are allowed'
          );
          return;
        }
        target = `https://${target}`;
      }
    }

    const payload = {
      name,
      kind: connectorForm.kind,
      target,
      iconKey: connectorForm.iconKey,
      accentColor: connectorForm.accentColor,
      category: connectorForm.category,
    };

    if (connectorForm.id) {
      updateConnector(connectorForm.id, payload);
      pushToast(isZh ? `已更新「${name}」` : `Updated "${name}"`, 'success');
    } else {
      addConnector(payload);
      pushToast(isZh ? `已添加「${name}」` : `Added "${name}"`, 'success');
    }

    setConnectorDialogOpen(false);
    setConnectorError(null);
  };

  const handleConfirmDeleteConnector = () => {
    if (!connectorToDelete) return;
    deleteConnector(connectorToDelete.id);
    pushToast(
      isZh ? `已移除「${connectorToDelete.name}」` : `Removed "${connectorToDelete.name}"`,
      'info'
    );
    setConnectorToDelete(null);
    setConnectorDialogOpen(false);
  };

  const handleAddFolderTrigger = async () => {
    if (isTauriRuntime()) {
      const picked = await desktopBridge.pickDirectory();
      if (picked) {
        addStudyFolder({ name: picked.name, path: picked.path, pinned: true });
        pushToast(
          isZh ? `已绑定文件夹「${picked.name}」` : `Linked folder "${picked.name}"`,
          'success'
        );
        return;
      }
    }
    setFolderNameInput('');
    setFolderPathInput('');
    setFolderError(null);
    setFolderDialogOpen(true);
  };

  const handleSaveManualFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const rawPath = folderPathInput.trim();
    if (!rawPath) {
      setFolderError(isZh ? '请输入文件夹路径' : 'Please enter a folder path');
      return;
    }
    const fallbackName =
      rawPath.replace(/\\/g, '/').split('/').filter(Boolean).pop() || 'Study Folder';
    const name = folderNameInput.trim() || fallbackName;
    addStudyFolder({ name, path: rawPath, pinned: true });
    pushToast(isZh ? `已绑定「${name}」` : `Linked "${name}"`, 'success');
    setFolderDialogOpen(false);
    setFolderError(null);
  };

  const handleOpenLocalPath = async (targetPath: string, displayName: string) => {
    try {
      const res = await desktopBridge.openLocalPath(targetPath);
      if (res.simulated) {
        pushToast(
          isZh
            ? `网页预览：桌面端将直接打开「${displayName}」`
            : `Web preview: desktop app would open "${displayName}"`,
          'info'
        );
      } else {
        pushToast(
          isZh ? `已打开「${displayName}」` : `Opened "${displayName}"`,
          'success'
        );
      }
    } catch {
      pushToast(
        isZh ? `无法打开「${displayName}」` : `Unable to open "${displayName}"`,
        'warning'
      );
    }
  };

  const handleToggleFolderExpand = async (folder: StudyFolder) => {
    const nextOpen = !expandedFolders[folder.id];
    setExpandedFolders((prev) => ({ ...prev, [folder.id]: nextOpen }));
    if (nextOpen && !folderEntries[folder.id]) {
      setLoadingFolders((prev) => ({ ...prev, [folder.id]: true }));
      try {
        const entries = await desktopBridge.listDirectoryEntries(folder.path);
        setFolderEntries((prev) => ({ ...prev, [folder.id]: entries }));
      } finally {
        setLoadingFolders((prev) => ({ ...prev, [folder.id]: false }));
      }
    }
  };

  const handleConfirmDeleteFolder = () => {
    if (!folderToDelete) return;
    deleteStudyFolder(folderToDelete.id);
    pushToast(
      isZh ? `已解绑「${folderToDelete.name}」` : `Unlinked "${folderToDelete.name}"`,
      'info'
    );
    setFolderToDelete(null);
  };

  return (
    <Tooltip.Provider delayDuration={180}>
      <LiquidGlassSurface
        variant="sidebar"
        refractionEdge={true}
        className={cn(
          'z-sidebar flex h-full min-h-0 shrink-0 flex-col rounded-[24px] border border-[var(--glass-border)] select-none overflow-hidden',
          'pt-3.5 pb-3',
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            'flex items-center gap-2 px-3 pb-3',
            sidebarCollapsed ? 'flex-col justify-center' : 'justify-between'
          )}
        >
          <button
            type="button"
            onClick={() => setActiveRoute('home')}
            aria-label={t.appName}
            className="flex min-w-0 items-center gap-2.5 rounded-xl p-1 text-left transition-colors duration-150 ease-out hover:bg-[var(--glass-surface-hover)]"
          >
            {/* Minimal calm desk/clock brand mark */}
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/25 shadow-sm"
              style={{
                background:
                  'linear-gradient(145deg, var(--scene-accent) 0%, rgba(45,62,82,0.88) 100%)',
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="size-4.5 text-white" fill="none">
                <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M12 7.8V12l2.8 1.9"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            {!sidebarCollapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold tracking-tight text-[var(--glass-text)]">
                  {t.appName}
                </span>
                {activeFocusMode && (
                  <span className="flex items-center gap-1 text-[10px] text-[var(--glass-text-muted)]">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: activeFocusMode.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {isZh ? activeFocusMode.nameZh : activeFocusMode.nameEn}
                    </span>
                  </span>
                )}
              </span>
            )}
          </button>

          <SidebarTooltip label={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar} enabled={sidebarCollapsed}>
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
              className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.95]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </button>
          </SidebarTooltip>
        </div>

        {/* Primary Navigation */}
        <nav className="space-y-0.5 px-2.5" aria-label={t.appName}>
          {primaryNavItems.map(({ route, label, Icon }) => {
            const isActive = activeRoute === route;
            return (
              <SidebarTooltip key={route} label={label} enabled={sidebarCollapsed}>
                <button
                  type="button"
                  onClick={() => setActiveRoute(route)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={label}
                  className={cn(
                    'group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.985]',
                    sidebarCollapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                      : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                  )}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full"
                      style={{ backgroundColor: 'var(--scene-accent)' }}
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn('size-4 shrink-0', isActive ? 'text-[var(--scene-accent)]' : '')}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </button>
              </SidebarTooltip>
            );
          })}
        </nav>

        <div className="mx-3 my-3 h-px bg-[var(--glass-divider)]" aria-hidden="true" />

        {/* Scrollable Middle: App Connectors & Study Folders */}
        <div className="glass-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-2.5 pb-3">
          {/* App Connectors */}
          <section aria-label={t.sidebar.appConnectors}>
            <div
              className={cn(
                'mb-1.5 flex items-center px-1',
                sidebarCollapsed ? 'justify-center' : 'justify-between'
              )}
            >
              {!sidebarCollapsed && (
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--glass-text-muted)]">
                  {t.sidebar.appConnectors}
                </h2>
              )}
              <SidebarTooltip label={t.sidebar.addConnector} enabled={sidebarCollapsed}>
                <button
                  type="button"
                  onClick={openAddConnectorDialog}
                  aria-label={t.sidebar.addConnector}
                  className="flex size-6 items-center justify-center rounded-lg text-[var(--glass-text-muted)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.94]"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              </SidebarTooltip>
            </div>

            <div className="space-y-0.5">
              {connectors.map((connector) => {
                const access = checkConnectorAccess(connector);
                const blocked = !access.allowed;
                const tooltipText = blocked
                  ? `${connector.name} · ${t.sidebar.blockedInFocus}`
                  : connector.name;

                return (
                  <div
                    key={connector.id}
                    className={cn(
                      'group relative flex items-center rounded-xl transition-colors duration-150 ease-out hover:bg-[var(--glass-surface-hover)]',
                      sidebarCollapsed ? 'justify-center' : 'gap-1 pr-1'
                    )}
                  >
                    <SidebarTooltip label={tooltipText} enabled={sidebarCollapsed}>
                      <button
                        type="button"
                        onClick={() => {
                          void handleLaunchConnector(connector);
                        }}
                        aria-label={tooltipText}
                        className={cn(
                          'relative flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[13px] transition-[transform,opacity] duration-150 ease-out active:scale-[0.985]',
                          sidebarCollapsed && 'justify-center px-0 py-2',
                          blocked ? 'opacity-65 hover:opacity-90' : 'opacity-100'
                        )}
                      >
                        <span className="relative flex size-6 shrink-0 items-center justify-center rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]">
                          <ConnectorGlyph
                            iconKey={connector.iconKey}
                            accentColor={connector.accentColor}
                          />
                          {blocked && sidebarCollapsed && (
                            <span
                              className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-elevated-bg)]"
                              style={{ color: activeFocusMode?.color || 'var(--scene-accent)' }}
                              aria-hidden="true"
                            >
                              <Lock className="size-2" />
                            </span>
                          )}
                        </span>

                        {!sidebarCollapsed && (
                          <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                            <span className="truncate font-medium text-[var(--glass-text)]">
                              {connector.name}
                            </span>
                            {blocked && (
                              <Lock
                                className="size-3 shrink-0"
                                style={{ color: activeFocusMode?.color || 'var(--scene-accent)' }}
                                aria-label={t.sidebar.blockedInFocus}
                              />
                            )}
                          </span>
                        )}
                      </button>
                    </SidebarTooltip>

                    {!sidebarCollapsed && (
                      <button
                        type="button"
                        onClick={() => openEditConnectorDialog(connector)}
                        aria-label={isZh ? `编辑 ${connector.name}` : `Edit ${connector.name}`}
                        className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] opacity-0 transition-[opacity,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-active)] hover:text-[var(--glass-text)] focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Study Folders */}
          <section aria-label={t.sidebar.studyFolders}>
            <div
              className={cn(
                'mb-1.5 flex items-center px-1',
                sidebarCollapsed ? 'justify-center' : 'justify-between'
              )}
            >
              {!sidebarCollapsed && (
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--glass-text-muted)]">
                  {t.sidebar.studyFolders}
                </h2>
              )}
              <SidebarTooltip label={t.sidebar.addFolder} enabled={sidebarCollapsed}>
                <button
                  type="button"
                  onClick={() => {
                    void handleAddFolderTrigger();
                  }}
                  aria-label={t.sidebar.addFolder}
                  className="flex size-6 items-center justify-center rounded-lg text-[var(--glass-text-muted)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.94]"
                >
                  <FolderPlus className="size-3.5" aria-hidden="true" />
                </button>
              </SidebarTooltip>
            </div>

            {pinnedFolders.length === 0 ? (
              !sidebarCollapsed && (
                <p className="px-2 py-2 text-xs text-[var(--glass-text-muted)]">
                  {t.sidebar.noFolders}
                </p>
              )
            ) : (
              <div className="space-y-1">
                {pinnedFolders.map((folder) => {
                  const isExpanded = Boolean(expandedFolders[folder.id]);
                  const isLoading = Boolean(loadingFolders[folder.id]);
                  const entries = folderEntries[folder.id] ?? [];

                  if (sidebarCollapsed) {
                    return (
                      <SidebarTooltip key={folder.id} label={folder.name} enabled>
                        <button
                          type="button"
                          onClick={() => {
                            void handleOpenLocalPath(folder.path, folder.name);
                          }}
                          aria-label={`${t.sidebar.openFolder}: ${folder.name}`}
                          className="flex w-full items-center justify-center rounded-xl py-2 text-[var(--glass-text-secondary)] transition-[transform,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-[0.95]"
                        >
                          <FolderOpen className="size-4" aria-hidden="true" />
                        </button>
                      </SidebarTooltip>
                    );
                  }

                  return (
                    <div key={folder.id} className="space-y-0.5">
                      <div className="group flex items-center gap-0.5 rounded-xl pr-1 transition-colors duration-150 ease-out hover:bg-[var(--glass-surface-hover)]">
                        <button
                          type="button"
                          onClick={() => {
                            void handleToggleFolderExpand(folder);
                          }}
                          aria-label={
                            isExpanded
                              ? `${t.sidebar.hideFiles}: ${folder.name}`
                              : `${t.sidebar.previewFiles}: ${folder.name}`
                          }
                          aria-expanded={isExpanded}
                          className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] transition-colors duration-150 hover:text-[var(--glass-text)]"
                        >
                          {isExpanded ? (
                            <ChevronDown className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="size-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            void handleOpenLocalPath(folder.path, folder.name);
                          }}
                          title={`${t.sidebar.openFolder}: ${folder.path}`}
                          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
                        >
                          <FolderOpen
                            className="size-4 shrink-0"
                            style={{ color: 'var(--scene-accent)' }}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-[var(--glass-text)]">
                              {folder.name}
                            </span>
                            <span className="block truncate text-[10px] text-[var(--glass-text-muted)]">
                              {folder.path}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFolderToDelete(folder)}
                          aria-label={isZh ? `移除 ${folder.name}` : `Unlink ${folder.name}`}
                          className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[var(--glass-text-muted)] opacity-0 transition-[opacity,background-color,color] duration-150 ease-out hover:bg-[var(--glass-surface-active)] hover:text-rose-300 focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="ml-4 space-y-0.5 border-l border-[var(--glass-divider)] pl-2.5 pt-0.5">
                          {isLoading ? (
                            <div className="px-2 py-1.5 text-[11px] text-[var(--glass-text-muted)]">
                              {isZh ? '加载中…' : 'Loading…'}
                            </div>
                          ) : entries.length === 0 ? (
                            <div className="px-2 py-1.5 text-[11px] text-[var(--glass-text-muted)]">
                              {t.sidebar.emptyFiles}
                            </div>
                          ) : (
                            entries.map((entry) => {
                              const EntryIcon = getEntryIcon(entry);
                              return (
                                <button
                                  key={entry.path}
                                  type="button"
                                  onClick={() => {
                                    void handleOpenLocalPath(entry.path, entry.name);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors duration-150 ease-out hover:bg-[var(--glass-surface-hover)]"
                                >
                                  <EntryIcon
                                    className="size-3.5 shrink-0 text-[var(--glass-text-muted)]"
                                    aria-hidden="true"
                                  />
                                  <span className="min-w-0 flex-1 truncate text-[11px] text-[var(--glass-text-secondary)]">
                                    {entry.name}
                                  </span>
                                  {!entry.isDir && (
                                    <span className="font-numeric shrink-0 text-[10px] text-[var(--glass-text-muted)]">
                                      {formatBytes(entry.sizeBytes)}
                                    </span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Bottom Pinned Utility Bar */}
        <div className="space-y-0.5 border-t border-[var(--glass-divider)] px-2.5 pt-2.5">
          <SidebarTooltip label={t.nav.extensions} enabled={sidebarCollapsed}>
            <button
              type="button"
              onClick={() => setActiveRoute('extensions')}
              aria-current={activeRoute === 'extensions' ? 'page' : undefined}
              aria-label={t.nav.extensions}
              className={cn(
                'relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.985]',
                sidebarCollapsed && 'justify-center px-0',
                activeRoute === 'extensions'
                  ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                  : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
              )}
            >
              <span className="relative flex items-center justify-center">
                <Puzzle className="size-4 shrink-0" aria-hidden="true" />
                {sidebarCollapsed && (
                  <span className="font-numeric absolute -right-2 -top-1.5 rounded-full bg-[var(--scene-accent)] px-1 text-[9px] font-semibold leading-[14px] text-white">
                    {activeExtensionCount}
                  </span>
                )}
              </span>
              {!sidebarCollapsed && (
                <>
                  <span className="flex-1 truncate text-left">{t.nav.extensions}</span>
                  <GlassPill className="font-numeric px-1.5 py-0 text-[10px]">
                    {activeExtensionCount}
                  </GlassPill>
                </>
              )}
            </button>
          </SidebarTooltip>

          <SidebarTooltip label={t.nav.settings} enabled={sidebarCollapsed}>
            <button
              type="button"
              onClick={() => setActiveRoute('settings')}
              aria-current={activeRoute === 'settings' ? 'page' : undefined}
              aria-label={t.nav.settings}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.985]',
                sidebarCollapsed && 'justify-center px-0',
                activeRoute === 'settings'
                  ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                  : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
              )}
            >
              <Settings className="size-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && (
                <span className="truncate">{t.nav.settings}</span>
              )}
            </button>
          </SidebarTooltip>
        </div>

        {/* Add / Edit App Connector Dialog */}
        <Dialog.Root open={connectorDialogOpen} onOpenChange={setConnectorDialogOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 outline-none">
              <LiquidGlassSurface
                variant="elevated"
                refractionLens
                className="anim-glass-enter rounded-[28px] p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Dialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                      {connectorForm.id
                        ? isZh
                          ? '编辑应用连接口'
                          : 'Edit App Connector'
                        : t.sidebar.addConnector}
                    </Dialog.Title>
                    <Dialog.Description className="mt-0.5 text-xs text-[var(--glass-text-muted)]">
                      {isZh
                        ? '添加常用学习网页或本地桌面应用路径（.app / .exe）'
                        : 'Add a study website URL or local app path (.app / .exe)'}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label={t.common.close}
                      className="flex size-7 items-center justify-center rounded-full text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>

                <form onSubmit={handleSaveConnector} className="mt-4 space-y-4">
                  {/* Kind toggle */}
                  <div className="flex rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-1">
                    {(['url', 'app'] as const).map((kind) => {
                      const active = connectorForm.kind === kind;
                      return (
                        <button
                          key={kind}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setConnectorForm((prev) => ({
                              ...prev,
                              kind,
                              target:
                                prev.kind !== kind
                                  ? kind === 'url'
                                    ? 'https://'
                                    : ''
                                  : prev.target,
                              iconKey:
                                prev.kind !== kind
                                  ? kind === 'url'
                                    ? 'globe'
                                    : 'app'
                                  : prev.iconKey,
                            }))
                          }
                          className={cn(
                            'flex-1 rounded-full py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                            active
                              ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                              : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
                          )}
                        >
                          {kind === 'url'
                            ? isZh
                              ? '网站网址 (URL)'
                              : 'Website URL'
                            : isZh
                              ? '本地应用 (.app/.exe)'
                              : 'Local App'}
                        </button>
                      );
                    })}
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {isZh ? '名称' : 'Name'}
                    </span>
                    <input
                      type="text"
                      value={connectorForm.name}
                      placeholder={connectorForm.kind === 'url' ? 'Notion / ArXiv' : 'VS Code'}
                      onChange={(e) =>
                        setConnectorForm((p) => ({ ...p, name: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none focus:border-[var(--scene-accent)]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {connectorForm.kind === 'url'
                        ? isZh
                          ? '网址'
                          : 'Target URL'
                        : isZh
                          ? '应用路径'
                          : 'Executable / App Path'}
                    </span>
                    <input
                      type="text"
                      value={connectorForm.target}
                      placeholder={
                        connectorForm.kind === 'url'
                          ? 'https://arxiv.org'
                          : '/Applications/Obsidian.app'
                      }
                      onChange={(e) =>
                        setConnectorForm((p) => ({ ...p, target: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none focus:border-[var(--scene-accent)]"
                    />
                  </label>

                  {/* Icon selector */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {isZh ? '图标' : 'Icon'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CONNECTOR_ICON_KEYS.map(({ key, labelZh, labelEn }) => {
                        const active = connectorForm.iconKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-label={isZh ? labelZh : labelEn}
                            aria-pressed={active}
                            onClick={() =>
                              setConnectorForm((p) => ({ ...p, iconKey: key }))
                            }
                            className={cn(
                              'flex size-8 items-center justify-center rounded-xl border transition-[transform,background-color,border-color] duration-150 ease-out active:scale-95',
                              active
                                ? 'border-[var(--scene-accent)] bg-[var(--glass-surface-active)]'
                                : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]'
                            )}
                          >
                            <ConnectorGlyph
                              iconKey={key}
                              accentColor={connectorForm.accentColor}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Calm Accent Swatches */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {isZh ? '色标' : 'Color'}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {FOCUS_COLOR_SWATCHES.map((swatch) => {
                        const active =
                          connectorForm.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            aria-label={isZh ? swatch.labelZh : swatch.labelEn}
                            aria-pressed={active}
                            onClick={() =>
                              setConnectorForm((p) => ({ ...p, accentColor: swatch.hex }))
                            }
                            className={cn(
                              'size-6 rounded-full border border-white/30 transition-transform duration-150 hover:scale-110',
                              active && 'ring-2 ring-[var(--glass-text)] ring-offset-2 ring-offset-transparent'
                            )}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {connectorError && (
                    <p className="text-xs text-rose-300" role="alert">
                      {connectorError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div>
                      {connectorForm.id && (
                        <GlassButton
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            const found = connectors.find((c) => c.id === connectorForm.id);
                            if (found) setConnectorToDelete(found);
                          }}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>{t.common.delete}</span>
                        </GlassButton>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Dialog.Close asChild>
                        <GlassButton variant="default" size="sm">
                          {t.common.cancel}
                        </GlassButton>
                      </Dialog.Close>
                      <GlassButton type="submit" variant="accent" size="sm">
                        {connectorForm.id ? t.common.save : t.common.add}
                      </GlassButton>
                    </div>
                  </div>
                </form>
              </LiquidGlassSurface>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Delete Connector AlertDialog */}
        <AlertDialog.Root
          open={connectorToDelete !== null}
          onOpenChange={(open) => {
            if (!open) setConnectorToDelete(null);
          }}
        >
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
            <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none">
              <LiquidGlassSurface
                variant="elevated"
                refractionLens
                className="anim-glass-enter rounded-[26px] p-6"
              >
                <AlertDialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                  {isZh ? '移除此连接口？' : 'Remove connector?'}
                </AlertDialog.Title>
                <AlertDialog.Description className="mt-2 text-sm text-[var(--glass-text-secondary)]">
                  {connectorToDelete
                    ? isZh
                      ? `确定从侧栏移除「${connectorToDelete.name}」吗？`
                      : `Remove "${connectorToDelete.name}" from the sidebar?`
                    : ''}
                </AlertDialog.Description>
                <div className="mt-5 flex justify-end gap-2">
                  <AlertDialog.Cancel asChild>
                    <GlassButton variant="default" size="sm">
                      {t.common.cancel}
                    </GlassButton>
                  </AlertDialog.Cancel>
                  <AlertDialog.Action asChild>
                    <GlassButton
                      variant="danger"
                      size="sm"
                      onClick={handleConfirmDeleteConnector}
                    >
                      {t.common.delete}
                    </GlassButton>
                  </AlertDialog.Action>
                </div>
              </LiquidGlassSurface>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>

        {/* Manual Folder Path Dialog (web preview fallback / custom path) */}
        <Dialog.Root open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none">
              <LiquidGlassSurface
                variant="elevated"
                refractionLens
                className="anim-glass-enter rounded-[28px] p-6"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Dialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                      {t.sidebar.addFolder}
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 text-xs text-[var(--glass-text-muted)]">
                      {isZh
                        ? '当前处于网页预览或手动录入模式，请输入本地学习目录路径。'
                        : 'Enter a folder path to pin it (native picker runs automatically on desktop).'}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label={t.common.close}
                      className="flex size-7 items-center justify-center rounded-full text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>

                <form onSubmit={handleSaveManualFolder} className="mt-4 space-y-3.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {isZh ? '显示名称（可选）' : 'Display name (optional)'}
                    </span>
                    <input
                      type="text"
                      value={folderNameInput}
                      placeholder={isZh ? '例如：论文资料' : 'e.g. Thesis Notes'}
                      onChange={(e) => setFolderNameInput(e.target.value)}
                      className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none focus:border-[var(--scene-accent)]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                      {isZh ? '文件夹路径' : 'Folder path'}
                    </span>
                    <input
                      type="text"
                      value={folderPathInput}
                      placeholder="~/Documents/MyCourse"
                      onChange={(e) => setFolderPathInput(e.target.value)}
                      className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none focus:border-[var(--scene-accent)]"
                    />
                  </label>

                  {folderError && (
                    <p className="text-xs text-rose-300" role="alert">
                      {folderError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <Dialog.Close asChild>
                      <GlassButton variant="default" size="sm">
                        {t.common.cancel}
                      </GlassButton>
                    </Dialog.Close>
                    <GlassButton type="submit" variant="accent" size="sm">
                      {t.common.add}
                    </GlassButton>
                  </div>
                </form>
              </LiquidGlassSurface>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Delete Study Folder AlertDialog */}
        <AlertDialog.Root
          open={folderToDelete !== null}
          onOpenChange={(open) => {
            if (!open) setFolderToDelete(null);
          }}
        >
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
            <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none">
              <LiquidGlassSurface
                variant="elevated"
                refractionLens
                className="anim-glass-enter rounded-[26px] p-6"
              >
                <AlertDialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                  {isZh ? '解绑学习文件夹？' : 'Unlink study folder?'}
                </AlertDialog.Title>
                <AlertDialog.Description className="mt-2 text-sm text-[var(--glass-text-secondary)]">
                  {folderToDelete
                    ? isZh
                      ? `仅移除侧栏快捷入口「${folderToDelete.name}」，不会删除磁盘上的本地文件。`
                      : `Removes the "${folderToDelete.name}" shortcut only. Local files will not be deleted.`
                    : ''}
                </AlertDialog.Description>
                <div className="mt-5 flex justify-end gap-2">
                  <AlertDialog.Cancel asChild>
                    <GlassButton variant="default" size="sm">
                      {t.common.cancel}
                    </GlassButton>
                  </AlertDialog.Cancel>
                  <AlertDialog.Action asChild>
                    <GlassButton
                      variant="danger"
                      size="sm"
                      onClick={handleConfirmDeleteFolder}
                    >
                      {t.common.delete}
                    </GlassButton>
                  </AlertDialog.Action>
                </div>
              </LiquidGlassSurface>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </LiquidGlassSurface>
    </Tooltip.Provider>
  );
}

function SidebarTooltip({
  label,
  enabled,
  children,
}: {
  label: string;
  enabled: boolean;
  children: React.ReactNode;
}) {
  if (!enabled) return <>{children}</>;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          className="lg-surface lg-elevated anim-glass-enter z-popover rounded-xl px-2.5 py-1 text-xs font-medium text-[var(--glass-text)]"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
