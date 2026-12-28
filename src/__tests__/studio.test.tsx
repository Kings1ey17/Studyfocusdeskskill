import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inferLighting } from '../features/desk/studioLight';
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

  it('keeps the latest photo, camera and light together on out-of-order decode', async () => {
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
    const cut = vi.fn();
    const { container } = render(<StudioScene onViewReady={cut} />);
    const first = [...pending.values()];
    pending.clear();
    act(() => {
      store.getState().setWallpaper('nordic_snow');
      store.getState().setStudioView('side');
      store.getState().toggleStudioLamp();
    });
    await act(async () => pending.get('/wallpapers/nordic_snow.jpg')?.());
    expect(cut).not.toHaveBeenCalled();
    await act(async () => pending.get('/studio/side-nordic_snow-off.webp')?.());
    await act(async () => {
      first.forEach((resolve) => resolve());
    });
    expect(cut).toHaveBeenCalledExactlyOnceWith(true);
    expect(container.querySelector('.studio-room')).toHaveAttribute(
      'src',
      '/studio/side-nordic_snow-off.webp'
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
        studioView: 'front',
        studioLampOn: true,
        clockFace: 'digits',
        deskSurface: 'walnut',
        wallpaperId: 'kyoto_rain',
      },
      workspaces: [],
    });
  });

  it('keeps user preferences and timer when changing camera, layout and clock face', () => {
    const state = store.getState();
    state.startTimer();
    state.tickTimerSecond(7);
    const before = store.getState().timer;
    state.setDeskLayout('free');
    state.setDeskSurface('walnut');
    state.setDeskLayout('studio');
    state.setStudioView('side');
    state.toggleStudioLamp();
    state.toggleClockFace();
    expect(store.getState().timer).toEqual(before);
    const json = state.exportBackupJson();
    state.resetAllData();
    expect(state.importBackupJson(json).ok).toBe(true);
    expect(store.getState().furniture).toMatchObject({
      studioView: 'side',
      studioLampOn: false,
      clockFace: 'dials',
      deskSurface: 'walnut',
    });
  });

  it('uses six dials per numeral including hours, minutes and seconds', () => {
    const { container, rerender } = render(<DialClock time="25:00" />);
    expect(container.querySelectorAll('circle')).toHaveLength(26);
    rerender(<DialClock time="12:34:56" />);
    expect(container.querySelectorAll('circle')).toHaveLength(40);
  });
});

describe('focus sessions', () => {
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
