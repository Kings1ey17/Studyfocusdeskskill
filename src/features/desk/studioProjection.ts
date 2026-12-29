import type { CSSProperties } from 'react';
import {
  center,
  project,
  sizeOf,
  UNIT,
  type Cell,
  type DeskItem,
  type ItemId,
  type Point,
} from '../../types/studio';
import type { WallpaperPreset } from '../../types/workspace';

export type Lighting = WallpaperPreset['id'];
const percent = (fraction: number) => fraction * 100 + '%';
const rect = (left: number, top: number, width: number, height: number) => ({
  left: percent(left),
  top: percent(top),
  width: percent(width),
  height: percent(height),
});

export function centered(p: Point, width: number, height: number) {
  return rect(p.x - width / 2, p.y - height / 2, width, height);
}

// The hit region includes the upright part, not just the cells on the table.
export function itemBounds(id: ItemId, cell: Cell) {
  const { w, h, height } = sizeOf(id);
  const { x, y } = center(id, cell);
  const back = y + (h * UNIT) / 2,
    front = y - (h * UNIT) / 2;
  const top = project({ x, y: back }, height).y;
  const bottom = project({ x, y: front }).y;
  const left = project({ x: x - (w * UNIT) / 2, y: x < 0 ? front : back }).x;
  const right = project({ x: x + (w * UNIT) / 2, y: x > 0 ? front : back }).x;
  return rect(left, top, right - left, bottom - top);
}

// Displacement of a plane is proportional to its distance from the horizon.
// CSS perspective divides by the new depth, preserving the vanishing point.
export function tabletopShift(dx: number, dy: number, height = 0.012): CSSProperties {
  const distance = 0.33 - height;
  return { transform: `matrix3d(1,0,0,0,${dx / distance},1,${-dy / distance},0,0,0,1,0,0,0,0,1)` };
}

export function notebookPose(cell: Cell) {
  const { x, y } = center('laptop', cell);
  const dy = y + 0.065;
  return {
    base: tabletopShift(x, dy),
    lid: { transform: `translateX(${percent(x / (1.041 + dy))}) scale(${1.041 / (1.041 + dy)})` },
    focus: project({ x, y: y + 0.121 }, 0.14),
  };
}

const REAR_ONLY = new Set(['lamp', 'vinyl', 'plant', 'books']);
const BOTH_SLOTS = new Set(['speaker', 'phone']);

// These render angles and crop rectangles match tools/studio/render.py exactly.
export function sprite(
  item: Exclude<DeskItem, 'laptop' | 'keyboard'>,
  point: Point,
  lighting: Lighting,
  lampOn: boolean,
  candleOn = true
) {
  const rear = REAR_ONLY.has(item) || (BOTH_SLOTS.has(item) && point.y > 0);
  const left = point.x < 0;
  const angle = (rear ? 'rear' : 'front') + (left ? 'Left' : 'Right');
  const kind =
    item === 'lamp' && !lampOn ? 'lampOff' : item === 'candle' && !candleOn ? 'candleOff' : item;
  const refX = (left ? -1 : 1) * (rear ? 0.36 : 0.29);
  const depth = 0.985 + point.y;
  const k = (rear ? 1.13 : 0.856) / depth;
  const cropX = rear ? (left ? 0.04 : 0.7) : left ? 0.005 : 0.701;
  const cropY =
    item === 'plant'
      ? rear
        ? 0.18
        : 0.2
      : item === 'penbox'
        ? 0.42
        : item === 'lamp'
          ? 0.265
          : rear
            ? 0.435
            : 0.515;
  return {
    src: `/studio/${angle}-${kind}-${lighting}.webp`,
    style: rect(
      0.5 + (cropX - 0.5) * k + (point.x - refX) / depth,
      0.15 + (cropY - 0.15) * k,
      (rear ? 0.26 : 0.294) * k,
      ((rear ? 0.75 : 0.925) - cropY) * k
    ),
  };
}
