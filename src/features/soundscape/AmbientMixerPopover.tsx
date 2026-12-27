import React, { useEffect, useRef, useState } from 'react';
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
import { cn } from '../../lib/cn';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { soundEngine } from './soundEngine';

export interface SoundPreset {
  id: string;
  nameZh: string;
  channels: Record<SoundChannelId, { enabled: boolean; volume: number }>;
}

export const SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'rainy-study',
    nameZh: '雨夜书房',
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
  descZh: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CHANNEL_META: ChannelMeta[] = [
  { id: 'rain', nameZh: '窗外细雨', descZh: '粉噪雨幕与轻柔水滴', icon: CloudRain },
  { id: 'wind', nameZh: '山谷松风', descZh: '慢速起伏的林间微风', icon: Wind },
  { id: 'fireplace', nameZh: '壁炉柴火', descZh: '暖调低鸣与轻脆噼啪', icon: Flame },
  { id: 'cafe', nameZh: '书咖低语', descZh: '柔和中低频空间氛围', icon: Coffee },
];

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
  const mixerOpen = useWorkspaceStore((s) => s.mixerOpen);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const enabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const setSoundChannel = useWorkspaceStore((s) => s.setSoundChannel);
  const toggleMasterMute = useWorkspaceStore((s) => s.toggleMasterMute);

  const [inlineHint, setInlineHint] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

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
    // Inline confirmation inside popover — zero toast occlusion
    setInlineHint(`已切换至「${preset.nameZh}」`);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setInlineHint(null), 1800);
  };

  const isPresetActive = (preset: SoundPreset): boolean =>
    (Object.keys(preset.channels) as SoundChannelId[]).every((ch) => {
      const cur = soundscape.channels[ch];
      const target = preset.channels[ch];
      return (
        cur.enabled === target.enabled &&
        (!target.enabled || Math.abs(cur.volume - target.volume) < 0.04)
      );
    });

  return (
    <div
      className="fixed right-4 z-popover w-[348px] max-w-[calc(100vw-2rem)] sm:right-5"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 4rem)' }}
    >
      <LiquidGlassSurface
        ref={panelRef}
        variant="elevated"
        refractionLens
        role="dialog"
        aria-modal="false"
        aria-label="离线白噪音混音台"
        className="anim-glass-enter rounded-3xl p-4"
      >
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]"
              style={{ color: 'var(--scene-accent)' }}
            >
              <Waves className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-white">白噪音混音台</h2>
              <p className="font-numeric truncate text-[11px] text-[var(--glass-text-muted)]">
                {inlineHint
                  ? inlineHint
                  : soundscape.masterMuted
                    ? '已全局静音'
                    : `${activeCount} 个音轨开启`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <GlassButton
              size="icon"
              variant={soundscape.masterMuted ? 'danger' : 'ghost'}
              onClick={toggleMasterMute}
              aria-label={soundscape.masterMuted ? '取消静音' : '全局静音'}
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
              aria-label="关闭混音台"
              className="size-8 rounded-xl"
            >
              <X className="size-4" />
            </GlassButton>
          </div>
        </div>

        <div className="mb-3.5">
          <div className="mb-2 text-[11px] font-medium text-[var(--glass-text-muted)]">
            氛围预设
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
                    'lg-interactive flex items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs font-medium',
                    active
                      ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-white'
                      : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] hover:text-white'
                  )}
                  aria-pressed={active}
                >
                  {preset.nameZh}
                </button>
              );
            })}
          </div>
        </div>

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
                  'rounded-2xl border p-3 transition-[background-color,border-color] duration-150 ease-out',
                  active
                    ? 'border-[var(--glass-border)] bg-[var(--glass-surface-active)]'
                    : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)]'
                )}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSoundChannel(ch.id, { enabled: !channelState.enabled })}
                    aria-pressed={channelState.enabled}
                    className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-xl border transition-colors duration-150',
                        active
                          ? 'border-[var(--scene-accent)] bg-[var(--scene-accent-soft)] text-[var(--scene-accent)]'
                          : 'border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] group-hover:text-white'
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-white">
                        {ch.nameZh}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--glass-text-muted)]">
                        {ch.descZh}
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
                  onValueChange={([next]) => setSoundChannel(ch.id, { volume: next / 100 })}
                  aria-label={`${ch.nameZh} 音量`}
                >
                  <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-white/16">
                    <Slider.Range
                      className="absolute h-full rounded-full"
                      style={{
                        backgroundColor: active ? 'var(--scene-accent)' : 'rgba(255,255,255,0.45)',
                      }}
                    />
                  </Slider.Track>
                  <Slider.Thumb
                    className="block size-4 rounded-full border border-white/80 bg-white shadow-sm transition-transform duration-150 ease-out hover:scale-110"
                    aria-label={`${ch.nameZh} 音量滑块`}
                  />
                </Slider.Root>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-center text-[11px] text-[var(--glass-text-muted)]">
          纯本地 Web Audio API 实时合成 · 零外部音频
        </p>
      </LiquidGlassSurface>
    </div>
  );
}
