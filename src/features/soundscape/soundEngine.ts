import type { SoundChannelId, SoundscapeState } from '../../types/workspace';

interface ChannelGraph {
  outputGain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  cleanup: () => void;
}

type AudioContextCtor = typeof AudioContext;

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function createNoiseBuffer(
  ctx: AudioContext,
  durationSeconds: number,
  kind: 'pink' | 'brown' | 'white'
): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    if (kind === 'white') {
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (kind === 'pink') {
      // Paul Kellet's refined pink noise approximation
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const sample = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[i] = sample * 0.11;
      }
    } else {
      // Brownian noise with gentle DC clamp
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.1;
      }
    }

    // Soft crossfade at loop boundary so looping never clicks
    const fadeLen = Math.min(Math.floor(sampleRate * 0.06), Math.floor(length * 0.1));
    for (let i = 0; i < fadeLen; i += 1) {
      const t = i / fadeLen;
      const tailIdx = length - fadeLen + i;
      const blended = data[tailIdx] * (1 - t) + data[i] * t;
      data[i] = blended;
      data[tailIdx] = blended;
    }
  }

  return buffer;
}

const CHANNEL_HEADROOM: Record<SoundChannelId, number> = {
  rain: 0.42,
  wind: 0.48,
  fireplace: 0.52,
  cafe: 0.42,
};

const RAMP_SECONDS = 0.18;

export class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<SoundChannelId, ChannelGraph>();
  private lastState: SoundscapeState | null = null;
  private lastExtensionEnabled = true;
  private activeFlags: Record<SoundChannelId, boolean> = {
    rain: false,
    wind: false,
    fireplace: false,
    cafe: false,
  };
  private unavailable = false;

  isAvailable(): boolean {
    return !this.unavailable && resolveAudioContextCtor() !== null;
  }

  private ensureContext(): AudioContext | null {
    if (this.unavailable) return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const Ctor = resolveAudioContextCtor();
    if (!Ctor) {
      this.unavailable = true;
      return null;
    }
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.masterGain = master;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      this.unavailable = true;
      return null;
    }
  }

  private rampGain(param: AudioParam, target: number, ctx: AudioContext, duration = RAMP_SECONDS): void {
    const safeTarget = Math.max(0.0001, Math.min(1, target));
    const now = ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(Math.max(0.0001, param.value), now);
      param.linearRampToValueAtTime(safeTarget, now + duration);
    } catch {
      param.value = safeTarget;
    }
  }

  private buildRain(ctx: AudioContext, destination: AudioNode): ChannelGraph {
    const outputGain = ctx.createGain();
    outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const pinkSource = ctx.createBufferSource();
    pinkSource.buffer = createNoiseBuffer(ctx, 4.5, 'pink');
    pinkSource.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 340;
    highpass.Q.value = 0.6;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2600;
    lowpass.Q.value = 0.55;

    // Subtle rain curtain shimmer modulation
    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.type = 'sine';
    shimmerLfo.frequency.value = 0.14;
    const shimmerDepth = ctx.createGain();
    shimmerDepth.gain.value = 420;
    shimmerLfo.connect(shimmerDepth);
    shimmerDepth.connect(lowpass.frequency);

    // Secondary soft patter layer
    const patterSource = ctx.createBufferSource();
    patterSource.buffer = createNoiseBuffer(ctx, 3.0, 'white');
    patterSource.loop = true;

    const patterBand = ctx.createBiquadFilter();
    patterBand.type = 'bandpass';
    patterBand.frequency.value = 1850;
    patterBand.Q.value = 0.9;

    const patterGain = ctx.createGain();
    patterGain.gain.value = 0.08;

    const patterLfo = ctx.createOscillator();
    patterLfo.type = 'sine';
    patterLfo.frequency.value = 0.37;
    const patterLfoGain = ctx.createGain();
    patterLfoGain.gain.value = 0.035;
    patterLfo.connect(patterLfoGain);
    patterLfoGain.connect(patterGain.gain);

    pinkSource.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(outputGain);

    patterSource.connect(patterBand);
    patterBand.connect(patterGain);
    patterGain.connect(outputGain);

    outputGain.connect(destination);

    pinkSource.start();
    patterSource.start();
    shimmerLfo.start();
    patterLfo.start();

    let timer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;
    const scheduleDroplet = () => {
      if (!alive || !this.ctx) return;
      const delayMs = 260 + Math.random() * 980;
      timer = setTimeout(() => {
        if (!alive || !this.ctx || !this.activeFlags.rain || this.lastState?.masterMuted || !this.lastExtensionEnabled) {
          scheduleDroplet();
          return;
        }
        const now = this.ctx.currentTime;
        const dropOsc = this.ctx.createOscillator();
        const dropGain = this.ctx.createGain();
        const baseFreq = 920 + Math.random() * 1400;
        dropOsc.type = 'sine';
        dropOsc.frequency.setValueAtTime(baseFreq * 0.85, now);
        dropOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.045);

        const amp = 0.008 + Math.random() * 0.014;
        dropGain.gain.setValueAtTime(0.0001, now);
        dropGain.gain.linearRampToValueAtTime(amp, now + 0.006);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

        dropOsc.connect(dropGain);
        dropGain.connect(outputGain);
        dropOsc.start(now);
        dropOsc.stop(now + 0.085);
        scheduleDroplet();
      }, delayMs);
    };
    scheduleDroplet();

    return {
      outputGain,
      sources: [pinkSource, patterSource, shimmerLfo, patterLfo],
      nodes: [highpass, lowpass, shimmerDepth, patterBand, patterGain, patterLfoGain, outputGain],
      cleanup: () => {
        alive = false;
        if (timer) clearTimeout(timer);
      },
    };
  }

  private buildWind(ctx: AudioContext, destination: AudioNode): ChannelGraph {
    const outputGain = ctx.createGain();
    outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const source = ctx.createBufferSource();
    source.buffer = createNoiseBuffer(ctx, 5.5, 'pink');
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 390;
    bandpass.Q.value = 1.85;

    const windSwell = ctx.createGain();
    windSwell.gain.value = 0.72;

    // Two slow detuned LFOs mimic organic pine-forest gusts
    const lfoFreq = ctx.createOscillator();
    lfoFreq.type = 'sine';
    lfoFreq.frequency.value = 0.085;
    const lfoFreqDepth = ctx.createGain();
    lfoFreqDepth.gain.value = 195;
    lfoFreq.connect(lfoFreqDepth);
    lfoFreqDepth.connect(bandpass.frequency);

    const lfoAmp = ctx.createOscillator();
    lfoAmp.type = 'sine';
    lfoAmp.frequency.value = 0.13;
    const lfoAmpDepth = ctx.createGain();
    lfoAmpDepth.gain.value = 0.24;
    lfoAmp.connect(lfoAmpDepth);
    lfoAmpDepth.connect(windSwell.gain);

    // Subtle airy canopy layer
    const canopyBand = ctx.createBiquadFilter();
    canopyBand.type = 'bandpass';
    canopyBand.frequency.value = 980;
    canopyBand.Q.value = 1.1;
    const canopyGain = ctx.createGain();
    canopyGain.gain.value = 0.16;

    source.connect(bandpass);
    bandpass.connect(windSwell);
    windSwell.connect(outputGain);

    source.connect(canopyBand);
    canopyBand.connect(canopyGain);
    canopyGain.connect(outputGain);

    outputGain.connect(destination);

    source.start();
    lfoFreq.start();
    lfoAmp.start();

    return {
      outputGain,
      sources: [source, lfoFreq, lfoAmp],
      nodes: [bandpass, windSwell, lfoFreqDepth, lfoAmpDepth, canopyBand, canopyGain, outputGain],
      cleanup: () => {},
    };
  }

  private buildFireplace(ctx: AudioContext, destination: AudioNode): ChannelGraph {
    const outputGain = ctx.createGain();
    outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const rumbleSource = ctx.createBufferSource();
    rumbleSource.buffer = createNoiseBuffer(ctx, 4.0, 'brown');
    rumbleSource.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 190;
    lowpass.Q.value = 0.9;

    const warmthLfo = ctx.createOscillator();
    warmthLfo.type = 'sine';
    warmthLfo.frequency.value = 0.42;
    const warmthDepth = ctx.createGain();
    warmthDepth.gain.value = 48;
    warmthLfo.connect(warmthDepth);
    warmthDepth.connect(lowpass.frequency);

    const bodySource = ctx.createBufferSource();
    bodySource.buffer = createNoiseBuffer(ctx, 3.5, 'pink');
    bodySource.loop = true;
    const bodyBand = ctx.createBiquadFilter();
    bodyBand.type = 'bandpass';
    bodyBand.frequency.value = 540;
    bodyBand.Q.value = 0.8;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.14;

    rumbleSource.connect(lowpass);
    lowpass.connect(outputGain);

    bodySource.connect(bodyBand);
    bodyBand.connect(bodyGain);
    bodyGain.connect(outputGain);

    outputGain.connect(destination);

    rumbleSource.start();
    bodySource.start();
    warmthLfo.start();

    // Precompute tiny crackle micro-burst buffer
    const crackleLen = Math.max(16, Math.floor((ctx.sampleRate || 44100) * 0.028));
    const crackleBuffer = ctx.createBuffer(1, crackleLen, ctx.sampleRate || 44100);
    const crackleData = crackleBuffer.getChannelData(0);
    for (let i = 0; i < crackleLen; i += 1) {
      const env = Math.pow(1 - i / crackleLen, 2.8);
      crackleData[i] = (Math.random() * 2 - 1) * env;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;
    const scheduleCrackle = () => {
      if (!alive || !this.ctx) return;
      const delayMs = 180 + Math.random() * 920;
      timer = setTimeout(() => {
        if (!alive || !this.ctx || !this.activeFlags.fireplace || this.lastState?.masterMuted || !this.lastExtensionEnabled) {
          scheduleCrackle();
          return;
        }
        const now = this.ctx.currentTime;
        const burst = this.ctx.createBufferSource();
        burst.buffer = crackleBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400 + Math.random() * 2600;
        filter.Q.value = 2.0 + Math.random() * 2.4;

        const burstGain = this.ctx.createGain();
        const peak = 0.1 + Math.random() * 0.18;
        burstGain.gain.setValueAtTime(peak, now);
        burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

        burst.connect(filter);
        filter.connect(burstGain);
        burstGain.connect(outputGain);
        burst.start(now);
        scheduleCrackle();
      }, delayMs);
    };
    scheduleCrackle();

    return {
      outputGain,
      sources: [rumbleSource, bodySource, warmthLfo],
      nodes: [lowpass, warmthDepth, bodyBand, bodyGain, outputGain],
      cleanup: () => {
        alive = false;
        if (timer) clearTimeout(timer);
      },
    };
  }

  private buildCafe(ctx: AudioContext, destination: AudioNode): ChannelGraph {
    const outputGain = ctx.createGain();
    outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const murmurSource = ctx.createBufferSource();
    murmurSource.buffer = createNoiseBuffer(ctx, 5.0, 'brown');
    murmurSource.loop = true;

    const lowMidFilter = ctx.createBiquadFilter();
    lowMidFilter.type = 'lowpass';
    lowMidFilter.frequency.value = 580;
    lowMidFilter.Q.value = 0.7;

    const voiceFormant = ctx.createBiquadFilter();
    voiceFormant.type = 'bandpass';
    voiceFormant.frequency.value = 340;
    voiceFormant.Q.value = 1.25;

    const formantGain = ctx.createGain();
    formantGain.gain.value = 0.65;

    // Gentle room swell representing quiet ambient conversation murmur
    const swellLfo = ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.value = 0.19;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 120;
    swellLfo.connect(swellDepth);
    swellDepth.connect(voiceFormant.frequency);

    const roomToneSource = ctx.createBufferSource();
    roomToneSource.buffer = createNoiseBuffer(ctx, 4.0, 'pink');
    roomToneSource.loop = true;

    const roomBand = ctx.createBiquadFilter();
    roomBand.type = 'bandpass';
    roomBand.frequency.value = 920;
    roomBand.Q.value = 0.9;

    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.14;

    const roomLfo = ctx.createOscillator();
    roomLfo.type = 'sine';
    roomLfo.frequency.value = 0.31;
    const roomLfoDepth = ctx.createGain();
    roomLfoDepth.gain.value = 0.05;
    roomLfo.connect(roomLfoDepth);
    roomLfoDepth.connect(roomGain.gain);

    murmurSource.connect(lowMidFilter);
    lowMidFilter.connect(outputGain);

    murmurSource.connect(voiceFormant);
    voiceFormant.connect(formantGain);
    formantGain.connect(outputGain);

    roomToneSource.connect(roomBand);
    roomBand.connect(roomGain);
    roomGain.connect(outputGain);

    outputGain.connect(destination);

    murmurSource.start();
    roomToneSource.start();
    swellLfo.start();
    roomLfo.start();

    return {
      outputGain,
      sources: [murmurSource, roomToneSource, swellLfo, roomLfo],
      nodes: [lowMidFilter, voiceFormant, formantGain, swellDepth, roomBand, roomGain, roomLfoDepth, outputGain],
      cleanup: () => {},
    };
  }

  private getOrCreateChannel(channel: SoundChannelId): ChannelGraph | null {
    const existing = this.channels.get(channel);
    if (existing) return existing;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    let graph: ChannelGraph;
    switch (channel) {
      case 'rain':
        graph = this.buildRain(ctx, this.masterGain);
        break;
      case 'wind':
        graph = this.buildWind(ctx, this.masterGain);
        break;
      case 'fireplace':
        graph = this.buildFireplace(ctx, this.masterGain);
        break;
      case 'cafe':
        graph = this.buildCafe(ctx, this.masterGain);
        break;
    }
    this.channels.set(channel, graph);
    return graph;
  }

  sync(state: SoundscapeState, extensionEnabled: boolean): void {
    this.lastState = state;
    this.lastExtensionEnabled = extensionEnabled;

    const channelIds: SoundChannelId[] = ['rain', 'wind', 'fireplace', 'cafe'];
    const anyEnabled = extensionEnabled && channelIds.some((id) => state.channels[id]?.enabled);

    channelIds.forEach((id) => {
      this.activeFlags[id] = Boolean(state.channels[id]?.enabled);
    });

    // Do not eagerly create AudioContext before user enables at least one channel
    if (!this.ctx && !anyEnabled) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const masterTarget = extensionEnabled && !state.masterMuted && anyEnabled ? 1 : 0.0001;
    this.rampGain(this.masterGain.gain, masterTarget, ctx);

    channelIds.forEach((id) => {
      const cfg = state.channels[id];
      const shouldPlay = extensionEnabled && cfg.enabled;
      if (shouldPlay || this.channels.has(id)) {
        const graph = this.getOrCreateChannel(id);
        if (!graph) return;
        const vol = Math.max(0, Math.min(1, cfg.volume));
        const target = shouldPlay ? vol * CHANNEL_HEADROOM[id] : 0.0001;
        this.rampGain(graph.outputGain.gain, target, ctx);
      }
    });
  }

  setChannel(channel: SoundChannelId, enabled: boolean, volume: number): void {
    const base: SoundscapeState = this.lastState ?? {
      masterMuted: false,
      channels: {
        rain: { enabled: false, volume: 0.45 },
        wind: { enabled: false, volume: 0.35 },
        fireplace: { enabled: false, volume: 0.4 },
        cafe: { enabled: false, volume: 0.3 },
      },
    };
    const next: SoundscapeState = {
      masterMuted: base.masterMuted,
      channels: {
        ...base.channels,
        [channel]: { enabled, volume },
      },
    };
    this.sync(next, this.lastExtensionEnabled);
  }

  setMasterMuted(muted: boolean): void {
    if (!this.lastState) return;
    this.sync({ ...this.lastState, masterMuted: muted }, this.lastExtensionEnabled);
  }

  dispose(): void {
    this.channels.forEach((graph) => {
      graph.cleanup();
      graph.sources.forEach((src) => {
        try {
          src.stop();
        } catch {
          // Ignore already stopped sources
        }
        try {
          src.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      });
      graph.nodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      });
    });
    this.channels.clear();

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.masterGain = null;
    }

    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors
      }
      this.ctx = null;
    }

    this.activeFlags = {
      rain: false,
      wind: false,
      fireplace: false,
      cafe: false,
    };
    this.unavailable = false;
  }
}

export const soundEngine = new AmbientSoundEngine();
