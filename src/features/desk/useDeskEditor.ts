import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  COLS,
  ROWS,
  byDepth,
  center,
  footprintAt,
  gridPoint,
  nearestFree,
  placementBlocker,
  placeItem,
  project,
  sizeOf,
  snap,
  type Placement,
  type ItemId,
  type Cell,
  type Point,
} from '../../types/studio';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

interface Gesture {
  pointer: number;
  id: ItemId;
  start: Point;
  offset: Point;
  shelf: boolean;
  placing: boolean;
  dragged: boolean;
}

interface Preview {
  id: ItemId;
  cell: Cell;
}

const directions: Record<string, number[]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const clamp = (value: number, max: number) => Math.max(-1, Math.min(max + 1, value));

export function useDeskEditor(layout: Placement) {
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [steps, setSteps] = useState<Placement[]>([]);
  const [index, setIndex] = useState(0);
  const draft = steps[index] ?? layout;
  const active = steps.length > 0;
  const save = useWorkspaceStore((s) => s.setPlacement);
  const [selected, select] = useState<ItemId>();
  const [carried, carry] = useState<ItemId>();
  const [preview, show] = useState<Preview>();
  const [notice, report] = useState('');
  const blocker = preview && placementBlocker(draft, preview.id, preview.cell);
  const scene = preview ? { ...draft, [preview.id]: preview.cell } : draft;

  function clear(next?: ItemId) {
    gesture.current = null;
    carry(undefined);
    select(next);
    show(undefined);
    report('');
  }
  function open() {
    clear();
    setSteps([layout]);
    setIndex(0);
  }
  function close(commit: boolean) {
    if (commit && preview && blocker) {
      report(
        blocker === 'edge' ? '超出桌面，请调整位置' : '与' + sizeOf(blocker).name + '重叠，请调整位置'
      );
      return;
    }
    if (commit) save(preview ? scene : draft);
    clear();
    setSteps([]);
    setIndex(0);
  }
  function change(next: Placement) {
    if (next === draft) return;
    const history = [...steps.slice(0, index + 1), next].slice(-80);
    setSteps(history);
    setIndex(history.length - 1);
  }
  function step(delta: number) {
    clear();
    setIndex(Math.max(0, Math.min(steps.length - 1, index + delta)));
  }
  function remove() {
    if (!selected || selected === 'laptop' || !draft[selected]) return;
    const next = { ...draft };
    delete next[selected];
    change(next);
    clear();
  }
  function pick(id: ItemId) {
    if (carried === id) {
      clear();
      return;
    }
    clear(id);
    carry(id);
    const cell = draft[id] ?? nearestFree(draft, id, snap(id, gridPoint(COLS / 2, ROWS / 2)));
    if (cell) show({ id, cell });
    else report('空间不足，请先移开其他物品');
  }
  function drop({ id, cell }: Preview) {
    const reason = placementBlocker(draft, id, cell);
    clear(draft[id] || !reason ? id : undefined);
    if (reason) {
      report(reason === 'edge' ? '超出桌面，未放置' : '与' + sizeOf(reason).name + '重叠，未放置');
      return;
    }
    change(placeItem(draft, id, cell));
  }
  function nudge(dx: number, dy: number) {
    if (!selected) return;
    const current = preview?.cell ?? draft[selected];
    if (!current) return;
    const { w, h } = sizeOf(selected);
    const cell = { col: clamp(current.col + dx, COLS - w), row: clamp(current.row + dy, ROWS - h) };
    report('');
    show({ id: selected, cell });
  }
  function position(e: PointerEvent) {
    const box = stage.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  }
  function candidate(e: PointerEvent, id: ItemId, offset = { x: 0, y: 0 }): Preview {
    const p = position(e);
    const cell = snap(id, { x: p.x + offset.x, y: p.y + offset.y });
    const { w, h } = sizeOf(id);
    return { id, cell: { col: clamp(cell.col, COLS - w), row: clamp(cell.row, ROWS - h) } };
  }
  function down(e: PointerEvent, id?: ItemId, shelf = false) {
    if (e.button !== 0 || !e.isPrimary || gesture.current) return;
    const placing = !shelf && !!carried;
    const p = position(e);
    const target = placing ? carried : shelf ? id : (footprintAt(draft, p) ?? id);
    if (!target) {
      clear();
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointers that cannot be captured.
    }
    const anchor = !shelf && !placing && draft[target];
    const base = anchor ? project(center(target, anchor)) : p;
    gesture.current = {
      pointer: e.pointerId,
      id: target,
      shelf,
      placing,
      dragged: false,
      start: { x: e.clientX, y: e.clientY },
      offset: { x: base.x - p.x, y: base.y - p.y },
    };
    report('');
    select(target);
    if (placing) show(candidate(e, target));
    else show(undefined);
  }
  function move(e: PointerEvent) {
    const drag = gesture.current;
    if (!drag) {
      if (carried && e.pointerType === 'mouse' && (e.target as Element).closest('.grid-surface')) {
        if (position(e).y < gridPoint(0, 0).y) return;
        const next = candidate(e, carried);
        if (preview?.cell.row !== next.cell.row || preview?.cell.col !== next.cell.col) show(next);
      }
      return;
    }
    if (e.pointerId !== drag.pointer) return;
    if (!drag.dragged && Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) < 4) return;
    drag.dragged = true;
    const next = candidate(e, drag.id, drag.offset);
    if (
      preview?.id !== next.id ||
      preview.cell.row !== next.cell.row ||
      preview.cell.col !== next.cell.col
    )
      show(next);
  }
  function up(e: PointerEvent) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    gesture.current = null;
    if (drag.dragged || drag.placing) {
      const target = preview && preview.id === drag.id ? preview : candidate(e, drag.id, drag.offset);
      drop(target);
    } else if (drag.shelf) {
      pick(drag.id);
    } else {
      clear(drag.id);
    }
  }

  // Keep latest handlers in a ref so window listeners bind once per arrange session.
  const handlersRef = useRef({ carried, preview, selected, clear, close, step, remove, drop, nudge });
  handlersRef.current = { carried, preview, selected, clear, close, step, remove, drop, nudge };

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing) return;
      const h = handlersRef.current;
      const dir = directions[e.key];
      if (e.key === 'Escape') {
        if (gesture.current || h.carried || h.preview || h.selected) h.clear();
        else h.close(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') h.step(e.shiftKey ? 1 : -1);
      else if ((e.key === 'Backspace' || e.key === 'Delete') && h.selected) h.remove();
      else if (e.key === 'Enter' && h.preview) h.drop(h.preview);
      else if (dir && h.selected) h.nudge(dir[0], dir[1]);
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
    const cancel = () => handlersRef.current.clear();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', cancel);
    };
  }, [active]);

  return {
    stage,
    active,
    draft,
    scene,
    order: byDepth(draft),
    selected,
    carried,
    preview,
    notice,
    blocker,
    open,
    close,
    down,
    pick,
    remove,
    clear,
    step,
    nudge,
    confirm: () => preview && drop(preview),
    canUndo: index > 0,
    canRedo: index + 1 < steps.length,
    events: active ? { onPointerMove: move, onPointerUp: up, onPointerCancel: () => clear() } : {},
  };
}
export type DeskEditor = ReturnType<typeof useDeskEditor>;
