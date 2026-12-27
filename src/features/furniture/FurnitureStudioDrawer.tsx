import React, { useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cat,
  Check,
  Disc3,
  Flame,
  LampDesk,
  Leaf,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  WALLPAPER_PRESETS,
  type ComputerStyle,
  type CupStyle,
  type DeskDecorType,
  type DeskSurfaceStyle,
  type PenBoxStyle,
  type WindowFrameStyle,
} from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

const WINDOW_FRAME_OPTIONS: Array<{ value: WindowFrameStyle; zh: string; en: string }> = [
  { value: 'modern-black', zh: '极简黑框', en: 'Modern Black' },
  { value: 'japanese-wood', zh: '日式原木', en: 'Japanese Wood' },
  { value: 'french-arch', zh: '法式拱窗', en: 'French Arch' },
  { value: 'frameless', zh: '无框全景', en: 'Frameless' },
];

const DESK_SURFACE_OPTIONS: Array<{
  value: DeskSurfaceStyle;
  zh: string;
  en: string;
  swatch: string;
}> = [
  {
    value: 'light-oak',
    zh: '浅橡木',
    en: 'Light Oak',
    swatch: 'linear-gradient(135deg, #dcc29d 0%, #bd996c 100%)',
  },
  {
    value: 'walnut',
    zh: '胡桃木',
    en: 'Walnut',
    swatch: 'linear-gradient(135deg, #7a5539 0%, #4b311f 100%)',
  },
  {
    value: 'cream-stone',
    zh: '奶油岩板',
    en: 'Cream Stone',
    swatch: 'linear-gradient(135deg, #eee8dc 0%, #d2c8b6 100%)',
  },
  {
    value: 'matte-white',
    zh: '雾面纯白',
    en: 'Matte White',
    swatch: 'linear-gradient(135deg, #f5f6f8 0%, #d8dce3 100%)',
  },
];

const COMPUTER_OPTIONS: Array<{ value: ComputerStyle; zh: string; en: string }> = [
  { value: 'silver-laptop', zh: '银色笔记本', en: 'Silver Laptop' },
  { value: 'studio-display', zh: 'Studio 显示屏', en: 'Studio Display' },
  { value: 'retro-cream', zh: '复古米白机', en: 'Retro Cream' },
  { value: 'dual-monitor', zh: '双屏工作站', en: 'Dual Monitor' },
];

const CUP_OPTIONS: Array<{ value: CupStyle; zh: string; en: string; tint: string }> = [
  {
    value: 'clear-glass',
    zh: '清透玻璃杯',
    en: 'Clear Glass',
    tint: 'linear-gradient(180deg, rgba(255,255,255,0.6) 0%, #8bc6e4 100%)',
  },
  {
    value: 'ceramic-tea',
    zh: '粗陶茶杯',
    en: 'Ceramic Tea',
    tint: 'linear-gradient(180deg, #f0e8da 0%, #b98b68 100%)',
  },
  {
    value: 'matte-thermos',
    zh: '雾面保温杯',
    en: 'Matte Thermos',
    tint: 'linear-gradient(180deg, #798a84 0%, #46544f 100%)',
  },
  {
    value: 'iced-matcha',
    zh: '冰抹茶拿铁',
    en: 'Iced Matcha',
    tint: 'linear-gradient(180deg, #62935b 0%, #efe9d8 100%)',
  },
];

const PENBOX_OPTIONS: Array<{ value: PenBoxStyle; zh: string; en: string; swatch: string }> = [
  {
    value: 'frosted-acrylic',
    zh: '磨砂亚克力',
    en: 'Frosted Acrylic',
    swatch: 'linear-gradient(135deg, rgba(255,255,255,0.72) 0%, rgba(210,220,232,0.5) 100%)',
  },
  {
    value: 'wood-drawer',
    zh: '胡桃木抽屉盒',
    en: 'Wood Drawer',
    swatch: 'linear-gradient(135deg, #9d6f45 0%, #684426 100%)',
  },
  {
    value: 'canvas-pouch',
    zh: '棉麻笔袋筒',
    en: 'Canvas Pouch',
    swatch: 'linear-gradient(135deg, #e7dcc8 0%, #c1b39b 100%)',
  },
  {
    value: 'brushed-aluminum',
    zh: '拉丝铝合金',
    en: 'Brushed Aluminum',
    swatch: 'linear-gradient(135deg, #eef1f5 0%, #9fa7b2 100%)',
  },
];

const DECOR_META: Record<
  DeskDecorType,
  { zh: string; en: string; icon: React.ComponentType<{ className?: string }> }
> = {
  lamp: { zh: '黄铜台灯', en: 'Brass Lamp', icon: LampDesk },
  plant: { zh: '龟背竹绿植', en: 'Monstera Plant', icon: Leaf },
  vinyl: { zh: '黑胶唱片机', en: 'Vinyl Player', icon: Disc3 },
  books: { zh: '精装参考书', en: 'Study Books', icon: BookOpen },
  cat: { zh: '午睡小猫', en: 'Sleeping Cat', icon: Cat },
  candle: { zh: '琥珀香薰蜡烛', en: 'Amber Candle', icon: Flame },
};

/**
 * Slide-over Liquid Glass drawer for live customization of scenic wallpaper,
 * window frame, desk surface, computer, cup, pen box, and decor layout.
 */
export function FurnitureStudioDrawer() {
  const open = useWorkspaceStore((s) => s.furnitureDrawerOpen);
  const setOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const furniture = useWorkspaceStore((s) => s.furniture);

  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const setWindowFrame = useWorkspaceStore((s) => s.setWindowFrame);
  const setDeskSurface = useWorkspaceStore((s) => s.setDeskSurface);
  const setComputerStyle = useWorkspaceStore((s) => s.setComputerStyle);
  const setCupStyle = useWorkspaceStore((s) => s.setCupStyle);
  const setPenBoxStyle = useWorkspaceStore((s) => s.setPenBoxStyle);
  const toggleDecorItem = useWorkspaceStore((s) => s.toggleDecorItem);
  const toggleDecorActive = useWorkspaceStore((s) => s.toggleDecorActive);
  const moveDecorItem = useWorkspaceStore((s) => s.moveDecorItem);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const { t, isZh } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedDecor = [...furniture.decorItems].sort((a, b) => a.slot - b.slot);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast(isZh ? '请选择图片文件' : 'Please select an image file', 'warning');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWallpaper('custom', reader.result);
        pushToast(isZh ? '已应用自定义窗景' : 'Custom wallpaper applied', 'success');
      }
    };
    reader.onerror = () => {
      pushToast(isZh ? '读取图片失败' : 'Failed to read image file', 'warning');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-popover bg-black/28 backdrop-blur-[2px] transition-opacity duration-200 ease-out" />
        <Dialog.Content
          className={cn(
            'lg-surface lg-elevated anim-glass-enter fixed inset-y-3 right-3 z-popover flex w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl shadow-2xl focus:outline-none'
          )}
        >
          {/* Drawer Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--glass-divider)] px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '家具与窗景工坊' : 'Furniture & Scenery Studio'}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[var(--glass-text-secondary)]">
                {isZh
                  ? '实时切换窗外风景、窗框、书桌材质与桌面摆件。'
                  : 'Customize your window view, desk material, and interactive props live.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={t.common.close}
                className="flex size-8 items-center justify-center rounded-xl text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Scrollable Customization Sections */}
          <div className="glass-scroll flex-1 space-y-6 overflow-y-auto px-5 py-4">
            {/* 1. Scenic Wallpapers */}
            <SectionGroup title={isZh ? '窗外风景壁纸' : 'Window Wallpaper'}>
              <div className="grid grid-cols-2 gap-2.5">
                {WALLPAPER_PRESETS.map((preset) => {
                  const selected = furniture.wallpaperId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setWallpaper(preset.id)}
                      className={cn(
                        'group relative overflow-hidden rounded-xl border text-left transition-transform duration-150 ease-out active:scale-[0.98]',
                        selected
                          ? 'border-[var(--scene-accent)] ring-1 ring-[var(--scene-accent)]'
                          : 'border-[var(--glass-border-subtle)] hover:border-[var(--glass-border)]'
                      )}
                    >
                      <div className="relative h-[68px] w-full overflow-hidden">
                        <img
                          src={preset.imagePath}
                          alt={isZh ? preset.nameZh : preset.nameEn}
                          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/62 via-black/15 to-transparent" />
                        {selected && (
                          <span
                            className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full text-white shadow-sm"
                            style={{ backgroundColor: preset.accentHex }}
                          >
                            <Check className="size-3" />
                          </span>
                        )}
                        <div className="absolute inset-x-2 bottom-1.5">
                          <div className="truncate text-[11px] font-semibold text-white">
                            {isZh ? preset.nameZh : preset.nameEn}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Custom wallpaper card if uploaded */}
                {furniture.customWallpaperDataUrl && (
                  <button
                    type="button"
                    onClick={() => setWallpaper('custom', furniture.customWallpaperDataUrl)}
                    className={cn(
                      'group relative overflow-hidden rounded-xl border text-left transition-transform duration-150 ease-out active:scale-[0.98]',
                      furniture.wallpaperId === 'custom'
                        ? 'border-[var(--scene-accent)] ring-1 ring-[var(--scene-accent)]'
                        : 'border-[var(--glass-border-subtle)]'
                    )}
                  >
                    <div className="relative h-[68px] w-full overflow-hidden">
                      <img
                        src={furniture.customWallpaperDataUrl}
                        alt={isZh ? '自定义壁纸' : 'Custom wallpaper'}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/62 via-black/15 to-transparent" />
                      {furniture.wallpaperId === 'custom' && (
                        <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-[var(--scene-accent)] text-white">
                          <Check className="size-3" />
                        </span>
                      )}
                      <div className="absolute inset-x-2 bottom-1.5 text-[11px] font-semibold text-white">
                        {isZh ? '自定义图片' : 'Custom Image'}
                      </div>
                    </div>
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 text-xs font-medium text-[var(--glass-text)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)]"
                >
                  <Upload className="size-3.5" />
                  {t.settings.uploadWallpaper}
                </button>
                {furniture.wallpaperId === 'custom' && (
                  <button
                    type="button"
                    onClick={() => setWallpaper('alpine_morning')}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 text-xs text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]"
                    aria-label={t.settings.resetWallpaper}
                    title={t.settings.resetWallpaper}
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
              </div>
            </SectionGroup>

            {/* 2. Window Frames */}
            <SectionGroup title={isZh ? '窗框样式' : 'Window Frame'}>
              <div className="grid grid-cols-2 gap-2">
                {WINDOW_FRAME_OPTIONS.map((opt) => (
                  <OptionTile
                    key={opt.value}
                    label={isZh ? opt.zh : opt.en}
                    selected={furniture.windowFrame === opt.value}
                    onClick={() => setWindowFrame(opt.value)}
                    preview={<WindowFrameThumb style={opt.value} />}
                  />
                ))}
              </div>
            </SectionGroup>

            {/* 3. Desk Surface */}
            <SectionGroup title={isZh ? '书桌材质' : 'Desk Surface'}>
              <div className="grid grid-cols-2 gap-2">
                {DESK_SURFACE_OPTIONS.map((opt) => (
                  <OptionTile
                    key={opt.value}
                    label={isZh ? opt.zh : opt.en}
                    selected={furniture.deskSurface === opt.value}
                    onClick={() => setDeskSurface(opt.value)}
                    preview={
                      <span
                        className="block size-7 rounded-lg border border-white/25 shadow-inner"
                        style={{ background: opt.swatch }}
                      />
                    }
                  />
                ))}
              </div>
            </SectionGroup>

            {/* 4. Computer Styles */}
            <SectionGroup title={isZh ? '电脑款式' : 'Computer Style'}>
              <div className="grid grid-cols-2 gap-2">
                {COMPUTER_OPTIONS.map((opt) => (
                  <OptionTile
                    key={opt.value}
                    label={isZh ? opt.zh : opt.en}
                    selected={furniture.computerStyle === opt.value}
                    onClick={() => setComputerStyle(opt.value)}
                    preview={<ComputerThumb style={opt.value} />}
                  />
                ))}
              </div>
            </SectionGroup>

            {/* 5. Water Cup Styles */}
            <SectionGroup title={isZh ? '水杯样式' : 'Water Cup'}>
              <div className="grid grid-cols-2 gap-2">
                {CUP_OPTIONS.map((opt) => (
                  <OptionTile
                    key={opt.value}
                    label={isZh ? opt.zh : opt.en}
                    selected={furniture.cupStyle === opt.value}
                    onClick={() => setCupStyle(opt.value)}
                    preview={
                      <span
                        className="block h-7 w-5 rounded-t-[3px] rounded-b-[7px] border border-white/40 shadow-sm"
                        style={{ background: opt.tint }}
                      />
                    }
                  />
                ))}
              </div>
            </SectionGroup>

            {/* 6. Pen Box Styles */}
            <SectionGroup title={isZh ? '笔盒样式' : 'Pen Box'}>
              <div className="grid grid-cols-2 gap-2">
                {PENBOX_OPTIONS.map((opt) => (
                  <OptionTile
                    key={opt.value}
                    label={isZh ? opt.zh : opt.en}
                    selected={furniture.penBoxStyle === opt.value}
                    onClick={() => setPenBoxStyle(opt.value)}
                    preview={
                      <span
                        className="block h-6 w-7 rounded-t-[3px] rounded-b-[6px] border border-white/35 shadow-sm"
                        style={{ background: opt.swatch }}
                      />
                    }
                  />
                ))}
              </div>
            </SectionGroup>

            {/* 7. Desk Decor Items */}
            <SectionGroup title={isZh ? '桌面摆件与顺序' : 'Desk Decor & Order'}>
              <div className="space-y-1.5">
                {sortedDecor.map((item, idx) => {
                  const meta = DECOR_META[item.type];
                  const Icon = meta.icon;
                  const canTogglePower = item.type === 'lamp' || item.type === 'candle';

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--glass-surface-hover)] text-[var(--glass-text)]">
                          <Icon className="size-3.5" />
                        </span>
                        <span className="truncate text-xs font-medium text-[var(--glass-text)]">
                          {isZh ? meta.zh : meta.en}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {canTogglePower && item.enabled && (
                          <button
                            type="button"
                            onClick={() => toggleDecorActive(item.id)}
                            className={cn(
                              'mr-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150',
                              item.active !== false
                                ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
                                : 'border-[var(--glass-border-subtle)] text-[var(--glass-text-muted)]'
                            )}
                          >
                            {item.active !== false ? (isZh ? '已开' : 'On') : isZh ? '已关' : 'Off'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => moveDecorItem(item.id, 'left')}
                          disabled={idx === 0}
                          aria-label={`${isZh ? '前移' : 'Move left'} ${isZh ? meta.zh : meta.en}`}
                          className="flex size-6 items-center justify-center rounded-md text-[var(--glass-text-secondary)] transition-colors hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] disabled:opacity-30"
                        >
                          <ArrowLeft className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDecorItem(item.id, 'right')}
                          disabled={idx === sortedDecor.length - 1}
                          aria-label={`${isZh ? '后移' : 'Move right'} ${isZh ? meta.zh : meta.en}`}
                          className="flex size-6 items-center justify-center rounded-md text-[var(--glass-text-secondary)] transition-colors hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] disabled:opacity-30"
                        >
                          <ArrowRight className="size-3.5" />
                        </button>

                        <Switch.Root
                          checked={item.enabled}
                          onCheckedChange={() => toggleDecorItem(item.id)}
                          aria-label={`${isZh ? '显示' : 'Show'} ${isZh ? meta.zh : meta.en}`}
                          className="relative ml-1 inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full border border-[var(--glass-border-subtle)] bg-black/25 transition-colors duration-150 data-[state=checked]:border-[var(--scene-accent)] data-[state=checked]:bg-[var(--scene-accent)]"
                        >
                          <Switch.Thumb className="block size-[14px] translate-x-[1px] rounded-full bg-white shadow-sm transition-transform duration-150 data-[state=checked]:translate-x-[15px]" />
                        </Switch.Root>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionGroup>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SectionGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--glass-text-secondary)]">
        {title}
      </h3>
      {children}
    </section>
  );
}

function OptionTile({
  label,
  selected,
  onClick,
  preview,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  preview: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-[transform,opacity,background-color,border-color,color] duration-150 ease-out active:scale-[0.98]',
        selected
          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
      )}
    >
      <div className="flex size-8 shrink-0 items-center justify-center">{preview}</div>
      <span className="truncate text-xs font-medium">{label}</span>
    </button>
  );
}

function WindowFrameThumb({ style }: { style: WindowFrameStyle }) {
  if (style === 'modern-black') {
    return (
      <div className="relative h-6 w-8 rounded-[3px] border-[2.5px] border-[#1f252d] bg-sky-200/20">
        <span className="absolute inset-y-0 left-1.5 w-[1.5px] bg-[#1f252d]" />
        <span className="absolute inset-y-0 right-1.5 w-[1.5px] bg-[#1f252d]" />
      </div>
    );
  }
  if (style === 'japanese-wood') {
    return (
      <div className="relative h-6 w-8 rounded-[3px] border-[2.5px] border-[#a87b4e] bg-amber-100/15">
        <span className="absolute inset-y-0 left-1.5 w-[1.5px] bg-[#a87b4e]" />
        <span className="absolute inset-y-0 right-1.5 w-[1.5px] bg-[#a87b4e]" />
        <span className="absolute left-0 right-0 top-1.5 h-[1px] bg-[#a87b4e]" />
      </div>
    );
  }
  if (style === 'french-arch') {
    return (
      <div className="relative h-6 w-8 overflow-hidden rounded-t-full rounded-b-[2px] border-[2.5px] border-[#e8e1d5] bg-sky-100/20">
        <span className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-[#e8e1d5]" />
      </div>
    );
  }
  return (
    <div className="h-6 w-8 rounded-[3px] border border-white/45 bg-gradient-to-br from-white/25 to-transparent" />
  );
}

function ComputerThumb({ style }: { style: ComputerStyle }) {
  if (style === 'studio-display') {
    return (
      <div className="flex flex-col items-center">
        <div className="h-4.5 w-7 rounded-[2.5px] border border-white/70 bg-slate-900" />
        <div className="h-1 w-2 bg-slate-300" />
        <div className="h-[1.5px] w-4 rounded-full bg-slate-300" />
      </div>
    );
  }
  if (style === 'retro-cream') {
    return (
      <div className="flex h-6 w-6 flex-col items-center rounded-[4px] border border-white/40 bg-[#e2d9c6] p-1">
        <div className="h-3 w-full rounded-[1.5px] bg-[#242c24]" />
        <div className="mt-0.5 h-[1px] w-3 bg-[#726856]" />
      </div>
    );
  }
  if (style === 'dual-monitor') {
    return (
      <div className="flex items-end gap-0.5">
        <div className="h-4.5 w-5 rounded-[2px] border border-slate-400/60 bg-slate-900" />
        <div className="h-4 w-2.5 rounded-[1.5px] border border-slate-400/60 bg-slate-800" />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center">
      <div className="h-4 w-6 rounded-t-[2.5px] border border-white/70 bg-slate-900" />
      <div className="h-[2px] w-8 rounded-b-full bg-slate-300" />
    </div>
  );
}
