import { useMemo, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Armchair,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Command,
  Droplets,
  ExternalLink,
  PenTool,
  Plus,
  Puzzle,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import type { ExtensionCategory, ExtensionManifest } from '../../types/workspace';
import { OFFICIAL_EXTENSIONS, validateCustomExtensionManifest } from '../../extensions/registry';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { desktopBridge } from '../../platform/desktopBridge';
import { cn } from '../../lib/cn';
import { GlassButton, GlassPill, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

const SAMPLE_EXTENSION_JSON = JSON.stringify(
  {
    id: 'arxiv-paper-shelf',
    nameZh: 'ArXiv 论文速查',
    nameEn: 'ArXiv Paper Shelf',
    descriptionZh: '在工作台快速直达最新学术预印本，辅助深度文献精读。',
    descriptionEn: 'Quickly jump to fresh research preprints during deep study sessions.',
    version: '1.0.0',
    author: 'Community',
    slots: ['sidebar', 'top-bar'],
    permissions: ['network:external-link'],
    quickActionLabelZh: '打开 ArXiv',
    quickActionLabelEn: 'Open ArXiv',
    quickActionUrl: 'https://arxiv.org',
  },
  null,
  2
);

const SLOT_LABELS: Record<ExtensionManifest['slots'][number], { zh: string; en: string }> = {
  desk: { zh: '桌面', en: 'Desk' },
  sidebar: { zh: '侧栏', en: 'Sidebar' },
  'top-bar': { zh: '顶栏', en: 'Top Bar' },
  modal: { zh: '弹窗', en: 'Modal' },
  shortcut: { zh: '快捷键', en: 'Shortcut' },
};

function ExtensionIcon({ icon }: { icon: ExtensionManifest['icon'] }) {
  const props = { className: 'size-5' };
  switch (icon) {
    case 'armchair':
      return <Armchair {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'pen-tool':
      return <PenTool {...props} />;
    case 'droplets':
      return <Droplets {...props} />;
    case 'waves':
      return <Waves {...props} />;
    case 'bar-chart':
      return <BarChart3 {...props} />;
    case 'command':
      return <Command {...props} />;
    case 'puzzle':
    default:
      return <Puzzle {...props} />;
  }
}

type FilterTab = 'all' | ExtensionCategory;

export function ExtensionCenterView() {
  const { t, isZh } = useI18n();
  const enabledExtensions = useWorkspaceStore((s) => s.enabledExtensions);
  const customExtensions = useWorkspaceStore((s) => s.customExtensions);
  const setExtensionEnabled = useWorkspaceStore((s) => s.setExtensionEnabled);
  const installCustomExtension = useWorkspaceStore((s) => s.installCustomExtension);
  const removeCustomExtension = useWorkspaceStore((s) => s.removeCustomExtension);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const setFurnitureDrawerOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [importOpen, setImportOpen] = useState(false);
  const [manifestText, setManifestText] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ExtensionManifest | null>(null);

  const allExtensions = useMemo(
    () => [...OFFICIAL_EXTENSIONS, ...customExtensions],
    [customExtensions]
  );

  const enabledCount = useMemo(
    () => allExtensions.filter((ext) => Boolean(enabledExtensions[ext.id])).length,
    [allExtensions, enabledExtensions]
  );

  const validation = useMemo(() => {
    if (!manifestText.trim()) return null;
    return validateCustomExtensionManifest(manifestText);
  }, [manifestText]);

  const tabCounts = useMemo(
    () => ({
      all: allExtensions.length,
      scene: allExtensions.filter((e) => e.category === 'scene').length,
      productivity: allExtensions.filter((e) => e.category === 'productivity').length,
      wellness: allExtensions.filter((e) => e.category === 'wellness').length,
      custom: customExtensions.length,
    }),
    [allExtensions, customExtensions.length]
  );

  const filteredExtensions = useMemo(() => {
    if (activeTab === 'all') return allExtensions;
    return allExtensions.filter((ext) => ext.category === activeTab);
  }, [allExtensions, activeTab]);

  const handleToggle = (ext: ExtensionManifest, nextEnabled: boolean) => {
    setExtensionEnabled(ext.id, nextEnabled);
    const label = isZh ? ext.nameZh : ext.nameEn;
    pushToast(
      isZh
        ? `${nextEnabled ? '已启用' : '已停用'}「${label}」`
        : `${nextEnabled ? 'Enabled' : 'Disabled'} "${label}"`,
      nextEnabled ? 'success' : 'info'
    );
  };

  const canQuickOpen = (ext: ExtensionManifest): boolean => {
    return (
      ext.id === 'furniture-studio' ||
      ext.id === 'ambient-soundscape' ||
      ext.id === 'command-palette' ||
      Boolean(ext.settingsRoute)
    );
  };

  const handleQuickOpen = (ext: ExtensionManifest) => {
    if (!enabledExtensions[ext.id]) {
      setExtensionEnabled(ext.id, true);
    }
    if (ext.id === 'furniture-studio') {
      setActiveRoute('home');
      setFurnitureDrawerOpen(true);
      return;
    }
    if (ext.id === 'ambient-soundscape') {
      setActiveRoute('home');
      setMixerOpen(true);
      return;
    }
    if (ext.id === 'command-palette') {
      setCommandPaletteOpen(true);
      return;
    }
    if (ext.settingsRoute) {
      setActiveRoute(ext.settingsRoute);
    }
  };

  const handleOpenExternal = async (ext: ExtensionManifest) => {
    if (!ext.quickActionUrl) return;
    try {
      await desktopBridge.openExternalUrl(ext.quickActionUrl);
    } catch {
      pushToast(
        isZh ? '链接地址无效或无法打开' : 'Unable to open extension link',
        'warning'
      );
    }
  };

  const handleInstall = () => {
    if (!validation?.valid || !validation.manifest) return;
    installCustomExtension(validation.manifest);
    pushToast(
      isZh
        ? `已安装自定义扩展「${validation.manifest.nameZh}」`
        : `Installed "${validation.manifest.nameEn}"`,
      'success'
    );
    setImportOpen(false);
    setManifestText('');
    setActiveTab('custom');
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    removeCustomExtension(pendingDelete.id);
    pushToast(
      isZh
        ? `已移除「${pendingDelete.nameZh}」`
        : `Removed "${pendingDelete.nameEn}"`,
      'info'
    );
    setPendingDelete(null);
  };

  const tabs: Array<{ value: FilterTab; label: string; count: number }> = [
    { value: 'all', label: t.extensions.tabAll, count: tabCounts.all },
    { value: 'scene', label: t.extensions.tabScene, count: tabCounts.scene },
    { value: 'productivity', label: t.extensions.tabProductivity, count: tabCounts.productivity },
    { value: 'wellness', label: t.extensions.tabWellness, count: tabCounts.wellness },
    { value: 'custom', label: t.extensions.tabCustom, count: tabCounts.custom },
  ];

  return (
    <div className="h-full overflow-y-auto glass-scroll p-5 sm:p-7 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-balance text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
                {t.extensions.title}
              </h1>
              <GlassPill className="font-numeric">
                <CheckCircle2 className="size-3.5 text-emerald-400" />
                {t.extensions.enabledCount.replace('{n}', String(enabledCount))}
              </GlassPill>
            </div>
            <p className="text-pretty mt-1.5 text-sm text-[var(--glass-text-secondary)]">
              {t.extensions.subtitle}
            </p>
          </div>

          <GlassButton variant="accent" onClick={() => setImportOpen(true)}>
            <Plus className="size-4" />
            {t.extensions.importCustom}
          </GlassButton>
        </header>

        {/* Category Filter Tabs */}
        <Tabs.Root value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
          <Tabs.List
            aria-label={isZh ? '扩展分类筛选' : 'Extension categories'}
            className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-1"
          >
            {tabs.map((tab) => (
              <Tabs.Trigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-[background-color,color] duration-150 ease-out',
                  'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]',
                  'data-[state=active]:bg-[var(--glass-surface-active)] data-[state=active]:text-[var(--glass-text)] data-[state=active]:shadow-sm'
                )}
              >
                <span>{tab.label}</span>
                <span className="font-numeric rounded-full bg-[var(--glass-input-bg)] px-1.5 py-0.5 text-[10px] text-[var(--glass-text-muted)]">
                  {tab.count}
                </span>
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <Tabs.Content value={activeTab} className="mt-5 outline-none">
            {filteredExtensions.length === 0 ? (
              <LiquidGlassSurface
                variant="frosted"
                className="flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center"
              >
                <span className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-muted)]">
                  <Puzzle className="size-6" />
                </span>
                <h2 className="text-sm font-semibold text-[var(--glass-text)]">
                  {isZh ? '还没有自定义扩展' : 'No custom extensions yet'}
                </h2>
                <p className="text-pretty mt-1.5 max-w-sm text-xs text-[var(--glass-text-secondary)]">
                  {isZh
                    ? '粘贴符合规范的 JSON 扩展清单即可挂载快捷入口或社区模块。'
                    : 'Paste a valid JSON extension manifest to mount custom study tools or links.'}
                </p>
                <GlassButton
                  variant="accent"
                  size="sm"
                  className="mt-4"
                  onClick={() => setImportOpen(true)}
                >
                  <Plus className="size-3.5" />
                  {t.extensions.importCustom}
                </GlassButton>
              </LiquidGlassSurface>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredExtensions.map((ext) => {
                  const isEnabled = Boolean(enabledExtensions[ext.id]);
                  const title = isZh ? ext.nameZh : ext.nameEn;
                  const desc = isZh ? ext.descriptionZh : ext.descriptionEn;
                  const externalLabel = isZh
                    ? ext.quickActionLabelZh ?? '打开链接'
                    : ext.quickActionLabelEn ?? 'Open Link';

                  return (
                    <LiquidGlassSurface
                      key={ext.id}
                      variant="frosted"
                      className={cn(
                        'flex flex-col rounded-3xl p-5 transition-opacity duration-150 ease-out',
                        !isEnabled && 'opacity-78'
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
                            style={{
                              color: isEnabled
                                ? 'var(--scene-accent)'
                                : 'var(--glass-text-muted)',
                            }}
                          >
                            <ExtensionIcon icon={ext.icon} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-[var(--glass-text)]">
                              {title}
                            </h3>
                            <p className="font-numeric truncate text-[11px] text-[var(--glass-text-muted)]">
                              v{ext.version} · {ext.author}
                            </p>
                          </div>
                        </div>

                        <Switch.Root
                          checked={isEnabled}
                          onCheckedChange={(checked) => handleToggle(ext, checked)}
                          aria-label={isZh ? `切换扩展：${title}` : `Toggle ${title}`}
                          className={cn(
                            'relative flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--glass-border-subtle)] transition-colors duration-150 ease-out',
                            isEnabled ? 'bg-[var(--scene-accent)]' : 'bg-[var(--glass-input-bg)]'
                          )}
                        >
                          <Switch.Thumb
                            className={cn(
                              'block size-[18px] rounded-full bg-white shadow-sm transition-transform duration-150 ease-out',
                              isEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                            )}
                          />
                        </Switch.Root>
                      </div>

                      <p className="text-pretty mt-3 flex-1 text-xs leading-relaxed text-[var(--glass-text-secondary)]">
                        {desc}
                      </p>

                      {/* Badges */}
                      <div className="mt-4 flex flex-wrap items-center gap-1.5">
                        <GlassPill
                          className={cn(
                            'text-[10px]',
                            ext.isOfficial
                              ? 'border-[var(--glass-border)] text-[var(--glass-text)]'
                              : 'border-amber-500/45 bg-amber-500/18 text-[var(--glass-text)]'
                          )}
                        >
                          {ext.isOfficial ? t.extensions.officialBadge : t.extensions.customBadge}
                        </GlassPill>
                        {ext.slots.map((slot) => (
                          <GlassPill key={slot} className="text-[10px]">
                            {isZh ? SLOT_LABELS[slot].zh : SLOT_LABELS[slot].en}
                          </GlassPill>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--glass-divider)] pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {canQuickOpen(ext) && (
                            <GlassButton
                              size="sm"
                              variant="default"
                              onClick={() => handleQuickOpen(ext)}
                            >
                              {t.extensions.openConfig}
                              <ArrowUpRight className="size-3.5" />
                            </GlassButton>
                          )}
                          {ext.quickActionUrl && (
                            <GlassButton
                              size="sm"
                              variant="default"
                              onClick={() => void handleOpenExternal(ext)}
                            >
                              {externalLabel}
                              <ExternalLink className="size-3.5" />
                            </GlassButton>
                          )}
                        </div>

                        {!ext.isOfficial && (
                          <GlassButton
                            size="sm"
                            variant="danger"
                            onClick={() => setPendingDelete(ext)}
                          >
                            <Trash2 className="size-3.5" />
                            {t.extensions.removeCustom}
                          </GlassButton>
                        )}
                      </div>
                    </LiquidGlassSurface>
                  );
                })}
              </div>
            )}
          </Tabs.Content>
        </Tabs.Root>

        {/* Footer SDK Callout */}
        <LiquidGlassSurface variant="clear" className="rounded-2xl px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
                <BookOpen className="size-4" />
              </span>
              <div className="text-xs text-[var(--glass-text-secondary)]">
                <p className="font-medium text-[var(--glass-text)]">
                  {isZh ? '开发者扩展指南' : 'Extension SDK'}
                </p>
                <p className="text-pretty mt-0.5">{t.extensions.sdkHint}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--glass-text-muted)]">
              <code className="rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2 py-1">
                docs/EXTENSION_SDK.md
              </code>
              <code className="rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2 py-1">
                extensions-template/
              </code>
            </div>
          </div>
        </LiquidGlassSurface>
      </div>

      {/* Import Custom Extension Dialog */}
      <Dialog.Root open={importOpen} onOpenChange={setImportOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-modal bg-black/50 backdrop-blur-sm" />
          <Dialog.Content
            className="fixed left-1/2 top-1/2 z-modal w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 outline-none"
          >
            <LiquidGlassSurface variant="elevated" refractionLens className="anim-glass-enter rounded-3xl p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Dialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                    {t.extensions.importCustom}
                  </Dialog.Title>
                  <Dialog.Description className="text-pretty mt-1 text-xs text-[var(--glass-text-secondary)]">
                    {isZh
                      ? '粘贴 JSON 扩展清单并实时校验，安装后可在列表中随时启停或移除。'
                      : 'Paste a JSON manifest below. It is validated live before installing.'}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <GlassButton
                    size="icon"
                    variant="ghost"
                    aria-label={t.common.close}
                    className="size-8 rounded-xl"
                  >
                    <X className="size-4" />
                  </GlassButton>
                </Dialog.Close>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="custom-ext-manifest"
                    className="text-xs font-medium text-[var(--glass-text-secondary)]"
                  >
                    {isZh ? 'JSON 清单内容' : 'Manifest JSON'}
                  </label>
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    onClick={() => setManifestText(SAMPLE_EXTENSION_JSON)}
                  >
                    {isZh ? '填入示例清单' : 'Fill Sample Manifest'}
                  </GlassButton>
                </div>

                <textarea
                  id="custom-ext-manifest"
                  value={manifestText}
                  onChange={(e) => setManifestText(e.target.value)}
                  spellCheck={false}
                  rows={11}
                  placeholder={`{\n  "id": "my-study-tool",\n  "nameZh": "我的工具",\n  "nameEn": "My Study Tool",\n  "slots": ["sidebar"]\n}`}
                  className="w-full resize-none rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--glass-text)] placeholder:text-[var(--glass-text-muted)] focus:border-[var(--scene-accent)] focus:outline-none"
                />

                {validation && (
                  <div
                    role="status"
                    className={cn(
                      'rounded-2xl border px-3.5 py-2.5 text-xs text-[var(--glass-text)]',
                      validation.valid
                        ? 'border-emerald-500/45 bg-emerald-500/15'
                        : 'border-rose-500/45 bg-rose-500/15'
                    )}
                  >
                    {validation.valid && validation.manifest ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">
                          {isZh ? '清单校验通过' : 'Valid manifest'}:{' '}
                          {isZh ? validation.manifest.nameZh : validation.manifest.nameEn}
                        </span>
                        <span className="font-mono text-[11px] opacity-80">
                          {validation.manifest.id} · v{validation.manifest.version}
                        </span>
                      </div>
                    ) : (
                      <span>{validation.error}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <Dialog.Close asChild>
                  <GlassButton variant="default">{t.common.cancel}</GlassButton>
                </Dialog.Close>
                <GlassButton
                  variant="accent"
                  disabled={!validation?.valid}
                  onClick={handleInstall}
                >
                  {isZh ? '安装扩展' : 'Install Extension'}
                </GlassButton>
              </div>
            </LiquidGlassSurface>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Remove Custom Extension AlertDialog */}
      <AlertDialog.Root
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/50 backdrop-blur-sm" />
          <AlertDialog.Content
            className="fixed left-1/2 top-1/2 z-modal w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 outline-none"
          >
            <LiquidGlassSurface variant="elevated" className="anim-glass-enter rounded-3xl p-6">
              <AlertDialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '移除自定义扩展？' : 'Remove custom extension?'}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-pretty mt-2 text-xs leading-relaxed text-[var(--glass-text-secondary)]">
                {pendingDelete
                  ? isZh
                    ? `确认从扩展中心移除「${pendingDelete.nameZh}」？后续仍可通过 JSON 清单重新导入。`
                    : `Remove "${pendingDelete.nameEn}" from your Extension Center? You can re-import its JSON manifest anytime.`
                  : ''}
              </AlertDialog.Description>
              <div className="mt-5 flex items-center justify-end gap-2">
                <AlertDialog.Cancel asChild>
                  <GlassButton variant="default">{t.common.cancel}</GlassButton>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <GlassButton variant="danger" onClick={handleConfirmDelete}>
                    {t.extensions.removeCustom}
                  </GlassButton>
                </AlertDialog.Action>
              </div>
            </LiquidGlassSurface>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
