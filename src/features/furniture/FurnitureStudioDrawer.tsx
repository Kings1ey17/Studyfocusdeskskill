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
  type DeskMatStyle,
  type DeskSurfaceStyle,
  type PenBoxStyle,
  type WindowFrameStyle,
} from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

const WINDOW_FRAME_OPTIONS: Array<{ value: WindowFrameStyle; zh: string }> = [
  { value: 'modern-black', zh: '极简黑框' },
  { value: 'japanese-wood', zh: '日式原木' },
  { value: 'french-arch', zh: '法式拱窗' },
  { value: 'frameless', zh: '无框全景' },
];

const DESK_SURFACE_OPTIONS: Array<{
  value: DeskSurfaceStyle;
  zh: string;
  swatch: string;
}> = [
  {
    value: 'matte-charcoal',
    zh: '哑光炭黑',
    swatch: 'linear-gradient(135deg, #32363e 0%, #15171c 100%)',
  },
  { value: 'walnut', zh: '深胡桃木', swatch: 'linear-gradient(135deg, #6d4a30 0%, #3d2718 100%)' },
  { value: 'light-oak', zh: '浅橡木', swatch: 'linear-gradient(135deg, #dcc29d 0%, #bd996c 100%)' },
  { value: 'cream-stone', zh: '奶油岩板', swatch: 'linear-gradient(135deg, #eee8dc 0%, #d2c8b6 100%)' },
  { value: 'matte-white', zh: '雾面纯白', swatch: 'linear-gradient(135deg, #f5f6f8 0%, #d8dce3 100%)' },
];

const DESK_MAT_OPTIONS: Array<{
  value: DeskMatStyle;
  zh: string;
  swatch: string;
}> = [
  { value: 'wool-felt', zh: '羊毛毡灰', swatch: 'linear-gradient(135deg, #b8bcc2 0%, #8c9199 100%)' },
  {
    value: 'charcoal-leather',
    zh: '哑光炭黑皮垫',
    swatch: 'linear-gradient(135deg, #2a2d33 0%, #14161a 100%)',
  },
  {
    value: 'none',
    zh: '无桌垫',
    swatch: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 100%)',
  },
];

const COMPUTER_OPTIONS: Array<{ value: ComputerStyle; zh: string }> = [
  { value: 'studio-display', zh: 'Studio 显示屏' },
  { value: 'dual-monitor', zh: '竖横双屏站' },
  { value: 'silver-laptop', zh: '银色笔记本' },
  { value: 'retro-cream', zh: '复古米白机' },
];

const CUP_OPTIONS: Array<{ value: CupStyle; zh: string; tint: string }> = [
  {
    value: 'clear-glass',
    zh: '硼硅玻璃杯',
    tint: 'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, #9ab4c6 100%)',
  },
  {
    value: 'matte-thermos',
    zh: '钛灰金属杯',
    tint: 'linear-gradient(180deg, #75797f 0%, #2f3338 100%)',
  },
  { value: 'ceramic-tea', zh: '粗陶茶杯', tint: 'linear-gradient(180deg, #ede5d6 0%, #b5aa99 100%)' },
  { value: 'iced-matcha', zh: '棱纹冰抹茶', tint: 'linear-gradient(180deg, #4b7a44 0%, #ece7d8 100%)' },
];

const PENBOX_OPTIONS: Array<{ value: PenBoxStyle; zh: string; swatch: string }> = [
  {
    value: 'wood-drawer',
    zh: '胡桃木黄铜',
    swatch: 'linear-gradient(135deg, #785234 0%, #442b1a 70%, #c8aa68 100%)',
  },
  {
    value: 'frosted-acrylic',
    zh: '烟色亚克力',
    swatch: 'linear-gradient(135deg, #4b5260 0%, #1d2128 100%)',
  },
  {
    value: 'canvas-pouch',
    zh: '胡桃木双格',
    swatch: 'linear-gradient(135deg, #8b6a48 0%, #523b25 100%)',
  },
  {
    value: 'brushed-aluminum',
    zh: '拉丝铝合金',
    swatch: 'linear-gradient(135deg, #eef1f5 0%, #9fa7b2 100%)',
  },
];

const DECOR_META: Record<
  DeskDecorType,
  { zh: string; icon: React.ComponentType<{ className?: string }> }
> = {
  lamp: { zh: '建筑感台灯', icon: LampDesk },
  plant: { zh: '黑叶芋陶瓷盆栽', icon: Leaf },
  books: { zh: '亚麻精装参考书', icon: BookOpen },
  vinyl: { zh: '黑胶唱片机', icon: Disc3 },
  cat: { zh: '北欧雕塑小猫', icon: Cat },
  candle: { zh: '琥珀香薰蜡烛', icon: Flame },
};

export function FurnitureStudioDrawer() {
  const open = useWorkspaceStore((s) => s.furnitureDrawerOpen);
  const setOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const furniture = useWorkspaceStore((s) => s.furniture);

  const setDeskLayout = useWorkspaceStore((s) => s.setDeskLayout);
  const toggleStudioLamp = useWorkspaceStore((s) => s.toggleStudioLamp);
  const studio = furniture.layout !== 'free';
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const setWindowFrame = useWorkspaceStore((s) => s.setWindowFrame);
  const setDeskSurface = useWorkspaceStore((s) => s.setDeskSurface);
  const setDeskMatStyle = useWorkspaceStore((s) => s.setDeskMatStyle);
  const setComputerStyle = useWorkspaceStore((s) => s.setComputerStyle);
  const setCupStyle = useWorkspaceStore((s) => s.setCupStyle);
  const setPenBoxStyle = useWorkspaceStore((s) => s.setPenBoxStyle);
  const toggleDecorItem = useWorkspaceStore((s) => s.toggleDecorItem);
  const toggleDecorActive = useWorkspaceStore((s) => s.toggleDecorActive);
  const moveDecorItem = useWorkspaceStore((s) => s.moveDecorItem);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedDecor = [...furniture.decorItems].sort((a, b) => a.slot - b.slot);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('请选择图片文件', 'warning');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const image = new Image();
      image.src = reader.result;
      try {
        await image.decode();
      } catch {
        pushToast('图片无法解码，请换一张照片。', 'warning');
        return;
      }
      const previous = useWorkspaceStore.getState().furniture;
      try {
        setWallpaper('custom', reader.result);
      } catch {
        // Persist updates the store before the browser reports a full storage quota.
        useWorkspaceStore.setState({ furniture: previous });
        pushToast('本地存储空间不足，已恢复之前的窗景。请使用较小的图片。', 'warning');
        return;
      }
      pushToast('已应用自定义窗景', 'success');
    };
    reader.onerror = () => {
      pushToast('读取图片失败', 'warning');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-popover bg-black/32 backdrop-blur-[2px] transition-opacity duration-200 ease-out" />
        <Dialog.Content
          className={cn(
            'lg-surface lg-elevated anim-glass-enter fixed inset-y-3 right-3 z-popover flex w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl shadow-2xl focus:outline-none'
          )}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--glass-divider)] px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-white">家具与窗景工坊</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[var(--glass-text-secondary)]">
                {studio
                  ? '切换风景会同步调整桌面光线。点右上角「布置」添加物品。'
                  : '自选桌板、桌垫与摆件，搭配会自动保存。'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={t.common.close}
                className="flex size-8 items-center justify-center rounded-xl text-[var(--glass-text-secondary)] transition-colors duration-150 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="glass-scroll flex-1 space-y-6 overflow-y-auto px-5 py-4">
            <SectionGroup title="桌面布局">
              <div className="grid grid-cols-2 gap-2">
                <OptionTile
                  label="窗边工作室"
                  selected={studio}
                  onClick={() => setDeskLayout('studio')}
                  preview={
                    <span className="relative block h-8 w-12 overflow-hidden rounded bg-sky-100">
                      <img src="/studio/room-alpine_morning.webp" alt="" className="absolute inset-0 size-full" />
                      <img src="/studio/base-alpine_morning.webp" alt="" className="absolute left-[24%] top-[60%] w-[52%]" />
                      <img src="/studio/lid-alpine_morning.webp" alt="" className="absolute left-[30%] top-[22.5%] w-[40%]" />
                    </span>
                  }
                />
                <OptionTile
                  label="自由搭配"
                  selected={!studio}
                  onClick={() => setDeskLayout('free')}
                  preview={
                    <img
                      src="/desks/desk_charcoal.jpg"
                      alt=""
                      className="h-8 w-12 rounded object-cover"
                    />
                  }
                />
              </div>
              {studio && furniture.placement.lamp && (
                <button
                  type="button"
                  onClick={toggleStudioLamp}
                  aria-pressed={furniture.studioLampOn}
                  className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs hover:bg-white/15"
                >
                  <LampDesk className="size-4" /> 桌面灯
                  <span className="ml-auto">{furniture.studioLampOn ? '已开启' : '已关闭'}</span>
                </button>
              )}
            </SectionGroup>
            <SectionGroup title="窗外风景壁纸">
              <div className="grid grid-cols-2 gap-2.5">
                {WALLPAPER_PRESETS.map((preset) => {
                  const selected = furniture.wallpaperId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      aria-label={preset.nameZh}
                      onClick={() => setWallpaper(preset.id)}
                      className={cn(
                        'lg-interactive group relative overflow-hidden rounded-xl border text-left',
                        selected
                          ? 'border-[var(--scene-accent)] ring-1 ring-[var(--scene-accent)]'
                          : 'border-[var(--glass-border-subtle)]'
                      )}
                    >
                      <div className="relative h-[66px] w-full overflow-hidden">
                        <img
                          src={preset.imagePath}
                          alt={preset.nameZh}
                          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/68 via-black/15 to-transparent" />
                        {selected && (
                          <span
                            className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full text-white shadow-sm"
                            style={{ backgroundColor: preset.accentHex }}
                          >
                            <Check className="size-3" />
                          </span>
                        )}
                        <div className="absolute inset-x-2 bottom-1.5 truncate text-[11px] font-semibold text-white">
                          {preset.nameZh}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {furniture.customWallpaperDataUrl && (
                  <button
                    type="button"
                    aria-label="自定义图片"
                    aria-pressed={furniture.wallpaperId === 'custom'}
                    onClick={() => setWallpaper('custom', furniture.customWallpaperDataUrl)}
                    className={cn(
                      'lg-interactive group relative overflow-hidden rounded-xl border text-left',
                      furniture.wallpaperId === 'custom'
                        ? 'border-[var(--scene-accent)] ring-1 ring-[var(--scene-accent)]'
                        : 'border-[var(--glass-border-subtle)]'
                    )}
                  >
                    <div className="relative h-[66px] w-full overflow-hidden">
                      <img
                        src={furniture.customWallpaperDataUrl}
                        alt="自定义壁纸"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/68 via-black/15 to-transparent" />
                      <div className="absolute inset-x-2 bottom-1.5 text-[11px] font-semibold text-white">
                        自定义图片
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
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 text-xs font-medium text-white transition-colors duration-150 hover:bg-white/12"
                >
                  <Upload className="size-3.5" />
                  {t.settings.uploadWallpaper}
                </button>
                {furniture.wallpaperId === 'custom' && (
                  <button
                    type="button"
                    onClick={() => setWallpaper('alpine_morning')}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 text-xs text-[var(--glass-text-secondary)] hover:bg-white/12 hover:text-white"
                    aria-label={t.settings.resetWallpaper}
                    title={t.settings.resetWallpaper}
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
              </div>
              {studio && furniture.wallpaperId === 'custom' && (
                <p className="text-xs text-white/75">
                  根据图片明暗和色调，在本地匹配最接近的预设光线。
                </p>
              )}
            </SectionGroup>

            {!studio && (
              <>
                <SectionGroup title="桌垫材质">
                  <div className="grid grid-cols-3 gap-2">
                    {DESK_MAT_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
                        selected={furniture.deskMatStyle === opt.value}
                        onClick={() => setDeskMatStyle(opt.value)}
                        preview={
                          <span
                            className="block h-6 w-7 rounded-md border border-white/25 shadow-inner"
                            style={{ background: opt.swatch }}
                          />
                        }
                      />
                    ))}
                  </div>
                </SectionGroup>

                {/* 3. Desk Surface */}
                <SectionGroup title="书桌木石台面">
                  <div className="grid grid-cols-2 gap-2">
                    {DESK_SURFACE_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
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

                {/* 4. Window Frames */}
                <SectionGroup title="窗框样式">
                  <div className="grid grid-cols-2 gap-2">
                    {WINDOW_FRAME_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
                        selected={furniture.windowFrame === opt.value}
                        onClick={() => setWindowFrame(opt.value)}
                        preview={<WindowFrameThumb style={opt.value} />}
                      />
                    ))}
                  </div>
                </SectionGroup>

                {/* 5. Computer Styles */}
                <SectionGroup title="电脑款式">
                  <div className="grid grid-cols-2 gap-2">
                    {COMPUTER_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
                        selected={furniture.computerStyle === opt.value}
                        onClick={() => setComputerStyle(opt.value)}
                        preview={<ComputerThumb style={opt.value} />}
                      />
                    ))}
                  </div>
                </SectionGroup>

                {/* 6. Water Cup Styles */}
                <SectionGroup title="水杯样式">
                  <div className="grid grid-cols-2 gap-2">
                    {CUP_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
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

                {/* 7. Pen Box Styles */}
                <SectionGroup title="笔盒样式">
                  <div className="grid grid-cols-2 gap-2">
                    {PENBOX_OPTIONS.map((opt) => (
                      <OptionTile
                        key={opt.value}
                        label={opt.zh}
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

                {/* 8. Desk Decor Items */}
                <SectionGroup title="桌面摆件与顺序">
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
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                              <Icon className="size-3.5" />
                            </span>
                            <span className="truncate text-xs font-medium text-white">{meta.zh}</span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {canTogglePower && item.enabled && (
                              <button
                                type="button"
                                onClick={() => toggleDecorActive(item.id)}
                                className={cn(
                                  'mr-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150',
                                  item.active !== false
                                    ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                                    : 'border-[var(--glass-border-subtle)] text-[var(--glass-text-muted)]'
                                )}
                              >
                                {item.active !== false ? '已开' : '已关'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => moveDecorItem(item.id, 'left')}
                              disabled={idx === 0}
                              aria-label={`前移 ${meta.zh}`}
                              className="flex size-6 items-center justify-center rounded-md text-[var(--glass-text-secondary)] hover:bg-white/10 hover:text-white disabled:opacity-30"
                            >
                              <ArrowLeft className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveDecorItem(item.id, 'right')}
                              disabled={idx === sortedDecor.length - 1}
                              aria-label={`后移 ${meta.zh}`}
                              className="flex size-6 items-center justify-center rounded-md text-[var(--glass-text-secondary)] hover:bg-white/10 hover:text-white disabled:opacity-30"
                            >
                              <ArrowRight className="size-3.5" />
                            </button>

                            <Switch.Root
                              checked={item.enabled}
                              onCheckedChange={() => toggleDecorItem(item.id)}
                              aria-label={`显示 ${meta.zh}`}
                              className="relative ml-1 inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full border border-[var(--glass-border-subtle)] bg-black/30 transition-colors duration-150 data-[state=checked]:border-[var(--scene-accent)] data-[state=checked]:bg-[var(--scene-accent)]"
                            >
                              <Switch.Thumb className="block size-[14px] translate-x-[1px] rounded-full bg-white shadow-sm transition-transform duration-150 data-[state=checked]:translate-x-[15px]" />
                            </Switch.Root>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionGroup>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SectionGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[11px] font-semibold tracking-wider text-[var(--glass-text-secondary)]">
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
        'lg-interactive flex items-center gap-2 rounded-xl border px-2 py-2 text-left',
        selected
          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:text-white'
      )}
    >
      <div className="flex size-7 shrink-0 items-center justify-center">{preview}</div>
      <span className="truncate text-[11px] font-medium">{label}</span>
    </button>
  );
}

function WindowFrameThumb({ style }: { style: WindowFrameStyle }) {
  if (style === 'modern-black') {
    return (
      <div className="relative h-6 w-8 rounded-[3px] border-[2.5px] border-[#1f252d] bg-sky-200/20">
        <span className="absolute inset-y-0 right-1.5 w-[1.5px] bg-[#1f252d]" />
      </div>
    );
  }
  if (style === 'japanese-wood') {
    return (
      <div className="relative h-6 w-8 rounded-[3px] border-[2.5px] border-[#a87b4e] bg-amber-100/15">
        <span className="absolute inset-y-0 right-1.5 w-[1.5px] bg-[#a87b4e]" />
        <span className="absolute left-0 right-0 top-1.5 h-[1px] bg-[#a87b4e]" />
      </div>
    );
  }
  if (style === 'french-arch') {
    return (
      <div className="relative h-6 w-8 overflow-hidden rounded-t-full rounded-b-[2px] border-[2.5px] border-[#e8e1d5] bg-sky-100/20" />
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
        <div className="h-4 w-7 rounded-[2.5px] border border-white/70 bg-slate-900" />
        <div className="h-1 w-2 bg-slate-300" />
        <div className="h-[1.5px] w-4 rounded-full bg-slate-300" />
      </div>
    );
  }
  if (style === 'retro-cream') {
    return (
      <div className="flex h-6 w-6 flex-col items-center rounded-[4px] border border-white/40 bg-[#e2d9c6] p-1">
        <div className="h-3 w-full rounded-[1.5px] bg-[#242c24]" />
      </div>
    );
  }
  if (style === 'dual-monitor') {
    return (
      <div className="flex items-end gap-0.5">
        <div className="h-4.5 w-2 rounded-[1px] border border-slate-400/60 bg-slate-800" />
        <div className="h-4 w-5 rounded-[2px] border border-slate-400/60 bg-slate-900" />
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
