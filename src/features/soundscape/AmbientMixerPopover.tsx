import React, { useEffect, useRef } from 'react';
import * as Slider from '@radix-ui/react-slider';
import {
  CloudRain,
  Coffee,
  Flame,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import type { SoundChannelId } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { soundEngine } from './soundEngine';

export interface SoundPreset {
  id: string;
  nameZh: string;
  nameEn: string;
  channels: Record<SoundChannelId, { enabled: boolean; volume: number }>;
}

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-study',
    nameZh: '雨夜书房',
    nameEn: 'Rainy Study',
    channels: {
      rain: { enabled: true, volume: 0.58 },
      wind: { enabled: true, volume: 0.14 },
      fireplace: { enabled: false, volume: 0.4 },
      cafe: { enabled: false, volume: 0.3 },
    },
  },
  {
    id: 'pine-wind',
    nameZh: '山谷松风',
    nameEn: 'Pine Wind',
    channels: {
      rain: { enabled: true, volume: 0.1 },
      wind: { enabled: true, volume: 0.56 },
      fireplace: { enabled: false, volume: 0.35 },
      cafe: { enabled: false, volume: 0.25 },
    },
  },
  {
    id: 'warm-hearth',
    nameZh: '壁炉暖冬',
    nameEn: 'Warm Hearth',
    channels: {
      rain: { enabled: true, volume: 0.2 },
      wind: { enabled: false, volume: 0.25 },
      fireplace: { enabled: true, volume: 0.6 },
      cafe: { enabled: false, volume: 0.25 },
    },
  },
  {
    id: 'quiet-cafe',
    nameZh: '安静书咖',
    nameEn: 'Quiet Cafe',
    channels: {
      rain: { enabled: true, volume: 0.16 },
      wind: { enabled: false, volume: 0.2 },
      fireplace: { enabled: false, volume: 0.3 },
      cafe: { enabled: true, volume: 0.54 },
    },
  },
];

interface ChannelMeta {
  id: SoundChannelId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CHANNEL_META: ChannelMeta[] = [
  {
    id: 'rain',
    nameZh: '窗外细雨',
    nameEn: 'Window Rain',
    descZh: '粉噪雨幕与轻柔水滴',
    descEn: 'Filtered pink rain & soft drops',
    icon: CloudRain,
  },
  {
    id: 'wind',
    nameZh: '山谷松风',
    nameEn: 'Forest Wind',
    descZh: '慢速起伏的林间微风',
    descEn: 'Gentle LFO pine breeze',
    icon: Wind,
  },
  {
    id: 'fireplace',
    nameZh: '壁炉柴火',
    nameEn: 'Fireplace',
    descZh: '暖调低鸣与轻脆噼啪',
    descEn: 'Warm rumble & soft crackles',
    icon: Flame,
  },
  {
    id: 'cafe',
    nameZh: '书咖低语',
    nameEn: 'Quiet Cafe',
    descZh: '柔和中低频空间氛围',
    descEn: 'Soft low-mid room murmur',
    icon: Coffee,
  },
];

/**
 * Syncs Zustand soundscape state + extension toggle to the offline Web Audio synthesizer.
 * Mount once at the app shell root.
 */
export function useSoundscapeEngine(): void {
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));

  useEffect(() => {
    soundEngine.sync(soundscape, enabled);
  }, [soundscape, enabled]);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);
}

export function AmbientMixerPopover() {
  const { isZh } = useI18n();
  const mixerOpen = useWorkspaceStore((s) => s.mixerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const setSoundChannel = useWorkspaceStore((s) => s.setSoundChannel);
  const toggleMasterMute = useWorkspaceStore((s) => s.toggleMasterMute);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mixerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setMixerOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!target || !(target instanceof Node)) return;
      if (panelRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-mixer-trigger="true"]')) return;
      setMixerOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mixerOpen, setMixerOpen]);

  if (!mixerOpen || !enabled) return null;

  const activeCount = CHANNEL_META.filter((c) => soundscape.channels[c.id].enabled).length;

  const applyPreset = (preset: SoundPreset) => {
    if (soundscape.masterMuted) {
      toggleMasterMute();
    }
    (Object.keys(preset.channels) as SoundChannelId[]).forEach((ch) => {
      setSoundChannel(ch, preset.channels[ch]);
    });
    pushToast(
      isZh ? `已切换氛围：${preset.nameZh}` : `Ambience set: ${preset.nameEn}`,
      'info'
    );
  };

  const isPresetActive = (preset: SoundPreset): boolean => {
    return (Object.keys(preset.channels) as SoundChannelId[]).every((ch) => {
      const cur = soundscape.channels[ch];
      const target = preset.channels[ch];
      return cur.enabled === target.enabled && (!target.enabled || Math.abs(cur.volume - target.volume) < 0.04);
    });
  };

  return (
    <div
      className="fixed right-4 z-popover w-[356px] max-w-[calc(100vw-2rem)] sm:right-6"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 4.25rem)' }}
    >
      <LiquidGlassSurface
        ref={panelRef}
        variant="elevated"
        refractionLens
        role="dialog"
        aria-modal="false"
        aria-label={isZh ? '离线白噪音混音台' : 'Ambient Soundscape Mixer'}
        className="anim-glass-enter rounded-3xl p-4"
      >
        {/* Header */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
              style={{ color: 'var(--scene-accent)' }}
            >
              <Waves className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[var(--glass-text)]">
                {isZh ? '白噪音混音台' : 'Ambient Mixer'}
              </h2>
              <p className="font-numeric truncate text-[11px] text-[var(--glass-text-muted)]">
                {soundscape.masterMuted
                  ? isZh
                    ? '已全局静音'
                    : 'Master muted'
                  : isZh
                    ? `${activeCount} 个音轨开启`
                    : `${activeCount} channels active`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <GlassButton
              size="icon"
              variant={soundscape.masterMuted ? 'danger' : 'ghost'}
              onClick={toggleMasterMute}
              aria-label={
                soundscape.masterMuted
                  ? isZh
                    ? '取消静音'
                    : 'Unmute all'
                  : isZh
                    ? '全局静音'
                    : 'Mute all'
              }
              aria-pressed={soundscape.masterMuted}
              className="size-8 rounded-xl"
            >
              {soundscape.masterMuted ? (
                <VolumeX className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </GlassButton>
            <GlassButton
              size="icon"
              variant="ghost"
              onClick={() => setMixerOpen(false)}
              aria-label={isZh ? '关闭混音台' : 'Close mixer'}
              className="size-8 rounded-xl"
            >
              <X className="size-4" />
            </GlassButton>
          </div>
        </div>

        {/* Calm quick presets */}
        <div className="mb-3.5">
          <div className="mb-2 text-[11px] font-medium text-[var(--glass-text-muted)]">
            {isZh ? '氛围预设' : 'Calm Presets'}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SOUND_PRESETS.map((preset) => {
              const active = !soundscape.masterMuted && isPresetActive(preset);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    'flex items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98]',
                    active
                      ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--glass-text)]'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)]'
                  )}
                  aria-pressed={active}
                >
                  {isZh ? preset.nameZh : preset.nameEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Channel controls */}
        <div className="space-y-2">
          {CHANNEL_META.map((ch) => {
            const Icon = ch.icon;
            const channelState = soundscape.channels[ch.id];
            const pct = Math.round(channelState.volume * 100);
            const active = channelState.enabled && !soundscape.masterMuted;

            return (
              <div
                key={ch.id}
                className={cn(
                  'rounded-2xl border p-3 transition-[background-color,border-color,opacity] duration-150 ease-out',
                  active
                    ? 'border-[var(--glass-border)] bg-[var(--glass-surface-active)]'
                    : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]'
                )}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSoundChannel(ch.id, { enabled: !channelState.enabled })
                    }
                    aria-pressed={channelState.enabled}
                    className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-xl border transition-[background-color,border-color,color] duration-150 ease-out',
                        active
                          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--scene-accent)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] group-hover:text-[var(--glass-text)]'
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-[var(--glass-text)]">
                        {isZh ? ch.nameZh : ch.nameEn}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--glass-text-muted)]">
                        {isZh ? ch.descZh : ch.descEn}
                      </span>
                    </span>
                  </button>

                  <span className="font-numeric shrink-0 text-xs font-medium text-[var(--glass-text-secondary)]">
                    {pct}%
                  </span>
                </div>

                <Slider.Root
                  className={cn(
                    'relative flex h-5 w-full touch-none select-none items-center',
                    !channelState.enabled && 'opacity-55'
                  )}
                  min={0}
                  max={100}
                  step={1}
                  value={[pct]}
                  onValueChange={([next]) =>
                    setSoundChannel(ch.id, { volume: next / 100 })
                  }
                  aria-label={isZh ? `${ch.nameZh} 音量` : `${ch.nameEn} volume`}
                >
                  <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[var(--glass-divider)]">
                    <Slider.Range
                      className="absolute h-full rounded-full"
                      style={{
                        backgroundColor: active
                          ? 'var(--scene-accent)'
                          : 'var(--glass-text-muted)',
                      }}
                    />
                  </Slider.Track>
                  <Slider.Thumb
                    className="block size-4 rounded-full border border-white/80 bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110 focus-visible:outline-2 focus-visible:outline-[var(--scene-accent)]"
                    aria-label={isZh ? `${ch.nameZh} 音量滑块` : `${ch.nameEn} volume slider`}
                  />
                </Slider.Root>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-center text-[11px] text-[var(--glass-text-muted)]">
          {isZh
            ? '纯本地 Web Audio API 实时合成 · 零外部音频'
            : 'Pure offline Web Audio synthesis · Zero external files'}
        </p>
      </LiquidGlassSurface>
    </div>
  );
}
