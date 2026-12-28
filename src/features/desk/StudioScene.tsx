import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { WallpaperPreset } from '../../types/workspace';
import { resolveActiveWallpaperPreset } from './WindowBackdrop';
import { inferLighting } from './studioLight';
import { ItemLayer, objectLayers } from './StudioItems';
import type { Placement } from '../../types/studio';

interface Scene {
  id: number;
  photo: string;
  foreground: string;
  preset: WallpaperPreset['id'];
  layers: ReturnType<typeof objectLayers>;
}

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

export function StudioScene({ placement, phoneOn }: { placement: Placement; phoneOn: boolean }) {
  const furniture = useWorkspaceStore((s) => s.furniture);
  const dim = useWorkspaceStore((s) =>
    s.timer.isRunning
      ? (s.focusModes.find((mode) => mode.id === s.timer.activeFocusModeId)?.dimWindowAmount ?? 0)
      : 0
  );
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const preset = resolveActiveWallpaperPreset(furniture.wallpaperId);
  const custom = furniture.wallpaperId === 'custom' ? furniture.customWallpaperDataUrl : null;
  const lamp = furniture.studioLampOn;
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
      const foreground = `/studio/${lighting}.webp`;
      const layers = objectLayers(placement, lighting, lamp);
      await Promise.all([image, loadImage(foreground), ...layers.map((layer) => loadImage(layer.src))]);
      if (stale) return;
      const next = {
        id: ++sceneId.current,
        foreground,
        photo,
        layers,
        preset: lighting,
      };
      // Only reveal a frame when its entire light rig is ready.
      setFrames(([old]) => (old ? [next, old] : [next]));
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
  }, [lamp, placement, preset, custom, pushToast]);

  return (
    <div
      className="studio-images"
      aria-hidden="true"
      data-scene={frames[0]?.preset}
      data-error={failed || undefined}
    >
      {frames.map((scene, index) => (
        <div
          className={index === 1 ? 'studio-layer outgoing' : 'studio-layer'}
          data-light={scene.preset}
          key={scene.id}
        >
          <img
            className="studio-photo"
            draggable={false}
            src={scene.photo}
            alt=""
            style={{
              opacity: 1 - Math.min(0.55, Math.max(0, dim)),
            }}
          />
          <div
            className="window-extension"
            style={{ backgroundImage: 'url(' + scene.foreground + ')' }}
          />
          <div
            className="table-extension"
            style={{ '--edge': 'url(' + scene.foreground + ')' } as CSSProperties}
          />
          <img className="studio-room" draggable={false} src={scene.foreground} alt="" />
          {scene.layers.map((layer) => (
            <ItemLayer key={layer.slot} layer={layer} phoneOn={phoneOn} />
          ))}
        </div>
      ))}
    </div>
  );
}
