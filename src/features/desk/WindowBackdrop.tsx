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
 * Architectural window surround bridging outdoor nature photography and the indoor 3D desk.
 * Inspired by reference Photos 1–3: recessed ceiling valance/window eave (窗檐),
 * deep anodized window jambs, subtle glass glazing sheen & lower balustrade line,
 * keeping >92% of the scenic vista open and atmospheric.
 */
export function WindowBackdrop({ className }: WindowBackdropProps) {
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const windowFrame = useWorkspaceStore((s) => s.furniture.windowFrame);
  const activeFocusModeId = useWorkspaceStore((s) => s.timer.activeFocusModeId);
  const focusModes = useWorkspaceStore((s) => s.focusModes);

  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const activeMode = focusModes.find((m) => m.id === activeFocusModeId);
  const dimAmount = Math.min(0.55, Math.max(0, activeMode?.dimWindowAmount ?? 0.08));
  const sunRayOpacity = Math.max(0.05, 0.20 - dimAmount * 0.35);

  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {/* Atmospheric readability vignette & focus-mode dim */}
      <div
        className="absolute inset-0 z-backdrop"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,10,15,0.40) 0%, rgba(8,10,15,0.06) 22%, rgba(8,10,15,0.06) 64%, rgba(6,8,12,0.42) 100%)',
        }}
      />
      {dimAmount > 0 && (
        <div
          className="absolute inset-0 z-backdrop transition-opacity duration-200 ease-out"
          style={{ backgroundColor: `rgba(8, 10, 15, ${dimAmount})` }}
        />
      )}

      {/* Soft diagonal daylight ray entering through recessed window pane */}
      <div
        className="anim-sun-ray absolute -inset-y-16 left-[4%] z-window w-[72%]"
        style={{
          opacity: sunRayOpacity,
          background: `linear-gradient(108deg, transparent 0%, transparent 18%, ${preset.tintCss} 42%, rgba(255,255,255,0.09) 54%, transparent 78%, transparent 100%)`,
          filter: 'blur(20px)',
          transform: 'skewX(-14deg)',
        }}
      />

      {/* Subtle architectural glass glazing reflection separating outdoor sky from indoor room */}
      <div
        className="absolute inset-x-0 top-0 z-window"
        style={{
          bottom: 'calc(var(--desk-height) + 22px)',
          background:
            'linear-gradient(122deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.015) 26%, transparent 30%, transparent 74%, rgba(255,255,255,0.025) 100%)',
        }}
      />

      {/* Whisper-clean lower glass balustrade / horizontal window glazing line (inspired by Photo 3) */}
      {windowFrame !== 'frameless' && (
        <div
          className="absolute inset-x-0 z-window h-[1px]"
          style={{
            bottom: 'calc(var(--desk-height) + 124px)',
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.01) 0%, rgba(255,255,255,0.10) 26%, rgba(255,255,255,0.07) 74%, rgba(255,255,255,0.01) 100%)',
            boxShadow: '0 1px 6px rgba(0,0,0,0.14)',
          }}
        />
      )}

      <ArchitecturalWindowFrame frame={windowFrame} tintCss={preset.tintCss} />
    </div>
  );
}

function ArchitecturalWindowFrame({
  frame,
  tintCss,
}: {
  frame: WindowFrameStyle;
  tintCss: string;
}) {
  if (frame === 'frameless') {
    return (
      <div
        className="absolute inset-0 z-window"
        style={{
          bottom: 'calc(var(--desk-height) + 22px)',
          boxShadow: 'inset 0 18px 42px -12px rgba(0,0,0,0.42), inset 0 0 64px rgba(0,0,0,0.24)',
        }}
      />
    );
  }

  if (frame === 'modern-black') {
    return (
      <div className="absolute inset-0 z-window">
        {/* Top recessed architectural ceiling valance / window eave (窗檐) */}
        <div
          className="absolute inset-x-0 top-0 h-[14px]"
          style={{
            background: 'linear-gradient(180deg, #12151a 0%, #1b1f27 56%, #0c0e12 100%)',
            boxShadow:
              '0 14px 36px -4px rgba(0,0,0,0.62), inset 0 -1px 0 rgba(255,255,255,0.12)',
          }}
        />
        {/* Recessed soffit reveal catching outdoor sky bounce */}
        <div
          className="absolute inset-x-[12px] top-[14px] h-[5px]"
          style={{
            background: `linear-gradient(180deg, rgba(16,19,24,0.88) 0%, ${tintCss} 100%)`,
            borderBottom: '1px solid rgba(255,255,255,0.10)',
          }}
        />
        {/* Soft recessed cast shadow under the eave onto the window glass */}
        <div
          className="absolute inset-x-0 top-[19px] h-[42px]"
          style={{
            background: 'linear-gradient(180deg, rgba(6,8,12,0.44) 0%, rgba(6,8,12,0) 100%)',
          }}
        />

        {/* Deep right architectural window jamb (outer casing + angled inner reveal) */}
        <div
          className="absolute right-0 top-0 w-[12px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(270deg, #0d1015 0%, #191d24 68%, #0a0c10 100%)',
            boxShadow: '-8px 0 26px rgba(0,0,0,0.52), inset 1px 0 0 rgba(255,255,255,0.08)',
          }}
        />
        <div
          className="absolute right-[12px] top-[14px] w-[5px]"
          style={{
            bottom: 'calc(var(--desk-height) + 22px)',
            background: `linear-gradient(270deg, rgba(12,14,18,0.82) 0%, ${tintCss} 100%)`,
            borderLeft: '1px solid rgba(255,255,255,0.08)',
          }}
        />

        {/* Subtle left architectural casing reveal */}
        <div
          className="absolute left-0 top-0 w-[10px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(90deg, #0d1015 0%, #181c23 70%, rgba(12,14,18,0.35) 100%)',
            boxShadow: '8px 0 22px rgba(0,0,0,0.42)',
          }}
        />

        {/* Inner deep glazing ambient occlusion */}
        <div
          className="absolute inset-x-[12px] top-[14px]"
          style={{
            bottom: 'calc(var(--desk-height) + 22px)',
            boxShadow: 'inset 0 0 58px rgba(0,0,0,0.26)',
          }}
        />
      </div>
    );
  }

  if (frame === 'japanese-wood') {
    return (
      <div className="absolute inset-0 z-window">
        {/* Warm recessed cedar window header beam (木质窗檐) */}
        <div
          className="absolute inset-x-0 top-0 h-[18px]"
          style={{
            background: 'linear-gradient(180deg, #5e432a 0%, #7d5c3e 54%, #3c2919 100%)',
            boxShadow:
              '0 14px 36px -4px rgba(0,0,0,0.52), inset 0 -1px 0 rgba(255,232,198,0.22)',
          }}
        />
        <div
          className="absolute inset-x-0 top-[18px] h-[38px]"
          style={{
            background: 'linear-gradient(180deg, rgba(16,10,6,0.40) 0%, transparent 100%)',
          }}
        />
        <div
          className="absolute right-0 top-0 w-[16px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(270deg, #4b3420 0%, #725437 70%, #372516 100%)',
            boxShadow: '-8px 0 24px rgba(0,0,0,0.45), inset 1px 0 0 rgba(255,232,198,0.16)',
          }}
        />
        <div
          className="absolute left-0 top-0 w-[12px]"
          style={{
            bottom: 'var(--desk-height)',
            background: 'linear-gradient(90deg, #4b3420 0%, #6b4e33 78%, rgba(55,37,22,0.4) 100%)',
          }}
        />
      </div>
    );
  }

  // 'french-arch' with recessed plaster depth bevel
  return (
    <div className="absolute inset-0 z-window" style={{ bottom: 'calc(var(--desk-height) + 22px)' }}>
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="archFrameGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14171e" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0e1016" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 H1200 V720 H1178 V178 Q1178,24 988,24 H212 Q22,24 22,178 V720 H0 Z"
          fill="url(#archFrameGrad)"
        />
        <path
          d="M22,720 V178 Q22,24 212,24 H988 Q1178,24 1178,178 V720"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
