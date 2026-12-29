// One cell is a 30 mm square in the same world as tools/studio/render.py.
// Rows run from the window towards the viewer, columns run left to right.
export const COLS = 40;
export const ROWS = 22;
export const UNIT = 0.03;
const BACK = 0.34;
const CAMERA = 0.985;
const HEIGHT = 0.33;

export const deskItems = {
  laptop: { name: '笔记本', w: 14, h: 9, height: 0.267 },
  lamp: { name: '氛围灯', w: 6, h: 6, height: 0.21 },
  phone: { name: '双时区手机', w: 6, h: 3, height: 0.11 },
  penbox: { name: '笔盒', w: 3, h: 3, height: 0.135 },
  speaker: { name: '音箱', w: 4, h: 4, height: 0.112 },
  mouse: { name: '鼠标', w: 3, h: 4, height: 0.027 },
  cup: { name: '陶瓷杯', w: 4, h: 3, height: 0.09 },
  keyboard: { name: '键盘', w: 11, h: 4, height: 0.014 },
  plant: { name: '盆栽', w: 5, h: 5, height: 0.23 },
  books: { name: '书叠', w: 6, h: 4, height: 0.068 },
  vinyl: { name: '唱片机', w: 8, h: 7, height: 0.085 },
  cat: { name: '小猫', w: 4, h: 3, height: 0.056 },
  candle: { name: '蜡烛', w: 3, h: 3, height: 0.098 },
};

export type DeskItem = keyof typeof deskItems;
export type ItemId = DeskItem | 'speaker2';
export interface Cell {
  col: number;
  row: number;
}
export interface Point {
  x: number;
  y: number;
}
export type Placement = Partial<Record<ItemId, Cell>> & { laptop: Cell };

// Default home desk immediately showcases the dual-region StandBy phone and physical 3D pen box.
export const initialPlacement = (): Placement => ({
  laptop: { col: 13, row: 9 },
  phone: { col: 6, row: 11 },
  penbox: { col: 29, row: 11 },
});

export const kinds = Object.keys(deskItems) as DeskItem[];
export const ids: ItemId[] = [...kinds, 'speaker2'];
export const kindOf = (id: ItemId) => (id === 'speaker2' ? 'speaker' : id);
export const sizeOf = (id: ItemId) => deskItems[kindOf(id)];
export const copies = (kind: DeskItem): ItemId[] =>
  kind === 'speaker' ? ['speaker', 'speaker2'] : [kind];

export function world(col: number, row: number) {
  return { x: (col - COLS / 2) * UNIT, y: BACK - row * UNIT };
}
export function center(id: ItemId, cell: Cell) {
  const { w, h } = sizeOf(id);
  return world(cell.col + w / 2, cell.row + h / 2);
}
// Lens shift is measured in sensor widths, so the horizon is 15% down.
export function project({ x, y }: Point, z = 0) {
  return { x: 0.5 + x / (CAMERA + y), y: 0.15 + (1.6 * (HEIGHT - z)) / (CAMERA + y) };
}
export function gridPoint(col: number, row: number) {
  return project(world(col, row));
}
export function unproject(point: Point) {
  const d = (1.6 * HEIGHT) / (Math.max(point.y, 0.16) - 0.15);
  return { col: COLS / 2 + ((point.x - 0.5) * d) / UNIT, row: (BACK + CAMERA - d) / UNIT };
}
export function snap(id: ItemId, point: Point): Cell {
  const { w, h } = sizeOf(id);
  const { col, row } = unproject(point);
  return { col: Math.floor(col - w / 2 + 0.5), row: Math.floor(row - h / 2 + 0.5) };
}

// The physical table continues off camera. Offer only complete, visible cells.
export function onDesk(cell: Cell, w = 1, h = 1) {
  const { col, row } = cell;
  return (
    Number.isInteger(col) &&
    Number.isInteger(row) &&
    col >= 0 &&
    row >= 0 &&
    col + w <= COLS &&
    row + h <= ROWS &&
    gridPoint(col, row + h).x >= 0.024 &&
    gridPoint(col + w, row + h).x <= 0.976
  );
}
export function placementBlocker(
  layout: Partial<Placement>,
  id: ItemId,
  cell: Cell
): ItemId | 'edge' | undefined {
  const { w, h } = sizeOf(id);
  if (!onDesk(cell, w, h)) return 'edge';
  return occupiedBy(layout, cell, w, h, id);
}
function occupiedBy(layout: Partial<Placement>, cell: Cell, w: number, h: number, ignore?: ItemId) {
  return ids.find((other) => {
    const p = layout[other];
    if (other === ignore || !p) return false;
    const size = sizeOf(other);
    return (
      cell.col < p.col + size.w &&
      p.col < cell.col + w &&
      cell.row < p.row + size.h &&
      p.row < cell.row + h
    );
  });
}
// Red footprints remain selectable even when the front of the laptop
// hides the item itself. Screen-space clicks elsewhere hit the visible solid.
export function footprintAt(layout: Placement, point: Point) {
  const { col, row } = unproject(point);
  return occupiedBy(layout, { col: Math.floor(col), row: Math.floor(row) }, 1, 1);
}
export function placeItem(layout: Placement, id: ItemId, cell: Cell): Placement {
  if (placementBlocker(layout, id, cell)) return layout;
  if (layout[id]?.col === cell.col && layout[id]?.row === cell.row) return layout;
  return { ...layout, [id]: cell };
}
export function nearestFree(layout: Placement, id: ItemId, goal: Cell) {
  let best: Cell | undefined,
    distance = Infinity;
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const d = (col - goal.col) ** 2 + (row - goal.row) ** 2;
      if (d < distance && !placementBlocker(layout, id, { col, row })) {
        distance = d;
        best = { col, row };
      }
    }
  return best;
}
export function byDepth(layout: Placement) {
  return ids
    .filter((id) => layout[id])
    .sort((a, b) => layout[a]!.row + sizeOf(a).h / 2 - (layout[b]!.row + sizeOf(b).h / 2));
}

// Convert legacy v5 five-slot names into perspective grid coordinates.
const legacy: Record<string, Point> = {
  rearLeft: { x: -0.36, y: 0.145 },
  rearRight: { x: 0.36, y: 0.145 },
  frontLeft: { x: -0.29, y: -0.129 },
  frontRight: { x: 0.29, y: -0.129 },
  center: { x: 0, y: -0.265 },
};
export function validPlacement(input: unknown): Placement {
  let result: Placement = { laptop: { col: 13, row: 9 } };
  if (!input || typeof input !== 'object') return initialPlacement();
  const saved = input as Record<string, unknown>;
  if (!('laptop' in saved)) {
    for (const [key, point] of Object.entries(legacy)) {
      const kind = saved[key] as DeskItem;
      if (!kinds.includes(kind) || kind === 'laptop') continue;
      const id = copies(kind).find((k) => !result[k]);
      if (!id) continue;
      const cell = nearestFree(result, id, snap(id, project(point)));
      if (cell) result = placeItem(result, id, cell);
    }
    return result;
  }
  for (const id of ids) {
    const cell = saved[id] as Cell | undefined;
    if (cell && typeof cell === 'object')
      result = placeItem(result, id, { col: cell.col, row: cell.row });
  }
  return result;
}
