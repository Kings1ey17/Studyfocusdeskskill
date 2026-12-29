import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { resolveActiveWallpaperPreset, type WallpaperPreset } from '../../types/workspace';
import { inferLighting } from './studioLight';

interface Scene {
  id: number;
  photo: string;
  foreground: string;
  preset: WallpaperPreset['id'];
}

// Cache decoded image promises across wallpaper switches so revisiting a preset is instant.
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const isDataUrl = src.startsWith('data:');
  if (!isDataUrl) {
    const hit = imageCache.get(src);
    if (hit) return hit;
  }
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.fetchPriority = 'high';
    img.src = src;
    img
      .decode()
      .then(() => resolve(img))
      .catch((err) => {
        if (!isDataUrl) imageCache.delete(src);
        reject(err);
      });
  });
  if (!isDataUrl) imageCache.set(src, promise);
  return promise;
}

export function clearStudioImageCache() {
  imageCache.clear();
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

// Decode every angle sprite for a lighting rig once so dragging across cells never flickers.
function studioImages(light: WallpaperPreset['id']) {
  const images = [
    `/studio/base-${light}.webp`,
    `/studio/lid-${light}.webp`,
    `/studio/center-keyboard-${light}.webp`,
  ];
  for (const side of ['Left', 'Right']) {
    for (const kind of ['lamp', 'lampOff', 'speaker', 'phone', 'vinyl', 'plant', 'books'])
      images.push(`/studio/rear${side}-${kind}-${light}.webp`);
    for (const kind of ['cup', 'mouse', 'speaker', 'phone', 'penbox', 'cat', 'candle', 'candleOff'])
      images.push(`/studio/front${side}-${kind}-${light}.webp`);
  }
  return images;
}

export function StudioScene({
  children,
}: {
  children: (lighting: WallpaperPreset['id']) => ReactNode;
}) {
  const wallpaperId = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const customWallpaperDataUrl = useWorkspaceStore((s) => s.furniture.customWallpaperDataUrl);
  const dim = useWorkspaceStore((s) =>
    s.timer.isRunning
      ? (s.focusModes.find((mode) => mode.id === s.timer.activeFocusModeId)?.dimWindowAmount ?? 0)
      : 0
  );
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const preset = resolveActiveWallpaperPreset(wallpaperId);
  const custom = wallpaperId === 'custom' ? customWallpaperDataUrl : null;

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
      const foreground = `/studio/room-${lighting}.webp`;

      await Promise.all([image, loadImage(foreground), ...studioImages(lighting).map(loadImage)]);
      if (stale) return;
      const next = {
        id: ++sceneId.current,
        foreground,
        photo,
        preset: lighting,
      };
      setFrames(([old]) => (old ? [next, old] : [next]));
      setFailed(false);
      cleanup = window.setTimeout(() => setFrames([next]), 360);
    }
    showScene().catch(() => {
      if (stale) return;
      setFailed(true);
      pushToast('场景图片加载失败，请切换其他窗景。', 'warning');
    });
    return () => {
      stale = true;
      window.clearTimeout(cleanup);
    };
  }, [preset, custom, pushToast]);

  return (
    <>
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
          </div>
        ))}
      </div>
      {frames[0] && children(frames[0].preset)}
    </>
  );
}
