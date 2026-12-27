import { useEffect, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';
import {
  Check,
  Clock,
  Database,
  Download,
  Droplets,
  Globe,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  WALLPAPER_PRESETS,
  type GlassTone,
  type WorldClockStyle,
} from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { formatClockParts, toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

const COMMON_TIMEZONES: Array<{ value: string; labelZh: string; labelEn: string }> = [
  { value: 'Asia/Shanghai', labelZh: '北京 / 上海 (CST)', labelEn: 'Beijing / Shanghai' },
  { value: 'Asia/Tokyo', labelZh: '东京 (JST)', labelEn: 'Tokyo' },
  { value: 'Asia/Seoul', labelZh: '首尔 (KST)', labelEn: 'Seoul' },
  { value: 'Asia/Singapore', labelZh: '新加坡 (SGT)', labelEn: 'Singapore' },
  { value: 'Asia/Hong_Kong', labelZh: '香港 (HKT)', labelEn: 'Hong Kong' },
  { value: 'Europe/London', labelZh: '伦敦 (GMT/BST)', labelEn: 'London' },
  { value: 'Europe/Paris', labelZh: '巴黎 (CET)', labelEn: 'Paris' },
  { value: 'Europe/Berlin', labelZh: '柏林 (CET)', labelEn: 'Berlin' },
  { value: 'America/New_York', labelZh: '纽约 (EST/EDT)', labelEn: 'New York' },
  { value: 'America/Chicago', labelZh: '芝加哥 (CST/CDT)', labelEn: 'Chicago' },
  { value: 'America/Vancouver', labelZh: '温哥华 (PST/PDT)', labelEn: 'Vancouver' },
  { value: 'America/Los_Angeles', labelZh: '洛杉矶 (PST/PDT)', labelEn: 'Los Angeles' },
  { value: 'Australia/Sydney', labelZh: '悉尼 (AEST)', labelEn: 'Sydney' },
  { value: 'UTC', labelZh: '世界协调时 (UTC)', labelEn: 'UTC' },
];

const INTERVAL_PRESETS = [15, 30, 45, 60];

interface GlassSwitchRowProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function GlassSwitchRow({ id, label, hint, checked, onCheckedChange }: GlassSwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-[var(--glass-text)]">
          {label}
        </label>
        {hint && (
          <p className="text-pretty mt-0.5 text-xs text-[var(--glass-text-muted)]">{hint}</p>
        )}
      </div>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={cn(
          'relative flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--glass-border-subtle)] transition-colors duration-150 ease-out',
          checked ? 'bg-[var(--scene-accent)]' : 'bg-[var(--glass-input-bg)]'
        )}
      >
        <Switch.Thumb
          className={cn(
            'block size-[18px] rounded-full bg-white shadow-sm transition-transform duration-150 ease-out',
            checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
          )}
        />
      </Switch.Root>
    </div>
  );
}

export function SettingsView() {
  const { t, isZh } = useI18n();
  const settings = useWorkspaceStore((s) => s.settings);
  const updateSettings = useWorkspaceStore((s) => s.updateSettings);
  const furniture = useWorkspaceStore((s) => s.furniture);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const updateHydrationSettings = useWorkspaceStore((s) => s.updateHydrationSettings);
  const triggerHydrationReminderNow = useWorkspaceStore((s) => s.triggerHydrationReminderNow);
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const updateWorldClock = useWorkspaceStore((s) => s.updateWorldClock);
  const exportBackupJson = useWorkspaceStore((s) => s.exportBackupJson);
  const importBackupJson = useWorkspaceStore((s) => s.importBackupJson);
  const resetAllData = useWorkspaceStore((s) => s.resetAllData);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleUploadWallpaper = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast(isZh ? '请选择图片文件' : 'Please choose an image file', 'warning');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      pushToast(
        isZh ? '图片过大（建议小于 6MB）' : 'Image is too large (max 6 MB)',
        'warning'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWallpaper('custom', reader.result);
        pushToast(isZh ? '已应用自定义窗外风景' : 'Custom wallpaper applied', 'success');
      }
    };
    reader.onerror = () => {
      pushToast(isZh ? '读取图片失败' : 'Failed to read image', 'warning');
    };
    reader.readAsDataURL(file);
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const filename = `studyfocusdeskskill-backup-${toDateKey(new Date())}.json`;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast(isZh ? `已导出备份 ${filename}` : `Exported ${filename}`, 'success');
  };

  const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const result = importBackupJson(raw);
      if (result.ok) {
        pushToast(isZh ? '备份恢复成功' : 'Backup restored successfully', 'success');
      } else {
        pushToast(result.error ?? (isZh ? '导入失败' : 'Import failed'), 'warning');
      }
    };
    reader.onerror = () => {
      pushToast(isZh ? '读取备份文件失败' : 'Failed to read backup file', 'warning');
    };
    reader.readAsText(file);
  };

  const handlePreviewHydration = () => {
    triggerHydrationReminderNow();
    setActiveRoute('home');
    pushToast(
      isZh ? '已回到桌面并触发水杯提醒动效' : 'Hydration reminder triggered on your desk cup',
      'info'
    );
  };

  const toneOptions: Array<{ id: GlassTone; label: string; previewClass: string }> = [
    {
      id: 'adaptive',
      label: t.settings.toneAdaptive,
      previewClass: 'bg-gradient-to-br from-white/30 via-slate-600/30 to-slate-800/45',
    },
    {
      id: 'obsidian',
      label: t.settings.toneObsidian,
      previewClass: 'bg-gradient-to-br from-slate-700/65 via-slate-900/80 to-black/85',
    },
    {
      id: 'warm-mist',
      label: t.settings.toneWarmMist,
      previewClass: 'bg-gradient-to-br from-[#faf6ef] via-[#eee5d7] to-[#dfd3bf]',
    },
  ];

  const clockStyles: Array<{ id: WorldClockStyle; label: string }> = [
    { id: 'analog', label: t.settings.styleAnalog },
    { id: 'flip', label: t.settings.styleFlip },
    { id: 'pill', label: t.settings.stylePill },
  ];

  return (
    <div className="h-full overflow-y-auto glass-scroll p-5 sm:p-7 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        <header>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
            {t.settings.title}
          </h1>
          <p className="text-pretty mt-1 text-sm text-[var(--glass-text-secondary)]">
            {t.settings.subtitle}
          </p>
        </header>

        {/* 1. Appearance & Liquid Glass */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span
              className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
              style={{ color: 'var(--scene-accent)' }}
            >
              <Sparkles className="size-4" />
            </span>
            <h2 className="text-base font-semibold text-[var(--glass-text)]">
              {t.settings.appearanceTitle}
            </h2>
          </div>

          <div className="mb-5">
            <div className="mb-2.5 text-xs font-medium text-[var(--glass-text-secondary)]">
              {t.settings.glassTone}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {toneOptions.map((tone) => {
                const selected = settings.glassTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => updateSettings({ glassTone: tone.id })}
                    aria-pressed={selected}
                    className={cn(
                      'flex flex-col gap-2.5 rounded-2xl border p-3 text-left transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.985]',
                      selected
                        ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)]'
                        : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]'
                    )}
                  >
                    <div
                      className={cn(
                        'relative h-14 w-full overflow-hidden rounded-xl border border-white/25',
                        tone.previewClass
                      )}
                    >
                      {selected && (
                        <span
                          className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full text-white shadow-sm"
                          style={{ backgroundColor: 'var(--scene-accent)' }}
                        >
                          <Check className="size-3" />
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-[var(--glass-text)]">
                      {tone.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-4 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--glass-text)]">
                {t.settings.blurStrength}
              </span>
              <span className="font-numeric text-xs font-semibold text-[var(--glass-text-secondary)]">
                {settings.glassBlurStrength}px
              </span>
            </div>
            <Slider.Root
              className="relative flex h-5 w-full touch-none select-none items-center"
              min={12}
              max={36}
              step={1}
              value={[settings.glassBlurStrength]}
              onValueChange={([v]) => updateSettings({ glassBlurStrength: v })}
              aria-label={t.settings.blurStrength}
            >
              <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[var(--glass-divider)]">
                <Slider.Range
                  className="absolute h-full rounded-full"
                  style={{ backgroundColor: 'var(--scene-accent)' }}
                />
              </Slider.Track>
              <Slider.Thumb className="block size-4 rounded-full border border-white/80 bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110" />
            </Slider.Root>
          </div>

          <div className="divide-y divide-[var(--glass-divider)]">
            <GlassSwitchRow
              id="setting-refraction"
              label={t.settings.liquidRefraction}
              hint={t.settings.liquidRefractionHint}
              checked={settings.liquidRefractionEnabled}
              onCheckedChange={(v) => updateSettings({ liquidRefractionEnabled: v })}
            />
            <GlassSwitchRow
              id="setting-reduce-motion"
              label={t.settings.reduceMotion}
              checked={settings.reduceMotionOverride}
              onCheckedChange={(v) => updateSettings({ reduceMotionOverride: v })}
            />
            <GlassSwitchRow
              id="setting-sfx"
              label={t.settings.soundEffects}
              checked={settings.soundEffectsEnabled}
              onCheckedChange={(v) => updateSettings({ soundEffectsEnabled: v })}
            />
          </div>
        </LiquidGlassSurface>

        {/* 2. Language & 24h Clock */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
              <Globe className="size-4" />
            </span>
            <h2 className="text-base font-semibold text-[var(--glass-text)]">
              {t.settings.language}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--glass-divider)] pb-4">
            <span className="text-sm font-medium text-[var(--glass-text)]">
              {t.settings.language}
            </span>
            <div className="inline-flex rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-1">
              {(
                [
                  { id: 'zh-CN', label: '简体中文' },
                  { id: 'en-US', label: 'English' },
                ] as const
              ).map((opt) => {
                const active = settings.language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ language: opt.id })}
                    aria-pressed={active}
                    className={cn(
                      'rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                      active
                        ? 'bg-[var(--scene-accent)] text-white shadow-sm'
                        : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1">
            <GlassSwitchRow
              id="setting-clock-24h"
              label={t.settings.clockFormat}
              checked={settings.clock24Hour}
              onCheckedChange={(v) => updateSettings({ clock24Hour: v })}
            />
          </div>
        </LiquidGlassSurface>

        {/* 3. Window Scenery */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
                <ImageIcon className="size-4" />
              </span>
              <h2 className="text-base font-semibold text-[var(--glass-text)]">
                {t.settings.wallpaperTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadWallpaper}
                className="hidden"
              />
              <GlassButton
                size="sm"
                onClick={() => wallpaperInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                {t.settings.uploadWallpaper}
              </GlassButton>
              {furniture.wallpaperId === 'custom' && (
                <GlassButton
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setWallpaper('alpine_morning');
                    pushToast(
                      isZh ? '已恢复预设窗景' : 'Restored preset wallpaper',
                      'info'
                    );
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  {t.settings.resetWallpaper}
                </GlassButton>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {WALLPAPER_PRESETS.map((preset) => {
              const active = furniture.wallpaperId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setWallpaper(preset.id)}
                  aria-pressed={active}
                  className={cn(
                    'group overflow-hidden rounded-2xl border p-1.5 text-left transition-[border-color,transform] duration-150 ease-out active:scale-[0.98]',
                    active
                      ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)]'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]'
                  )}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
                    <img
                      src={preset.imagePath}
                      alt={isZh ? preset.nameZh : preset.nameEn}
                      className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                    {active && (
                      <span
                        className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full text-white shadow-sm"
                        style={{ backgroundColor: preset.accentHex }}
                      >
                        <Check className="size-3" />
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 truncate px-1 text-[11px] font-medium text-[var(--glass-text)]">
                    {isZh ? preset.nameZh : preset.nameEn}
                  </div>
                </button>
              );
            })}
          </div>
          {furniture.wallpaperId === 'custom' && furniture.customWallpaperDataUrl && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] p-2.5 text-xs text-[var(--glass-text)]">
              <img
                src={furniture.customWallpaperDataUrl}
                alt={isZh ? '当前自定义壁纸' : 'Custom wallpaper'}
                className="h-10 w-16 rounded-lg object-cover"
              />
              <span className="font-medium">
                {isZh ? '正在使用自定义本地图片' : 'Using custom local image'}
              </span>
            </div>
          )}
        </LiquidGlassSurface>

        {/* 4. Hydration & Eye Care */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-sky-400">
                <Droplets className="size-4" />
              </span>
              <h2 className="text-base font-semibold text-[var(--glass-text)]">
                {t.settings.hydrationTitle}
              </h2>
            </div>

            <GlassButton variant="accent" size="sm" onClick={handlePreviewHydration}>
              <Droplets className="size-3.5" />
              {t.settings.hydrationTest}
            </GlassButton>
          </div>

          <div className="divide-y divide-[var(--glass-divider)]">
            <GlassSwitchRow
              id="setting-hydration-enabled"
              label={t.settings.hydrationEnabled}
              checked={hydration.enabled}
              onCheckedChange={(v) => updateHydrationSettings({ enabled: v })}
            />

            <div className="py-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--glass-text)]">
                  {t.settings.hydrationInterval}
                </span>
                <span className="font-numeric text-xs font-semibold text-[var(--glass-text-secondary)]">
                  {hydration.intervalMinutes} {isZh ? '分钟' : 'min'}
                </span>
              </div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {INTERVAL_PRESETS.map((mins) => {
                  const active = hydration.intervalMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => updateHydrationSettings({ intervalMinutes: mins })}
                      aria-pressed={active}
                      className={cn(
                        'font-numeric rounded-xl border px-3 py-1 text-xs font-medium transition-colors duration-150 ease-out',
                        active
                          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                      )}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
              <Slider.Root
                className="relative flex h-5 w-full touch-none select-none items-center"
                min={10}
                max={90}
                step={5}
                value={[hydration.intervalMinutes]}
                onValueChange={([v]) => updateHydrationSettings({ intervalMinutes: v })}
                aria-label={t.settings.hydrationInterval}
              >
                <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[var(--glass-divider)]">
                  <Slider.Range
                    className="absolute h-full rounded-full"
                    style={{ backgroundColor: 'var(--scene-accent)' }}
                  />
                </Slider.Track>
                <Slider.Thumb className="block size-4 rounded-full border border-white/80 bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110" />
              </Slider.Root>
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-sm font-medium text-[var(--glass-text)]">
                {t.settings.hydrationGoal}
              </span>
              <div className="flex items-center gap-2">
                <GlassButton
                  size="icon"
                  variant="default"
                  className="size-8 rounded-xl"
                  aria-label={isZh ? '减少每日饮水目标' : 'Decrease daily cup goal'}
                  onClick={() =>
                    updateHydrationSettings({
                      dailyGoalCups: Math.max(1, hydration.dailyGoalCups - 1),
                    })
                  }
                >
                  <Minus className="size-3.5" />
                </GlassButton>
                <span className="font-numeric w-10 text-center text-sm font-semibold text-[var(--glass-text)]">
                  {hydration.dailyGoalCups}
                </span>
                <GlassButton
                  size="icon"
                  variant="default"
                  className="size-8 rounded-xl"
                  aria-label={isZh ? '增加每日饮水目标' : 'Increase daily cup goal'}
                  onClick={() =>
                    updateHydrationSettings({
                      dailyGoalCups: Math.min(20, hydration.dailyGoalCups + 1),
                    })
                  }
                >
                  <Plus className="size-3.5" />
                </GlassButton>
              </div>
            </div>

            <GlassSwitchRow
              id="setting-hydration-sound"
              label={t.settings.hydrationSound}
              checked={hydration.soundEnabled}
              onCheckedChange={(v) => updateHydrationSettings({ soundEnabled: v })}
            />
            <GlassSwitchRow
              id="setting-eyecare"
              label={t.settings.eyeCare}
              checked={hydration.eyeCare202020Enabled}
              onCheckedChange={(v) => updateHydrationSettings({ eyeCare202020Enabled: v })}
            />
          </div>
        </LiquidGlassSurface>

        {/* 5. 3 Desk World Clocks */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
              <Clock className="size-4" />
            </span>
            <h2 className="text-base font-semibold text-[var(--glass-text)]">
              {t.settings.worldClocksTitle}
            </h2>
          </div>

          <div className="space-y-3">
            {worldClocks.map((wc, idx) => {
              const parts = formatClockParts(now, wc.timeZone, settings.clock24Hour);
              const isPresetTz = COMMON_TIMEZONES.some((tz) => tz.value === wc.timeZone);
              return (
                <div
                  key={wc.id}
                  className="rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-numeric text-xs font-semibold text-[var(--glass-text-secondary)]">
                      #{idx + 1} · {isZh ? wc.cityZh : wc.cityEn}
                    </span>
                    <span className="font-numeric rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-surface-hover)] px-2.5 py-0.5 text-xs font-medium text-[var(--glass-text)]">
                      {parts.hours}:{parts.minutes}:{parts.seconds}
                      {parts.period ? ` ${parts.period}` : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        {t.settings.cityLabel} (ZH)
                      </span>
                      <input
                        type="text"
                        value={wc.cityZh}
                        onChange={(e) => updateWorldClock(wc.id, { cityZh: e.target.value })}
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        {t.settings.cityLabel} (EN)
                      </span>
                      <input
                        type="text"
                        value={wc.cityEn}
                        onChange={(e) => updateWorldClock(wc.id, { cityEn: e.target.value })}
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        {t.settings.timeZoneLabel} ({isZh ? '常用' : 'Preset'})
                      </span>
                      <select
                        value={isPresetTz ? wc.timeZone : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            updateWorldClock(wc.id, { timeZone: e.target.value });
                          }
                        }}
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-elevated-bg)] px-3 py-1.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                      >
                        {COMMON_TIMEZONES.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {isZh ? tz.labelZh : tz.labelEn}
                          </option>
                        ))}
                        {!isPresetTz && (
                          <option value="__custom__">
                            {isZh ? `自定义：${wc.timeZone}` : `Custom: ${wc.timeZone}`}
                          </option>
                        )}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        {t.settings.timeZoneLabel} (IANA)
                      </span>
                      <input
                        type="text"
                        value={wc.timeZone}
                        onChange={(e) => updateWorldClock(wc.id, { timeZone: e.target.value })}
                        placeholder="Asia/Shanghai"
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                      {t.settings.clockStyleLabel}
                    </span>
                    <div className="inline-flex rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-0.5">
                      {clockStyles.map((st) => {
                        const active = wc.style === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => updateWorldClock(wc.id, { style: st.id })}
                            aria-pressed={active}
                            className={cn(
                              'rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ease-out',
                              active
                                ? 'bg-[var(--scene-accent)] text-white'
                                : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
                            )}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </LiquidGlassSurface>

        {/* 6. Data & Backup */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
              <Database className="size-4" />
            </span>
            <h2 className="text-base font-semibold text-[var(--glass-text)]">
              {t.settings.backupTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <GlassButton onClick={handleExportBackup}>
              <Download className="size-4" />
              {t.settings.exportBackup}
            </GlassButton>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <GlassButton onClick={() => backupInputRef.current?.click()}>
              <Upload className="size-4" />
              {t.settings.importBackup}
            </GlassButton>

            <AlertDialog.Root>
              <AlertDialog.Trigger asChild>
                <GlassButton variant="danger" className="sm:ml-auto">
                  <Trash2 className="size-4" />
                  {t.settings.resetAll}
                </GlassButton>
              </AlertDialog.Trigger>
              <AlertDialog.Portal>
                <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/50 backdrop-blur-sm" />
                <AlertDialog.Content
                  className="fixed left-1/2 top-1/2 z-modal w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 outline-none"
                >
                  <LiquidGlassSurface variant="elevated" className="anim-glass-enter rounded-3xl p-6">
                    <AlertDialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                      {t.settings.resetConfirmTitle}
                    </AlertDialog.Title>
                    <AlertDialog.Description className="text-pretty mt-2 text-xs leading-relaxed text-[var(--glass-text-secondary)]">
                      {t.settings.resetConfirmDesc}
                    </AlertDialog.Description>
                    <div className="mt-5 flex items-center justify-end gap-2">
                      <AlertDialog.Cancel asChild>
                        <GlassButton variant="default">{t.settings.cancel}</GlassButton>
                      </AlertDialog.Cancel>
                      <AlertDialog.Action asChild>
                        <GlassButton
                          variant="danger"
                          onClick={() => {
                            resetAllData();
                            pushToast(
                              isZh ? '已恢复初始示例数据' : 'Restored demo workspace data',
                              'info'
                            );
                          }}
                        >
                          {t.settings.confirmReset}
                        </GlassButton>
                      </AlertDialog.Action>
                    </div>
                  </LiquidGlassSurface>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>
          </div>
        </LiquidGlassSurface>
      </div>
    </div>
  );
}
