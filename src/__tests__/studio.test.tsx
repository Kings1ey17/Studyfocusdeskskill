import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  byDepth,
  footprintAt,
  initialPlacement,
  ids,
  onDesk,
  snap,
  center,
  project,
  sizeOf,
  placementBlocker,
  placeItem,
  validPlacement,
} from '../types/studio';
import { inferLighting } from '../features/desk/studioLight';
import { StudioItems } from '../features/desk/StudioItems';
import { StudioScene } from '../features/desk/StudioScene';
import { DialClock } from '../features/focus/DialClock';
import { launchWorkspace } from '../features/glassboard/launchWorkspace';
import { GlassBoardModal } from '../features/glassboard/GlassBoardModal';
import { useWorkspaceStore as store } from '../store/useWorkspaceStore';
import { desktopBridge } from '../platform/desktopBridge';

beforeEach(() => {
  store.getState().resetAllData();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('studio composition', () => {
  it.each([
    [162, 138, 124, 'alpine_morning'],
    [102, 130, 94, 'kyoto_rain'],
    [221, 155, 91, 'coastal_sunset'],
    [66, 79, 123, 'nordic_snow'],
    [223, 215, 221, 'sakura_lake'],
  ] as const)('matches a sampled upload (%i,%i,%i)', (r, g, b, preset) => {
    const sample = new Uint8ClampedArray([r, g, b, 255, 0, 0, 0, 0]);
    expect(inferLighting(sample)).toBe(preset);
  });

  it('keeps the latest photo, accessories and light together on out-of-order decode', async () => {
    const pending = new Map<string, () => void>();
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        decode() {
          return new Promise<void>((resolve) => pending.set(this.src, resolve));
        }
      }
    );
    const { container } = render(
      <StudioScene>
        {(light) => (
          <StudioItems
            layout={{ ...initialPlacement(), lamp: { col: 5, row: 4 } }}
            lighting={light}
            editing={false}
            zoom={false}
            monitor={null}
            controls={null}
            phoneOn
            togglePhone={() => {}}
          />
        )}
      </StudioScene>
    );
    const first = [...pending.values()];
    pending.clear();
    act(() => {
      store.getState().setWallpaper('nordic_snow');
      store.getState().toggleStudioLamp();
    });
    await act(async () => {
      for (const [src, resolve] of pending)
        if (!src.endsWith('rearLeft-lampOff-nordic_snow.webp')) resolve();
    });
    expect(container.querySelector('.studio-room')).toBeNull();
    await act(async () => pending.get('/studio/rearLeft-lampOff-nordic_snow.webp')?.());
    await act(async () => {
      first.forEach((resolve) => resolve());
    });
    expect(container.querySelector('.prop-sprite')).toHaveAttribute(
      'src',
      '/studio/rearLeft-lampOff-nordic_snow.webp'
    );
    expect(container.querySelector('.studio-room')).toHaveAttribute(
      'src',
      '/studio/room-nordic_snow.webp'
    );
    expect(container.querySelector('.studio-photo')).toHaveAttribute(
      'src',
      '/wallpapers/nordic_snow.jpg'
    );
  });

  it('migrates v3 furniture and respects intentionally empty workspaces', () => {
    const migrate = store.persist.getOptions().migrate!;
    const state = migrate(
      {
        furniture: { deskSurface: 'walnut', wallpaperId: 'kyoto_rain' },
        workspaces: [],
      },
      3
    );
    expect(state).toMatchObject({
      furniture: {
        layout: 'studio',
        placement: initialPlacement(),
        studioLampOn: true,
        clockFace: 'digits',
        deskSurface: 'walnut',
        wallpaperId: 'kyoto_rain',
      },
      workspaces: [],
    });
  });

  it('retires the side camera but keeps the previous saved free layout and wallpaper', () => {
    const migrated = store.persist.getOptions().migrate!(
      { furniture: { layout: 'free', wallpaperId: 'nordic_snow', studioView: 'side' } },
      4
    );
    expect(migrated).toMatchObject({
      furniture: { layout: 'free', wallpaperId: 'nordic_snow', placement: initialPlacement() },
    });
    expect(migrated).not.toHaveProperty('furniture.studioView');
  });

  it('keeps user preferences and timer when changing objects, layout and clock face', () => {
    const state = store.getState();
    state.startTimer();
    state.tickTimerSecond(7);
    const before = store.getState().timer;
    state.setDeskLayout('free');
    state.setDeskSurface('walnut');
    state.setDeskLayout('studio');
    state.setPlacement({
      ...initialPlacement(),
      lamp: { col: 26, row: 1 },
      phone: { col: 7, row: 13 },
    });
    state.toggleStudioLamp();
    state.toggleClockFace();
    expect(store.getState().timer).toEqual(before);
    const json = state.exportBackupJson();
    state.resetAllData();
    expect(state.importBackupJson(json).ok).toBe(true);
    expect(store.getState().furniture).toMatchObject({
      placement: { ...initialPlacement(), lamp: { col: 26, row: 1 }, phone: { col: 7, row: 13 } },
      studioLampOn: false,
      clockFace: 'dials',
      deskSurface: 'walnut',
    });
  });

  it('migrates v5 positions once and preserves distinct speakers', () => {
    const legacy = {
      rearRight: 'lamp',
      frontLeft: 'speaker',
      rearLeft: 'speaker',
      frontRight: 'phone',
      center: 'keyboard',
    };
    const state = store.persist.getOptions().migrate!({ furniture: { placement: legacy } }, 5);
    const layout = validPlacement(legacy);
    expect(state).toMatchObject({ furniture: { placement: layout } });
    expect(Object.keys(layout).sort()).toEqual([
      'keyboard',
      'lamp',
      'laptop',
      'phone',
      'speaker',
      'speaker2',
    ]);
    expect(validPlacement(layout)).toEqual(layout);
    for (const id of byDepth(layout)) expect(placementBlocker(layout, id, layout[id]!)).toBeUndefined();
  });

  it('snaps every visible footprint back to its own top left across the perspective plane', () => {
    for (const id of ids) {
      const { w, h } = sizeOf(id);
      let count = 0;
      for (let col = 0; col < 40; col++)
        for (let row = 0; row < 22; row++) {
          if (!onDesk({ col, row }, w, h)) continue;
          count++;
          expect(snap(id, project(center(id, { col, row })))).toEqual({ col, row });
        }
      expect(count).toBeGreaterThan(100);
    }
  });
  it('allows contact along a shared edge, blocks a single shared cell and keeps invalid drops atomic', () => {
    const start = initialPlacement();
    const added = placeItem(start, 'phone', { col: 7, row: 10 });
    expect(added.phone).toEqual({ col: 7, row: 10 });
    expect(placementBlocker(added, 'phone', { col: 8, row: 10 })).toBe('laptop');
    expect(placeItem(added, 'phone', { col: 8, row: 10 })).toBe(added);
    expect(placementBlocker(added, 'phone', { col: 7, row: 11 })).toBeUndefined();
    expect(placementBlocker(added, 'cup', { col: 0, row: 19 })).toBe('edge');
    expect(
      validPlacement({
        ...added,
        keyboard: { col: 3, row: -1 },
        cup: { col: 2.5, row: 1 },
        mouse: added.phone,
      })
    ).toEqual(added);
  });
  it('changes the stacking order when a laptop crosses a speaker', () => {
    const layout = placeItem(initialPlacement(), 'speaker', { col: 10, row: 5 });
    expect(byDepth(layout)).toEqual(['speaker', 'laptop']);
    expect(byDepth(placeItem(layout, 'laptop', { col: 15, row: 0 }))).toEqual(['laptop', 'speaker']);
  });

  it('selects an occluded accessory from its red cells and keeps the front controls separate', () => {
    const cell = { col: 17, row: 4 };
    const layout = placeItem(initialPlacement(), 'phone', cell);
    expect(byDepth(layout)).toEqual(['phone', 'laptop']);
    expect(footprintAt(layout, project(center('phone', cell)))).toBe('phone');
    expect(footprintAt(layout, project(center('laptop', layout.laptop)))).toBe('laptop');
    expect(footprintAt(layout, { x: 0.5, y: 0.2 })).toBeUndefined();
  });

  it('uses six dials per numeral including hours, minutes and seconds', () => {
    const { container, rerender } = render(<DialClock time="25:00" />);
    expect(container.querySelectorAll('circle')).toHaveLength(26);
    rerender(<DialClock time="12:34:56" />);
    expect(container.querySelectorAll('circle')).toHaveLength(40);
  });
});

describe('focus sessions', () => {
  it('defaults to the clock and pauses only on switching back, even with a custom duration', () => {
    const state = store.getState();
    expect(state.studioFocus).toBe(false);
    expect(state.furniture.placement).toEqual(initialPlacement());
    state.setCountdownMinutes(37);
    state.setCountdownMinutes(0);
    state.startTimer();
    state.toggleNotebook();
    state.tickTimerSecond(40);
    state.setCountdownMinutes(55);
    expect(store.getState()).toMatchObject({
      studioFocus: true,
      notebookAwake: false,
      timer: { remainingSeconds: 2180, isRunning: true },
    });
    state.setStudioFocus(false);
    expect(store.getState()).toMatchObject({
      studioFocus: false,
      notebookAwake: true,
      timer: { remainingSeconds: 2180, isRunning: false },
    });
    state.setStudioFocus(true);
    expect(store.getState().timer.remainingSeconds).toBe(2180);
    state.resetTimer();
    expect(store.getState().timer.remainingSeconds).toBe(2220);
  });

  it('catches up after sleep without completing an unstarted break', () => {
    const state = store.getState();
    state.startTimer();
    state.tickTimerSecond(65);
    expect(store.getState().timer.remainingSeconds).toBe(state.timer.totalPhaseSeconds - 65);
    expect(state.tickTimerSecond(3600).completedPhase).toBe('focus');
    expect(state.tickTimerSecond(3600)).toEqual({});
    expect(store.getState().timer).toMatchObject({ phase: 'shortBreak', isRunning: false });
    expect(store.getState().focusLogs).toHaveLength(1);
  });

  it('accounts for elapsed stopwatch seconds and unbinds completed tasks', () => {
    const state = store.getState();
    const id = state.addTask({ title: '数学练习' });
    state.bindTaskToTimer(id);
    state.setTimerMode('stopwatch');
    state.startTimer();
    state.tickTimerSecond(120);
    state.toggleTaskComplete(id);
    expect(store.getState().timer).toMatchObject({ elapsedSeconds: 120, activeTaskId: null });
  });
});

describe('GlassBoard', () => {
  it('searches workspaces and opens one by keyboard without launching blocked apps', async () => {
    const open = vi.spyOn(desktopBridge, 'openExternalUrl').mockResolvedValue(undefined);
    const folder = vi
      .spyOn(desktopBridge, 'openLocalPath')
      .mockResolvedValue({ ok: true, simulated: true });
    store.getState().setGlassBoardOpen(true);
    render(<GlassBoardModal />);
    const search = screen.getByRole('textbox', { name: '搜索应用、文件夹或工作区' });
    fireEvent.change(search, { target: { value: '论文研读' } });
    expect(screen.getByRole('button', { name: '启动 论文研读工作区' })).toBeVisible();
    expect(screen.queryByText('工程开发工作区')).toBeNull();
    fireEvent.keyDown(search, { key: 'Enter', isComposing: true });
    expect(open).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(search, { key: 'Enter' });
    });
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(expect.stringContaining('gemini'));
    expect(folder).toHaveBeenCalledTimes(1);
    expect(store.getState().toasts.at(-1)?.message).toContain('跳过 Google');
  });

  it('deduplicates local launches, reports failures, keeps a paused timer', async () => {
    const launch = vi
      .spyOn(desktopBridge, 'launchLocalApp')
      .mockResolvedValue({ ok: true, simulated: true });
    vi.spyOn(desktopBridge, 'openLocalPath').mockRejectedValue(new Error('not found'));
    const state = store.getState();
    store.setState({
      connectors: [{ ...state.connectors[0], kind: 'app', id: 'local', target: 'Code' }],
    });
    state.startTimer();
    state.tickTimerSecond(10);
    state.pauseTimer();
    const before = store.getState().timer;
    const result = await launchWorkspace({ ...state.workspaces[0], connectorIds: ['local', 'local'] });
    expect(launch).toHaveBeenCalledTimes(1);
    expect(result.warning).toBe(true);
    expect(result.message).toContain('1 项仅桌面端可用');
    expect(result.message).toContain('1 项打开失败');
    expect(store.getState().timer).toEqual(before);
  });
});
