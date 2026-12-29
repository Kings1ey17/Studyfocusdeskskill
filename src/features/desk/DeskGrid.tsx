import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Cat,
  Check,
  Coffee,
  Disc3,
  Flame,
  Keyboard,
  LampDesk,
  Laptop,
  Leaf,
  Mouse,
  PenTool,
  RectangleHorizontal,
  Redo2,
  Speaker,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  COLS,
  ROWS,
  gridPoint,
  onDesk,
  sizeOf,
  kinds,
  copies,
  kindOf,
  type Cell,
  type DeskItem,
  type ItemId,
} from '../../types/studio';
import type { DeskEditor } from './useDeskEditor';
import { itemBounds } from './studioProjection';
import './deskGrid.css';

const icons: Record<DeskItem, React.ComponentType> = {
  laptop: Laptop,
  lamp: LampDesk,
  phone: RectangleHorizontal,
  penbox: PenTool,
  speaker: Speaker,
  mouse: Mouse,
  cup: Coffee,
  keyboard: Keyboard,
  plant: Leaf,
  books: BookOpen,
  vinyl: Disc3,
  cat: Cat,
  candle: Flame,
};

function vertex(x: number, y: number) {
  const p = gridPoint(x, y);
  return (p.x * 1000).toFixed(2) + ' ' + (p.y * 625).toFixed(2);
}

function outline({ col: x, row: y }: Cell, w = 1, h = 1) {
  return (
    'M' +
    vertex(x, y) +
    'L' +
    vertex(x + w, y) +
    'L' +
    vertex(x + w, y + h) +
    'L' +
    vertex(x, y + h) +
    'Z'
  );
}

// One static mesh rendered beneath the 3D props so white grid lines never slice through objects.
function mesh() {
  let path = '';
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (onDesk({ col: x, row: y })) path += outline({ col: x, row: y });
    }
  return path;
}
const grid = mesh();

export function DeskMesh() {
  return (
    <svg className="grid-mesh-layer" viewBox="0 0 1000 625" aria-hidden="true">
      <path className="tile-mesh" d={grid} />
    </svg>
  );
}

function Footprint({
  id,
  cell,
  state,
  selected,
}: {
  id: ItemId;
  cell: Cell;
  state: 'valid' | 'blocked' | 'occupied';
  selected?: boolean;
}) {
  const { w, h } = sizeOf(id);
  const { col: x, row: y } = cell;
  let lines = '';
  for (let i = 1; i < w; i++) lines += 'M' + vertex(x + i, y) + 'L' + vertex(x + i, y + h);
  for (let j = 1; j < h; j++) lines += 'M' + vertex(x, y + j) + 'L' + vertex(x + w, y + j);
  return (
    <g data-state={state} data-footprint={id} data-selected={selected}>
      <path d={outline(cell, w, h)} className="tile-perimeter" />
      <path d={lines} fill="none" className="tile-lines" />
      {state === 'blocked' && <path d={outline(cell, w, h)} fill="url(#desk-blocked)" />}
    </g>
  );
}

export function DeskGrid({ editor: e }: { editor: DeskEditor }) {
  const { preview, draft, blocker } = e;
  const marker =
    preview &&
    gridPoint(preview.cell.col + sizeOf(preview.id).w / 2, preview.cell.row + sizeOf(preview.id).h);
  return (
    <div
      className="grid-surface"
      role="group"
      aria-label="桌面网格"
      data-carry={!!e.carried}
      data-dragging={!!preview}
      onPointerDown={(event) =>
        e.down(event, (event.target as HTMLElement).dataset.object as ItemId | undefined)
      }
    >
      <svg viewBox="0 0 1000 625" aria-hidden="true">
        <defs>
          <pattern
            id="desk-blocked"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(40)"
          >
            <path d="M0 0V7" stroke="#fff" strokeOpacity=".54" strokeWidth="2" />
          </pattern>
        </defs>
        {e.order.map(
          (id) =>
            id !== preview?.id && (
              <Footprint
                key={id}
                id={id}
                cell={draft[id]!}
                state="occupied"
                selected={id === e.selected}
              />
            )
        )}
        {preview && (
          <Footprint id={preview.id} cell={preview.cell} state={blocker ? 'blocked' : 'valid'} />
        )}
      </svg>
      {e.order.map((id) => (
        <button
          type="button"
          key={id}
          aria-label={'移动' + sizeOf(id).name + (id === 'speaker2' ? ' 2' : '')}
          aria-pressed={e.selected === id}
          style={itemBounds(id, draft[id]!)}
          data-object={id}
          onClick={(event) => {
            if (event.detail === 0) e.pick(id);
          }}
        />
      ))}
      {marker && preview && (
        <span
          className="grid-label"
          data-invalid={!!blocker}
          style={{
            left: Math.min(0.85, Math.max(0.15, marker.x)) * 100 + '%',
            top: Math.min(0.91, marker.y) * 100 + '%',
          }}
        >
          {blocker
            ? blocker === 'edge'
              ? '超出桌面'
              : '与' + sizeOf(blocker).name + '重叠'
            : '可放置'}
        </span>
      )}
    </div>
  );
}

export function DeskShelf({ editor: e }: { editor: DeskEditor }) {
  const { selected, draft } = e;
  const removable = selected && selected !== 'laptop' && !!draft[selected];
  return (
    <aside className="desk-shelf" aria-label="布置桌面">
      <div className="shelf-head">
        <button type="button" onClick={() => e.close(false)}>
          <X />
          取消
        </button>
        <div className="shelf-history">
          <button
            type="button"
            disabled={!e.canUndo}
            aria-label="撤销"
            title="撤销"
            onClick={() => e.step(-1)}
          >
            <Undo2 />
          </button>
          <button
            type="button"
            disabled={!e.canRedo}
            aria-label="重做"
            title="重做"
            onClick={() => e.step(1)}
          >
            <Redo2 />
          </button>
          <button
            type="button"
            aria-label="移除"
            title="移除选中的摆件"
            disabled={!removable}
            onClick={e.remove}
          >
            <Trash2 />
            <span>移除</span>
          </button>
        </div>
        <button type="button" className="shelf-apply" onClick={() => e.close(true)}>
          <Check />
          完成
        </button>
      </div>
      <div className="shelf-list glass-scroll">
        {kinds.map((kind) => {
          const options = copies(kind);
          const id =
            options.find((k) => !draft[k]) ??
            (selected && options.includes(selected) ? selected : kind);
          const { name, w, h } = sizeOf(id);
          const Icon = icons[kind];
          const count = options.filter((k) => draft[k]).length;
          return (
            <button
              type="button"
              key={kind}
              aria-label={name}
              title={name + ' · ' + w + ' × ' + h + ' 格'}
              data-shelf={kind}
              aria-pressed={!!selected && kindOf(selected) === kind}
              onPointerDown={(event) => e.down(event, id, true)}
              onClick={(event) => {
                if (event.detail === 0) e.pick(id);
              }}
            >
              <Icon />
              <span>{name}</span>
              <small>
                {w} × {h}
              </small>
              {count > 0 && (
                <i aria-label={'已摆放 ' + count + ' 件'}>{options.length > 1 ? count : <Check />}</i>
              )}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="shelf-nudge" role="group" aria-label="逐格调整">
          <button type="button" aria-label="向左一格" onClick={() => e.nudge(-1, 0)}>
            <ArrowLeft />
          </button>
          <button type="button" aria-label="移近窗边一格" onClick={() => e.nudge(0, -1)}>
            <ArrowUp />
          </button>
          <button type="button" aria-label="移向自己一格" onClick={() => e.nudge(0, 1)}>
            <ArrowDown />
          </button>
          <button type="button" aria-label="向右一格" onClick={() => e.nudge(1, 0)}>
            <ArrowRight />
          </button>
          <button type="button" disabled={!e.preview || !!e.blocker} onClick={e.confirm}>
            <Check />
            放置
          </button>
        </div>
      )}
      <div className="shelf-footer">
        <span role="status">
          {e.notice ||
            (e.preview
              ? e.blocker
                ? '请移到空位'
                : '松手、点选位置或按回车放置'
              : selected
                ? sizeOf(selected).name + ' · 拖动或用方向键微调'
                : '拖动摆件，或点选后放到桌上')}
        </span>
        <div className="shelf-key">
          <span>空闲</span>
          <span>占用</span>
          <span>可放</span>
        </div>
      </div>
    </aside>
  );
}
