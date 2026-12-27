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
  type WorldClockStyle,
} from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { formatClockParts, toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';

const COMMON_TIMEZONES: Array<{ value: string; labelZh: string }> = [
  { value: 'Asia/Shanghai', labelZh: '北京 / 上海 (CST)' },
  { value: 'Asia/Tokyo', labelZh: '东京 (JST)' },
  { value: 'Asia/Seoul', labelZh: '首尔 (KST)' },
  { value: 'Asia/Singapore', labelZh: '新加坡 (SGT)' },
  { value: 'Asia/Hong_Kong', labelZh: '香港 (HKT)' },
  { value: 'Europe/London', labelZh: '伦敦 (GMT/BST)' },
  { value: 'Europe/Paris', labelZh: '巴黎 (CET)' },
  { value: 'Europe/Berlin', labelZh: '柏林 (CET)' },
  { value: 'America/New_York', labelZh: '纽约 (EST/EDT)' },
  { value: 'America/Chicago', labelZh: '芝加哥 (CST/CDT)' },
  { value: 'America/Vancouver', labelZh: '温哥华 (PST/PDT)' },
  { value: 'America/Los_Angeles', labelZh: '洛杉矶 (PST/PDT)' },
  { value: 'Australia/Sydney', labelZh: '悉尼 (AEST)' },
  { value: 'UTC', labelZh: '世界协调时 (UTC)' },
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

function GlassSliderCard({
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[var(--glass-text)]">{label}</span>
        <span className="font-numeric text-xs font-semibold text-[var(--glass-text-secondary)]">
          {valueText}
        </span>
      </div>
      <Slider.Root
        className="relative flex h-5 w-full touch-none select-none items-center"
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        aria-label={label}
      >
        <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-white/16">
          <Slider.Range
            className="absolute h-full rounded-full"
            style={{ backgroundColor: 'var(--scene-accent)' }}
          />
        </Slider.Track>
        <Slider.Thumb className="block size-4 rounded-full border border-white/80 bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110" />
      </Slider.Root>
    </div>
  );
}

export function SettingsView() {
  const { t } = useI18n();
  const settings = useWorkspaceStore((s) => s.settings);
  const updateSettings = useWorkspaceStore((s) => s.updateSettings);
  const furniture = useWorkspaceStore((s) => s.furniture);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const hydration = useWorkspaceStore((s) => s.hydration);
  const updateHydrationSettings = useWorkspaceStore((s) => s.updateHydrationSettings);
  const triggerHydrationReminderNow = useWorkspaceStore((s) => s.triggerHydrationReminderNow);
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const updateWorldClock = useWorkspaceStore((s) => s.updateWorldClock);
  const focusLogs = useWorkspaceStore((s) => s.focusLogs);
  const loadDemoFocusLogs = useWorkspaceStore((s) => s.loadDemoFocusLogs);
  const clearDemoFocusLogs = useWorkspaceStore((s) => s.clearDemoFocusLogs);
  const exportBackupJson = useWorkspaceStore((s) => s.exportBackupJson);
  const importBackupJson = useWorkspaceStore((s) => s.importBackupJson);
  const resetAllData = useWorkspaceStore((s) => s.resetAllData);
  const setActiveRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(() => new Date());

  const hasDemoLogs = focusLogs.some((l) => l.isDemo);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleUploadWallpaper = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('请选择图片文件', 'warning');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      pushToast('图片过大（建议小于 6MB）', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWallpaper('custom', reader.result);
        pushToast('已应用自定义窗外风景', 'success');
      }
    };
    reader.onerror = () => {
      pushToast('读取图片失败', 'warning');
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
    pushToast(`已导出备份 ${filename}`, 'success');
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
        pushToast('备份恢复成功', 'success');
      } else {
        pushToast(result.error ?? '导入失败', 'warning');
      }
    };
    reader.onerror = () => {
      pushToast('读取备份文件失败', 'warning');
    };
    reader.readAsText(file);
  };

  const handlePreviewHydration = () => {
    triggerHydrationReminderNow();
    setActiveRoute('home');
    pushToast('已回到书桌并触发水杯提醒动效', 'info');
  };

  const clockStyles: Array<{ id: WorldClockStyle; label: string }> = [
    { id: 'pill', label: t.settings.stylePill },
    { id: 'analog', label: t.settings.styleAnalog },
    { id: 'flip', label: t.settings.styleFlip },
  ];

  const opacityPct = Math.round(settings.glassOpacity * 100);
  const edgePct = Math.round(settings.glassEdgeStrength * 100);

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

        {/* 1. Unified Smoked Frosted Glass Parameters (GlassBoard synced) */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span
              className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
              style={{ color: 'var(--scene-accent)' }}
            >
              <Sparkles className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[var(--glass-text)]">
                {t.settings.appearanceTitle}
              </h2>
              <p className="text-xs text-[var(--glass-text-muted)]">
                单一打磨的烟色磨砂玻璃材质，参数实时同步至主时钟、侧栏与大面板。
              </p>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <GlassSliderCard
              label={t.settings.blurStrength}
              valueText={`${settings.glassBlurStrength}px`}
              min={12}
              max={36}
              step={1}
              value={settings.glassBlurStrength}
              onChange={(v) => updateSettings({ glassBlurStrength: v })}
            />
            <GlassSliderCard
              label={t.settings.glassOpacity}
              valueText={`${opacityPct}%`}
              min={46}
              max={82}
              step={1}
              value={opacityPct}
              onChange={(v) => updateSettings({ glassOpacity: v / 100 })}
            />
            <GlassSliderCard
              label={t.settings.glassEdge}
              valueText={`${edgePct}%`}
              min={0}
              max={150}
              step={5}
              value={edgePct}
              onChange={(v) => updateSettings({ glassEdgeStrength: v / 100 })}
            />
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
            <GlassSwitchRow
              id="setting-clock-24h"
              label={t.settings.clockFormat}
              checked={settings.clock24Hour}
              onCheckedChange={(v) => updateSettings({ clock24Hour: v })}
            />
          </div>
        </LiquidGlassSurface>

        {/* 2. Window Scenery */}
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
              <GlassButton size="sm" onClick={() => wallpaperInputRef.current?.click()}>
                <Upload className="size-3.5" />
                {t.settings.uploadWallpaper}
              </GlassButton>
              {furniture.wallpaperId === 'custom' && (
                <GlassButton
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setWallpaper('alpine_morning');
                    pushToast('已恢复预设窗景', 'info');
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
                    'lg-interactive group overflow-hidden rounded-2xl border p-1.5 text-left',
                    active
                      ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)]'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]'
                  )}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
                    <img
                      src={preset.imagePath}
                      alt={preset.nameZh}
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
                    {preset.nameZh}
                  </div>
                </button>
              );
            })}
          </div>
          {furniture.wallpaperId === 'custom' && furniture.customWallpaperDataUrl && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] p-2.5 text-xs text-[var(--glass-text)]">
              <img
                src={furniture.customWallpaperDataUrl}
                alt="当前自定义壁纸"
                className="h-10 w-16 rounded-lg object-cover"
              />
              <span className="font-medium">正在使用自定义本地图片</span>
            </div>
          )}
        </LiquidGlassSurface>

        {/* 3. Hydration & Eye Care */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-sky-300">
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
                  {hydration.intervalMinutes} 分钟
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
                          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-white/10'
                      )}
                    >
                      {mins} 分钟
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
                <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-white/16">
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
                  aria-label="减少每日饮水目标"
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
                  aria-label="增加每日饮水目标"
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

        {/* 4. 3 Desk World Clocks (Pure Chinese) */}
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
                      #{idx + 1} · {wc.cityZh}
                    </span>
                    <span className="font-numeric rounded-full border border-[var(--glass-border-subtle)] bg-white/[0.08] px-2.5 py-0.5 text-xs font-medium text-white">
                      {parts.hours}:{parts.minutes}:{parts.seconds}
                      {parts.period ? ` ${parts.period}` : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        {t.settings.cityLabel}
                      </span>
                      <input
                        type="text"
                        value={wc.cityZh}
                        onChange={(e) => updateWorldClock(wc.id, { cityZh: e.target.value })}
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-1.5 text-xs text-white focus:border-[var(--scene-accent)] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        常用时区
                      </span>
                      <select
                        value={isPresetTz ? wc.timeZone : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            updateWorldClock(wc.id, { timeZone: e.target.value });
                          }
                        }}
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-elevated-bg)] px-3 py-1.5 text-xs text-white focus:border-[var(--scene-accent)] focus:outline-none"
                      >
                        {COMMON_TIMEZONES.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {tz.labelZh}
                          </option>
                        ))}
                        {!isPresetTz && (
                          <option value="__custom__">自定义：{wc.timeZone}</option>
                        )}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[var(--glass-text-muted)]">
                        IANA 时区代码
                      </span>
                      <input
                        type="text"
                        value={wc.timeZone}
                        onChange={(e) => updateWorldClock(wc.id, { timeZone: e.target.value })}
                        placeholder="Asia/Shanghai"
                        className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-1.5 font-mono text-xs text-white focus:border-[var(--scene-accent)] focus:outline-none"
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
                                ? 'bg-white/18 text-white'
                                : 'text-[var(--glass-text-secondary)] hover:text-white'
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

        {/* 5. Data, Opt-In Demo Stats & Backup */}
        <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)]">
              <Database className="size-4" />
            </span>
            <h2 className="text-base font-semibold text-[var(--glass-text)]">
              {t.settings.backupTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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

            {hasDemoLogs ? (
              <GlassButton
                variant="default"
                onClick={() => {
                  clearDemoFocusLogs();
                  pushToast('已清除演示统计数据', 'info');
                }}
              >
                {t.settings.clearDemoData}
              </GlassButton>
            ) : (
              <GlassButton
                variant="ghost"
                onClick={() => {
                  loadDemoFocusLogs();
                  pushToast('已载入演示统计数据（仅用于预览热力图）', 'info');
                }}
              >
                {t.settings.loadDemoData}
              </GlassButton>
            )}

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
                    <AlertDialog.Title className="text-base font-semibold text-white">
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
                            pushToast('已重置为纯净初始状态', 'info');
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
