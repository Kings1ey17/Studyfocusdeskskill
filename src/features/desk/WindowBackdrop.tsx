import { WALLPAPER_PRESETS, type WallpaperPreset, type WindowFrameStyle } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { cn } from '../../lib/cn';

export function resolveActiveWallpaperPreset(wallpaperId: string): WallpaperPreset {
  return WALLPAPER_PRESETS.find((preset) => preset.id === wallpaperId) ?? WALLPAPER_PRESETS[0];
}

export interface WindowBackdropProps {
  className?: string;
}

/**
 * Refined architectural window surround aligned with --desk-height.
 * Keeps >92% of the photographic nature view unobstructed with gentle scrim & focus-mode dim.
 */
export function WindowBackdrop({ className }: WindowBackdropProps) {
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const windowFrame = useWorkspaceStore((s) => s.furniture.windowFrame);
  const activeFocusModeId = useWorkspaceStore((s) => s.timer.activeFocusModeId);
  const focusModes = useWorkspaceStore((s) => s.focusModes);

  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const activeMode = focusModes.find((m) => m.id === activeFocusModeId);
  const dimAmount = Math.min(0.55, Math.max(0, activeMode?.dimWindowAmount ?? 0.08));
  const sunRayOpacity = Math.max(0.06, 0.22 - dimAmount * 0.35);

  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {/* Gentle atmospheric readability gradient & focus-mode dim */}
      <div
        className="absolute inset-0 z-backdrop"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,16,0.32) 0%, rgba(8,11,16,0.06) 24%, rgba(8,11,16,0.08) 68%, rgba(8,10,14,0.44) 100%)',
        }}
      />
      {dimAmount > 0 && (
        <div
          className="absolute inset-0 z-backdrop transition-opacity duration-200 ease-out"
          style={{ backgroundColor: `rgba(8, 11, 16, ${dimAmount})` }}
        />
      )}

      {/* Subtle volumetric diagonal sunlight through window pane — smooth edge falloff */}
      <div
        className="anim-sun-ray absolute -inset-y-16 left-[4%] z-window w-[72%]"
        style={{
          opacity: sunRayOpacity,
          background: `linear-gradient(108deg, transparent 0%, transparent 18%, ${preset.tintCss} 42%, rgba(255,255,255,0.10) 54%, transparent 78%, transparent 100%)`,
          filter: 'blur(18px)',
          transform: 'skewX(-14deg)',
        }}
      />

      <ArchitecturalWindowFrame frame={windowFrame} />
    </div>
  );
}

function ArchitecturalWindowFrame({ frame }: { frame: WindowFrameStyle }) {
  if (frame === 'frameless') {
    return (
      <div
        className="absolute inset-0 z-window"
        style={{
          boxShadow: 'inset 0 0 64px rgba(0,0,0,0.28)',
        }}
      />
    );
  }

  if (frame === 'modern-black') {
    return (
      <div className="absolute inset-0 z-window">
        <div
          className="absolute inset-x-0 top-0 h-[6px]"
          style={{
            background: 'linear-gradient(180deg, #1b1e24 0%, #0e1015 100%)',
            boxShadow: '0 4px 18px rgba(0,0,0,0.40), inset 0 -1px 0 rgba(255,255,255,0.08)',
          }}
        />
        <div
          className="absolute inset-y-0 right-0 w-[6px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(270deg, #1b1e24 0%, #0e1015 100%)',
            boxShadow: '-3px 0 14px rgba(0,0,0,0.34), inset 1px 0 0 rgba(255,255,255,0.06)',
          }}
        />
        <div
          className="absolute inset-y-0 left-0 w-[6px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(90deg, rgba(16,19,24,0.88) 0%, rgba(14,16,21,0.18) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-[6px]"
          style={{
            bottom: 'var(--desk-height)',
            boxShadow: 'inset 0 0 56px rgba(0,0,0,0.22)',
          }}
        />
      </div>
    );
  }

  if (frame === 'japanese-wood') {
    return (
      <div className="absolute inset-0 z-window">
        <div
          className="absolute inset-x-0 top-0 h-3.5"
          style={{
            background: 'linear-gradient(180deg, #7c5c3e 0%, #5e432b 65%, #46311f 100%)',
            boxShadow: '0 6px 20px rgba(0,0,0,0.34), inset 0 -1px 0 rgba(255,235,205,0.18)',
          }}
        />
        <div
          className="absolute inset-y-0 right-0 w-3.5"
          style={{
            background: 'linear-gradient(270deg, #6e5034 0%, #4e3722 100%)',
            boxShadow: '-4px 0 16px rgba(0,0,0,0.30)',
          }}
        />
        <div
          className="absolute right-[9%] top-3.5 w-[7px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(90deg, #563d26 0%, #806041 48%, #47321e 100%)',
            boxShadow: '0 0 12px rgba(0,0,0,0.28)',
          }}
        />
        {[26, 52].map((pct) => (
          <div
            key={pct}
            className="absolute right-3.5 h-[4px]"
            style={{
              top: `${pct}%`,
              width: 'calc(9% - 14px)',
              background: 'linear-gradient(180deg, #836243 0%, #563d27 100%)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.24)',
            }}
          />
        ))}
      </div>
    );
  }

  // 'french-arch'
  return (
    <div className="absolute inset-0 z-window">
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="archFrameGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#161920" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#101218" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 H1200 V720 H1184 V170 Q1184,18 990,18 H210 Q16,18 16,170 V720 H0 Z"
          fill="url(#archFrameGrad)"
        />
        <path
          d="M16,520 V170 Q16,18 210,18 H990 Q1184,18 1184,170 V520"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
