import { useEffect, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';
import {
  Check,
  CloudRain,
  Coffee,
  Droplets,
  Flame,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { GlassButton, GlassPill, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type {
  FocusIconKey,
  FocusModeProfile,
  HydrationAlertMode,
  SoundChannelId,
} from '../../types/workspace';
import { ConnectorGlyph } from '../sidebar/ConnectorGlyph';
import { FOCUS_COLOR_SWATCHES, FOCUS_ICON_OPTIONS, FocusModeIcon } from './focusMeta';

type ModeDraft = Omit<FocusModeProfile, 'id' | 'isBuiltIn'>;

function toDraft(mode: FocusModeProfile): ModeDraft {
  return {
    nameZh: mode.nameZh,
    nameEn: mode.nameEn,
    descriptionZh: mode.descriptionZh,
    descriptionEn: mode.descriptionEn,
    icon: mode.icon,
    color: mode.color,
    focusMinutes: mode.focusMinutes,
    shortBreakMinutes: mode.shortBreakMinutes,
    longBreakMinutes: mode.longBreakMinutes,
    roundsBeforeLongBreak: mode.roundsBeforeLongBreak,
    allowedAppIds: [...mode.allowedAppIds],
    blockNonWhitelistedApps: mode.blockNonWhitelistedApps,
    hydrationAlertMode: mode.hydrationAlertMode,
    muteNotifications: mode.muteNotifications,
    immersiveHideSidebar: mode.immersiveHideSidebar,
    dimWindowAmount: mode.dimWindowAmount,
    autoSoundPreset: mode.autoSoundPreset,
  };
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

const SOUND_PRESET_OPTIONS: Array<{
  id: SoundChannelId | null;
  labelZh: string;
  labelEn: string;
  Icon: typeof CloudRain;
}> = [
  { id: null, labelZh: '不自动开启', labelEn: 'None', Icon: VolumeX },
  { id: 'rain', labelZh: '窗外细雨', labelEn: 'Rain', Icon: CloudRain },
  { id: 'wind', labelZh: '山谷松风', labelEn: 'Wind', Icon: Wind },
  { id: 'fireplace', labelZh: '壁炉柴火', labelEn: 'Fireplace', Icon: Flame },
  { id: 'cafe', labelZh: '书咖环境', labelEn: 'Cafe', Icon: Coffee },
];

export function FocusModesView() {
  const { t, isZh } = useI18n();
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const connectors = useWorkspaceStore((s) => s.connectors);

  const setActiveFocusMode = useWorkspaceStore((s) => s.setActiveFocusMode);
  const addFocusMode = useWorkspaceStore((s) => s.addFocusMode);
  const updateFocusMode = useWorkspaceStore((s) => s.updateFocusMode);
  const deleteFocusMode = useWorkspaceStore((s) => s.deleteFocusMode);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const [selectedId, setSelectedId] = useState<string>(
    () => timer.activeFocusModeId || focusModes[0]?.id || 'standard-study'
  );
  const [draft, setDraft] = useState<ModeDraft>(() => {
    const initial =
      focusModes.find((m) => m.id === timer.activeFocusModeId) ?? focusModes[0];
    return toDraft(initial);
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const selectedMode =
    focusModes.find((m) => m.id === selectedId) ?? focusModes[0];

  useEffect(() => {
    if (!focusModes.some((m) => m.id === selectedId) && focusModes[0]) {
      setSelectedId(focusModes[0].id);
      return;
    }
    const mode = focusModes.find((m) => m.id === selectedId);
    if (mode) {
      setDraft(toDraft(mode));
    }
  }, [selectedId, focusModes]);

  const handleSelectMode = (mode: FocusModeProfile) => {
    setSelectedId(mode.id);
    setDraft(toDraft(mode));
  };

  const handleCreateCustomMode = () => {
    const nextIndex = focusModes.filter((m) => !m.isBuiltIn).length + 1;
    const newId = addFocusMode({
      nameZh: `自定义模式 ${nextIndex}`,
      nameEn: `Custom Mode ${nextIndex}`,
      descriptionZh: '根据个人学习节奏微调番茄时长与打扰控制。',
      descriptionEn: 'Tailor durations, app whitelist, and hydration alerts to your study flow.',
      icon: 'compass',
      color: '#4f7da8',
      focusMinutes: 35,
      shortBreakMinutes: 7,
      longBreakMinutes: 15,
      roundsBeforeLongBreak: 4,
      allowedAppIds: connectors.map((c) => c.id),
      blockNonWhitelistedApps: false,
      hydrationAlertMode: 'full',
      muteNotifications: true,
      immersiveHideSidebar: false,
      dimWindowAmount: 0.12,
      autoSoundPreset: null,
    });
    setSelectedId(newId);
    pushToast(isZh ? '已创建自定义专注模式' : 'Custom focus mode created', 'success');
  };

  const handleSave = (activateAfter = false) => {
    if (!selectedMode) return;
    const cleanZh = draft.nameZh.trim() || selectedMode.nameZh;
    const cleanEn = draft.nameEn.trim() || selectedMode.nameEn;
    updateFocusMode(selectedMode.id, {
      ...draft,
      nameZh: cleanZh,
      nameEn: cleanEn,
      focusMinutes: clampNumber(draft.focusMinutes, 5, 120),
      shortBreakMinutes: clampNumber(draft.shortBreakMinutes, 1, 30),
      longBreakMinutes: clampNumber(draft.longBreakMinutes, 5, 60),
      roundsBeforeLongBreak: clampNumber(draft.roundsBeforeLongBreak, 2, 8),
      dimWindowAmount: Math.min(0.55, Math.max(0, Number(draft.dimWindowAmount.toFixed(2)))),
    });

    if (activateAfter) {
      setActiveFocusMode(selectedMode.id);
      pushToast(
        isZh ? `已保存并切换至「${cleanZh}」` : `Saved and activated "${cleanEn}"`,
        'success'
      );
    } else {
      pushToast(
        isZh ? `已保存「${cleanZh}」设置` : `Saved "${cleanEn}" profile`,
        'success'
      );
    }
  };

  const handleDeleteConfirmed = () => {
    if (!selectedMode || selectedMode.isBuiltIn) return;
    const deletedName = isZh ? selectedMode.nameZh : selectedMode.nameEn;
    deleteFocusMode(selectedMode.id);
    setDeleteDialogOpen(false);
    pushToast(
      isZh ? `已删除「${deletedName}」` : `Deleted "${deletedName}"`,
      'info'
    );
  };

  const toggleAllowedApp = (connectorId: string) => {
    setDraft((prev) => {
      const exists = prev.allowedAppIds.includes(connectorId);
      return {
        ...prev,
        allowedAppIds: exists
          ? prev.allowedAppIds.filter((id) => id !== connectorId)
          : [...prev.allowedAppIds, connectorId],
      };
    });
  };

  if (!selectedMode) return null;

  const isSelectedActive = timer.activeFocusModeId === selectedMode.id;
  const activeAccent = draft.color || 'var(--scene-accent)';

  const hydrationPolicies: Array<{
    value: HydrationAlertMode;
    label: string;
    hint: string;
  }> = [
    {
      value: 'full',
      label: t.focus.hydrationFull,
      hint: isZh ? '水杯微动效 + 轻柔水滴音效' : 'Cup motion + soft droplet chime',
    },
    {
      value: 'visual-only',
      label: t.focus.hydrationVisual,
      hint: isZh ? '保留水波与提示胶囊，不播放提示音' : 'Quiet ripple & capsule only',
    },
    {
      value: 'paused',
      label: t.focus.hydrationPaused,
      hint: isZh ? '专注期间暂停饮水与护眼打断' : 'Paused while focusing',
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-5 p-5 md:p-7">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[var(--glass-text)]">
            {t.focus.modesTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm text-[var(--glass-text-secondary)]">
            {t.focus.modesSubtitle}
          </p>
        </div>

        <GlassButton
          variant="default"
          size="md"
          onClick={handleCreateCustomMode}
          className="shrink-0 rounded-full"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{t.focus.createMode}</span>
        </GlassButton>
      </header>

      {/* Main 2-column grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[296px_minmax(0,1fr)]">
        {/* Left column: Focus Modes list */}
        <aside className="glass-scroll flex min-h-0 flex-col gap-2.5 overflow-y-auto pr-1">
          {focusModes.map((mode) => {
            const isSelected = mode.id === selectedMode.id;
            const isActive = mode.id === timer.activeFocusModeId;
            const name = isZh ? mode.nameZh : mode.nameEn;
            const desc = isZh ? mode.descriptionZh : mode.descriptionEn;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleSelectMode(mode)}
                aria-pressed={isSelected}
                className={cn(
                  'lg-surface lg-refract-edge lg-interactive flex w-full flex-col gap-2 rounded-2xl p-3.5 text-left',
                  isSelected
                    ? 'lg-frosted ring-1 ring-white/25'
                    : 'lg-clear opacity-85 hover:opacity-100'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)]"
                      style={{
                        backgroundColor: `${mode.color}24`,
                        color: mode.color,
                      }}
                    >
                      <FocusModeIcon iconKey={mode.icon} className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--glass-text)]">
                        {name}
                      </div>
                      <div className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                        {mode.focusMinutes} / {mode.shortBreakMinutes} / {mode.longBreakMinutes}m
                      </div>
                    </div>
                  </div>

                  {isActive && (
                    <GlassPill
                      className="shrink-0 px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        borderColor: `${mode.color}66`,
                        backgroundColor: `${mode.color}26`,
                        color: 'var(--glass-text)',
                      }}
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: mode.color }}
                        aria-hidden="true"
                      />
                      <span>{t.focus.activeNow}</span>
                    </GlassPill>
                  )}
                </div>

                <p className="line-clamp-2 text-pretty text-xs leading-relaxed text-[var(--glass-text-secondary)]">
                  {desc}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Right column: Grouped Liquid Glass configuration cards */}
        <section className="glass-scroll min-h-0 space-y-4 overflow-y-auto pb-4 pr-1">
          {/* Card 1: Identity (Name, icon picker, accent swatches) */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--glass-border-subtle)]"
                  style={{
                    backgroundColor: `${activeAccent}26`,
                    color: activeAccent,
                  }}
                >
                  <FocusModeIcon iconKey={draft.icon} className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-[var(--glass-text)]">
                      {isZh ? draft.nameZh || selectedMode.nameZh : draft.nameEn || selectedMode.nameEn}
                    </h2>
                    <GlassPill className="px-2 py-0.5 text-[10px]">
                      {selectedMode.isBuiltIn
                        ? isZh
                          ? '预设模式'
                          : 'Built-in'
                        : isZh
                          ? '自定义'
                          : 'Custom'}
                    </GlassPill>
                  </div>
                  <p className="text-xs text-[var(--glass-text-muted)]">
                    {t.focus.editMode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!selectedMode.isBuiltIn && (
                  <GlassButton
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span>{t.focus.deleteMode}</span>
                  </GlassButton>
                )}

                {!isSelectedActive && (
                  <GlassButton
                    variant="default"
                    size="sm"
                    onClick={() => handleSave(true)}
                  >
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    <span>{t.focus.switchHere}</span>
                  </GlassButton>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                  {isZh ? '中文名称' : 'Name (Chinese)'}
                </span>
                <input
                  type="text"
                  value={draft.nameZh}
                  onChange={(e) => setDraft((p) => ({ ...p, nameZh: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none transition-colors duration-150 focus:border-[var(--scene-accent)]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                  {isZh ? '英文名称' : 'Name (English)'}
                </span>
                <input
                  type="text"
                  value={draft.nameEn}
                  onChange={(e) => setDraft((p) => ({ ...p, nameEn: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none transition-colors duration-150 focus:border-[var(--scene-accent)]"
                />
              </label>
            </div>

            <label className="mt-4 block space-y-1.5">
              <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                {isZh ? '模式简介' : 'Description'}
              </span>
              <input
                type="text"
                value={isZh ? draft.descriptionZh : draft.descriptionEn}
                onChange={(e) =>
                  setDraft((p) =>
                    isZh
                      ? { ...p, descriptionZh: e.target.value }
                      : { ...p, descriptionEn: e.target.value }
                  )
                }
                className="w-full rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2 text-sm text-[var(--glass-text)] outline-none transition-colors duration-150 focus:border-[var(--scene-accent)]"
              />
            </label>

            {/* Icon picker & color swatches */}
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                  {isZh ? '图标' : 'Icon'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {FOCUS_ICON_OPTIONS.map(({ key, Icon, labelZh, labelEn }) => {
                    const active = draft.icon === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-label={isZh ? labelZh : labelEn}
                        aria-pressed={active}
                        onClick={() =>
                          setDraft((p) => ({ ...p, icon: key as FocusIconKey }))
                        }
                        className={cn(
                          'flex size-9 items-center justify-center rounded-xl border transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.95]',
                          active
                            ? 'border-white/40 bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                            : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                        )}
                        style={active ? { color: activeAccent, borderColor: `${activeAccent}88` } : undefined}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                  {isZh ? '主题色标' : 'Accent Color'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {FOCUS_COLOR_SWATCHES.map((swatch) => {
                    const active =
                      draft.color.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={isZh ? swatch.labelZh : swatch.labelEn}
                        aria-pressed={active}
                        onClick={() => setDraft((p) => ({ ...p, color: swatch.hex }))}
                        className={cn(
                          'flex size-7 items-center justify-center rounded-full border border-white/30 transition-[transform,box-shadow] duration-150 ease-out hover:scale-105 active:scale-95',
                          active && 'ring-2 ring-[var(--glass-text)] ring-offset-2 ring-offset-transparent'
                        )}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {active && <Check className="size-3.5 text-white" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </LiquidGlassSurface>

          {/* Card 2: Pomodoro Intervals */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <h3 className="text-sm font-semibold text-[var(--glass-text)]">
              {t.focus.durations}
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <IntervalControl
                label={t.focus.focusMin}
                value={draft.focusMinutes}
                min={5}
                max={120}
                step={5}
                unit={isZh ? '分钟' : 'm'}
                accentColor={activeAccent}
                onChange={(val) => setDraft((p) => ({ ...p, focusMinutes: val }))}
              />
              <IntervalControl
                label={t.focus.shortBreakMin}
                value={draft.shortBreakMinutes}
                min={1}
                max={30}
                step={1}
                unit={isZh ? '分钟' : 'm'}
                accentColor={activeAccent}
                onChange={(val) => setDraft((p) => ({ ...p, shortBreakMinutes: val }))}
              />
              <IntervalControl
                label={t.focus.longBreakMin}
                value={draft.longBreakMinutes}
                min={5}
                max={60}
                step={5}
                unit={isZh ? '分钟' : 'm'}
                accentColor={activeAccent}
                onChange={(val) => setDraft((p) => ({ ...p, longBreakMinutes: val }))}
              />
              <IntervalControl
                label={t.focus.roundsLabel}
                value={draft.roundsBeforeLongBreak}
                min={2}
                max={8}
                step={1}
                unit={isZh ? '轮' : 'x'}
                accentColor={activeAccent}
                onChange={(val) =>
                  setDraft((p) => ({ ...p, roundsBeforeLongBreak: val }))
                }
              />
            </div>
          </LiquidGlassSurface>

          {/* Card 3: Distraction Control & App Whitelist */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Shield
                  className="mt-0.5 size-4 shrink-0"
                  style={{ color: activeAccent }}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold text-[var(--glass-text)]">
                    {t.focus.distractionControl}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--glass-text-muted)]">
                    {t.focus.blockNonAllowedHint}
                  </p>
                </div>
              </div>

              <SwitchRowControl
                checked={draft.blockNonWhitelistedApps}
                accentColor={activeAccent}
                ariaLabel={t.focus.blockNonAllowed}
                onCheckedChange={(checked) =>
                  setDraft((p) => ({ ...p, blockNonWhitelistedApps: checked }))
                }
              />
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
                  {t.focus.allowedApps}
                </span>
                <span className="font-numeric text-[11px] text-[var(--glass-text-muted)]">
                  {draft.allowedAppIds.length}/{connectors.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {connectors.map((connector) => {
                  const allowed = draft.allowedAppIds.includes(connector.id);
                  return (
                    <label
                      key={connector.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 transition-colors duration-150 ease-out',
                        allowed
                          ? 'border-[var(--glass-border)] bg-[var(--glass-surface-active)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] hover:bg-[var(--glass-surface-hover)]',
                        !draft.blockNonWhitelistedApps && 'opacity-75'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={allowed}
                        onChange={() => toggleAllowedApp(connector.id)}
                        className="size-4 shrink-0 rounded accent-[var(--scene-accent)]"
                        style={{ accentColor: activeAccent }}
                      />
                      <ConnectorGlyph
                        iconKey={connector.iconKey}
                        accentColor={connector.accentColor}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-[var(--glass-text)]">
                          {connector.name}
                        </div>
                        <div className="truncate text-[10px] text-[var(--glass-text-muted)]">
                          {connector.kind === 'url'
                            ? isZh
                              ? '网页入口'
                              : 'Website'
                            : isZh
                              ? '本地应用'
                              : 'Local App'}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </LiquidGlassSurface>

          {/* Card 4: Hydration, Notifications, Immersive & Dimming */}
          <LiquidGlassSurface variant="frosted" className="rounded-3xl p-5 space-y-5">
            {/* Hydration Policy */}
            <div>
              <div className="mb-2.5 flex items-center gap-2">
                <Droplets className="size-4 text-sky-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--glass-text)]">
                  {t.focus.hydrationPolicy}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {hydrationPolicies.map((opt) => {
                  const selected = draft.hydrationAlertMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setDraft((p) => ({ ...p, hydrationAlertMode: opt.value }))
                      }
                      className={cn(
                        'flex flex-col gap-1 rounded-2xl border p-3 text-left transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.985]',
                        selected
                          ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)]'
                      )}
                      style={selected ? { borderColor: `${activeAccent}88` } : undefined}
                    >
                      <span className="text-xs font-medium text-[var(--glass-text)]">
                        {opt.label}
                      </span>
                      <span className="text-[11px] leading-snug text-[var(--glass-text-muted)]">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--glass-divider)]" aria-hidden="true" />

            {/* Switches */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--glass-text)]">
                    {t.focus.muteNotifications}
                  </div>
                </div>
                <SwitchRowControl
                  checked={draft.muteNotifications}
                  accentColor={activeAccent}
                  ariaLabel={t.focus.muteNotifications}
                  onCheckedChange={(checked) =>
                    setDraft((p) => ({ ...p, muteNotifications: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--glass-text)]">
                    {t.focus.immersiveHideSidebar}
                  </div>
                </div>
                <SwitchRowControl
                  checked={draft.immersiveHideSidebar}
                  accentColor={activeAccent}
                  ariaLabel={t.focus.immersiveHideSidebar}
                  onCheckedChange={(checked) =>
                    setDraft((p) => ({ ...p, immersiveHideSidebar: checked }))
                  }
                />
              </div>
            </div>

            <div className="h-px bg-[var(--glass-divider)]" aria-hidden="true" />

            {/* Window Dimming Slider */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--glass-text)]">
                  {t.focus.dimWindow}
                </span>
                <span className="font-numeric text-xs font-medium text-[var(--glass-text-secondary)]">
                  {Math.round(draft.dimWindowAmount * 100)}%
                </span>
              </div>
              <GlassSlider
                value={draft.dimWindowAmount}
                min={0}
                max={0.55}
                step={0.01}
                accentColor={activeAccent}
                ariaLabel={t.focus.dimWindow}
                onChange={(val) => setDraft((p) => ({ ...p, dimWindowAmount: val }))}
              />
            </div>

            <div className="h-px bg-[var(--glass-divider)]" aria-hidden="true" />

            {/* Auto-play linked soundscape selector */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Volume2 className="size-4 text-[var(--glass-text-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--glass-text)]">
                  {t.focus.linkedSound}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SOUND_PRESET_OPTIONS.map(({ id, labelZh, labelEn, Icon }) => {
                  const active = draft.autoSoundPreset === id;
                  return (
                    <button
                      key={id ?? 'none'}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDraft((p) => ({ ...p, autoSoundPreset: id }))}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.97]',
                        active
                          ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                      )}
                      style={active ? { borderColor: `${activeAccent}88` } : undefined}
                    >
                      <Icon
                        className="size-3.5"
                        style={active ? { color: activeAccent } : undefined}
                        aria-hidden="true"
                      />
                      <span>{isZh ? labelZh : labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </LiquidGlassSurface>

          {/* Bottom Save / Activate Action Bar */}
          <LiquidGlassSurface
            variant="clear"
            className="flex flex-wrap items-center justify-end gap-2.5 rounded-2xl px-4 py-3"
          >
            {!isSelectedActive && (
              <GlassButton variant="default" size="md" onClick={() => handleSave(false)}>
                <span>{t.focus.saveMode}</span>
              </GlassButton>
            )}
            <GlassButton
              variant="accent"
              size="md"
              style={{ backgroundColor: activeAccent }}
              onClick={() => handleSave(!isSelectedActive)}
            >
              <Check className="size-4" aria-hidden="true" />
              <span>{isSelectedActive ? t.focus.saveMode : t.focus.switchHere}</span>
            </GlassButton>
          </LiquidGlassSurface>
        </section>
      </div>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog.Root open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none">
            <LiquidGlassSurface
              variant="elevated"
              refractionLens
              className="anim-glass-enter rounded-[26px] p-6"
            >
              <AlertDialog.Title className="text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '删除自定义专注模式？' : 'Delete custom focus mode?'}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-pretty text-sm text-[var(--glass-text-secondary)]">
                {isZh
                  ? `将移除「${selectedMode.nameZh}」。若它正在使用中，系统将自动切回「常规学习」。`
                  : `This removes "${selectedMode.nameEn}". If active, Focus will switch back to "Standard Study".`}
              </AlertDialog.Description>
              <div className="mt-5 flex justify-end gap-2.5">
                <AlertDialog.Cancel asChild>
                  <GlassButton variant="default" size="sm">
                    {t.common.cancel}
                  </GlassButton>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <GlassButton variant="danger" size="sm" onClick={handleDeleteConfirmed}>
                    {t.common.delete}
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

function IntervalControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  accentColor,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  accentColor: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--glass-text-secondary)]">
          {label}
        </span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-label={label}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) {
                onChange(Math.min(max, Math.max(min, Math.round(parsed))));
              }
            }}
            className="font-numeric w-14 rounded-lg border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2 py-0.5 text-right text-xs font-semibold text-[var(--glass-text)] outline-none focus:border-[var(--scene-accent)]"
          />
          <span className="text-[11px] text-[var(--glass-text-muted)]">{unit}</span>
        </div>
      </div>

      <GlassSlider
        value={value}
        min={min}
        max={max}
        step={step}
        accentColor={accentColor}
        ariaLabel={label}
        onChange={onChange}
      />
    </div>
  );
}

function GlassSlider({
  value,
  min,
  max,
  step,
  accentColor,
  ariaLabel,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  accentColor: string;
  ariaLabel: string;
  onChange: (value: number) => void;
}) {
  return (
    <Slider.Root
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([next]) => {
        if (typeof next === 'number') onChange(next);
      }}
      className="relative flex h-5 w-full touch-none select-none items-center"
    >
      <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[var(--glass-divider)]">
        <Slider.Range
          className="absolute h-full rounded-full"
          style={{ backgroundColor: accentColor }}
        />
      </Slider.Track>
      <Slider.Thumb
        aria-label={ariaLabel}
        className="block size-4 rounded-full border border-[var(--glass-border)] bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--scene-accent)]"
      />
    </Slider.Root>
  );
}

function SwitchRowControl({
  checked,
  accentColor,
  ariaLabel,
  onCheckedChange,
}: {
  checked: boolean;
  accentColor: string;
  ariaLabel: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Switch.Root
      checked={checked}
      aria-label={ariaLabel}
      onCheckedChange={onCheckedChange}
      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-divider)] transition-colors duration-150 ease-out data-[state=checked]:border-white/30"
      style={checked ? { backgroundColor: accentColor } : undefined}
    >
      <Switch.Thumb className="pointer-events-none block size-4.5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out data-[state=checked]:translate-x-[22px]" />
    </Switch.Root>
  );
}
