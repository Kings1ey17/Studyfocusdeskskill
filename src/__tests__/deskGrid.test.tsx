import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeskGrid, DeskShelf } from '../features/desk/DeskGrid';
import { useDeskEditor } from '../features/desk/useDeskEditor';
import { useWorkspaceStore as store } from '../store/useWorkspaceStore';
import { gridPoint, initialPlacement } from '../types/studio';

function Example() {
  const layout = store((s) => s.furniture.placement);
  const editor = useDeskEditor(layout);
  if (!editor.active) return <button onClick={editor.open}>布置</button>;
  return (
    <div {...editor.events}>
      <div ref={editor.stage} data-testid="stage">
        <DeskGrid editor={editor} />
      </div>
      <DeskShelf editor={editor} />
    </div>
  );
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}
const shape = (id: string) => document.querySelector('[data-footprint="' + id + '"]');
const layout = () => store.getState().furniture.placement;
function pointer(target: Element, type: string, col: number, row: number) {
  const point = gridPoint(col, row);
  const event = Object.assign(
    new MouseEvent(type, { bubbles: true, clientX: point.x * 1440 + 100, clientY: point.y * 900 + 75 }),
    { pointerId: 1, isPrimary: true, pointerType: 'mouse' }
  );
  fireEvent(target, event);
}

beforeEach(() => {
  store.getState().resetAllData();
  render(<Example />);
  click('布置');
  const stage = screen.getByTestId('stage');
  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 75, 1440, 900));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('desk editor', () => {
  it('previews valid, occupied and invalid states and rolls back collisions, edge drops and cancellation', () => {
    const phone = screen.getByRole('button', { name: '双时区手机' });
    const surface = screen.getByRole('group', { name: '桌面网格' });
    phone.setPointerCapture = surface.setPointerCapture = vi.fn();
    pointer(phone, 'pointerdown', 5, 0);
    pointer(phone, 'pointermove', 20, 5.5);
    expect(shape('phone')).toHaveAttribute('data-state', 'valid');
    pointer(phone, 'pointerup', 20, 5.5);
    expect(shape('phone')).toHaveAttribute('data-state', 'occupied');
    expect(layout().phone).toEqual(initialPlacement().phone);
    for (const row of [13, 23]) {
      pointer(surface, 'pointerdown', 20, 5.5);
      pointer(surface, 'pointermove', 20, row);
      expect(shape('phone')).toHaveAttribute('data-state', 'blocked');
      pointer(surface, 'pointerup', 20, row);
      expect(shape('phone')).toHaveAttribute('data-state', 'occupied');
    }
    pointer(surface, 'pointerdown', 20, 5.5);
    pointer(surface, 'pointermove', 30, 10.5);
    fireEvent.pointerCancel(surface);
    click('完成');
    expect(layout()).toEqual({ ...initialPlacement(), phone: { col: 17, row: 4 } });
  });

  it('allows keyboard-only editing, undo, redo, delete and discarding all changes', () => {
    click('笔记本');
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'Enter' });
    click('陶瓷杯');
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(shape('cup')).toHaveAttribute('data-state', 'occupied');
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(shape('cup')).toBeNull();
    click('撤销');
    expect(shape('cup')).not.toBeNull();
    click('重做');
    expect(shape('cup')).toBeNull();
    click('完成');
    expect(layout().laptop).toEqual({ col: 13, row: 8 });
    click('布置');
    click('笔记本');
    click('向右一格');
    click('放置');
    click('取消');
    expect(layout().laptop).toEqual({ col: 13, row: 8 });
  });
});
