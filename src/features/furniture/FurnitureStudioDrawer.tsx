import React, { useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Flame, LampDesk, RotateCcw, Smartphone, Upload, X } from 'lucide-react';
import { WALLPAPER_PRESETS } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

export function FurnitureStudioDrawer() {
  const open = useWorkspaceStore((s) => s.furnitureDrawerOpen);
  const setOpen = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const furniture = useWorkspaceStore((s) => s.furniture);

  const toggleStudioLamp = useWorkspaceStore((s) => s.toggleStudioLamp);
  const toggleStudioCandle = useWorkspaceStore((s) => s.toggleStudioCandle);
  const togglePhoneDisplay = useWorkspaceStore((s) => s.togglePhoneDisplay);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const hasLamp = Boolean(furniture.placement.lamp);
  const hasCandle = Boolean(furniture.placement.candle);
  const hasPhone = Boolean(furniture.placement.phone);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-popover bg-black/32 backdrop-blur-[2px] transition-opacity duration-200 ease-out" />
        <Dialog.Content className="lg-surface lg-elevated anim-glass-enter fixed inset-y-3 right-3 z-popover flex w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl shadow-2xl focus:outline-none">
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--glass-divider)] px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-white">家具与窗景工坊</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[var(--glass-text-secondary)]">
                切换窗景会同步匹配桌面光线；点主页右上角「布置」可自由摆放 13 种 3D 物件。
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
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-semibold tracking-wider text-[var(--glass-text-secondary)]">
                窗外风景壁纸
              </h3>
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
                      <div className="relative h-[68px] w-full overflow-hidden">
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
                    <div className="relative h-[68px] w-full overflow-hidden">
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
              {furniture.wallpaperId === 'custom' && (
                <p className="text-xs text-white/75">
                  根据图片明暗和色调，在本地匹配最接近的预设光线。
                </p>
              )}
            </section>

            {(hasLamp || hasCandle || hasPhone) && (
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-[var(--glass-text-secondary)]">
                  桌上摆件开关
                </h3>
                {hasLamp && (
                  <button
                    type="button"
                    onClick={toggleStudioLamp}
                    aria-pressed={furniture.studioLampOn}
                    className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs text-white transition-colors hover:bg-white/15"
                  >
                    <LampDesk className="size-4 text-amber-200" /> 氛围灯
                    <span className="ml-auto text-white/80">
                      {furniture.studioLampOn ? '已开启' : '已关闭'}
                    </span>
                  </button>
                )}
                {hasCandle && (
                  <button
                    type="button"
                    onClick={toggleStudioCandle}
                    aria-pressed={furniture.studioCandleOn}
                    className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs text-white transition-colors hover:bg-white/15"
                  >
                    <Flame className="size-4 text-amber-300" /> 香薰蜡烛
                    <span className="ml-auto text-white/80">
                      {furniture.studioCandleOn ? '已点燃' : '已熄灭'}
                    </span>
                  </button>
                )}
                {hasPhone && (
                  <button
                    type="button"
                    onClick={togglePhoneDisplay}
                    aria-pressed={furniture.phoneOn}
                    className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs text-white transition-colors hover:bg-white/15"
                  >
                    <Smartphone className="size-4 text-sky-200" /> 双时区手机屏
                    <span className="ml-auto text-white/80">
                      {furniture.phoneOn ? '已点亮' : '已熄屏'}
                    </span>
                  </button>
                )}
              </section>
            )}

            <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-xs leading-relaxed text-white/75">
              包含 13 种统一 Blender 3D 光影建模摆件：笔记本、氛围灯、双时区手机、胡桃木笔盒、音箱（最多 2 个）、鼠标、陶瓷杯、外置键盘、黑叶芋盆栽、精装书叠、黑胶唱片机、打盹瓷猫与琥珀香薰蜡烛。点击主页右上角「布置」即可拖放。
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
