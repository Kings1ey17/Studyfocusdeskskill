import { useEffect, useRef, useState } from 'react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { WallpaperPreset } from '../../types/workspace';
import { resolveActiveWallpaperPreset } from './WindowBackdrop';
import { inferLighting } from './studioLight';

interface Scene {
  id: number;
  photo: string;
  foreground: string;
  preset: WallpaperPreset['id'];
  crop: number;
  side: boolean;
}

const crops: Record<WallpaperPreset['id'], number> = {
  alpine_morning: 52,
  coastal_sunset: 73,
  kyoto_rain: 32,
  nordic_snow: 35,
  sakura_lake: 61,
};

async function loadImage(src: string) {
  const img = new Image();
  img.fetchPriority = 'high';
  img.src = src;
  await img.decode();
  return img;
}

// Only 64 downsampled pixels are analysed. Keep the original upload in local storage.
function matchPhoto(img: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'alpine_morning';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, 8, 8);
  return inferLighting(ctx.getImageData(0, 0, 8, 8).data);
}

export function StudioScene({ onViewReady }: { onViewReady: (side: boolean) => void }) {
  const furniture = useWorkspaceStore((s) => s.furniture);
  const dim = useWorkspaceStore((s) =>
    s.timer.isRunning
      ? (s.focusModes.find((mode) => mode.id === s.timer.activeFocusModeId)?.dimWindowAmount ?? 0)
      : 0
  );
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const preset = resolveActiveWallpaperPreset(furniture.wallpaperId);
  const custom = furniture.wallpaperId === 'custom' ? furniture.customWallpaperDataUrl : null;
  const side = furniture.studioView === 'side';
  const lamp = furniture.studioLampOn ? 'on' : 'off';
  const sceneId = useRef(0);
  const [frames, setFrames] = useState<Scene[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    let cleanup: number | undefined;
    async function showScene() {
      const photo = custom || preset.imagePath;
      const image = loadImage(photo);
      const lighting = custom ? matchPhoto(await image) : preset.id;
      if (stale) return;
      const foreground = `/studio/${side ? 'side-' : ''}${lighting}-${lamp}.webp`;
      await Promise.all([image, loadImage(foreground)]);
      if (stale) return;
      const next = {
        id: ++sceneId.current,
        foreground,
        photo,
        side,
        preset: lighting,
        crop: custom ? 50 : crops[lighting],
      };
      // Fade the *outgoing* pair above the decoded scene. The window is never empty.
      // Snap the interactive projection and image together on a camera cut.
      onViewReady(side);
      setFrames(([old]) => (old && old.side === next.side ? [next, old] : [next]));
      setFailed(false);
      cleanup = window.setTimeout(() => setFrames([next]), 360);
    }
    showScene().catch(() => {
      if (stale) return;
      setFailed(true);
      pushToast('场景图片加载失败，请切换窗景或使用自由搭配。', 'warning');
    });
    return () => {
      stale = true;
      window.clearTimeout(cleanup);
    };
  }, [lamp, side, preset, custom, pushToast, onViewReady]);

  return (
    <div
      className="studio-images"
      aria-hidden="true"
      data-scene={frames[0]?.preset}
      data-error={failed || undefined}
    >
      {frames.map((scene, index) => (
        <div className={index === 1 ? 'studio-layer outgoing' : 'studio-layer'} key={scene.id}>
          <img className="studio-portrait" src={scene.photo} alt="" draggable={false} />
          <img
            className="studio-photo"
            draggable={false}
            src={scene.photo}
            alt=""
            style={{
              objectPosition: scene.crop + '% center',
              opacity: 1 - Math.min(0.55, Math.max(0, dim)),
            }}
          />
          <img className="studio-room" draggable={false} src={scene.foreground} alt="" />
        </div>
      ))}
    </div>
  );
}
