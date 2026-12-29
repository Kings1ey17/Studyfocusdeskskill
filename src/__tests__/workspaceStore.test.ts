import { beforeEach, describe, expect, it } from 'vitest';
import { filterTasksBySmartList, useWorkspaceStore } from '../store/useWorkspaceStore';
import { validateCustomExtensionManifest } from '../extensions/registry';
import { formatClockParts, formatDurationMMSS, toDateKey } from '../lib/dateUtils';

describe('Studyfocusdeskskill workspace store', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetAllData();
  });

  it('formats Pomodoro durations and timezone world clocks accurately', () => {
    expect(formatDurationMMSS(1500)).toBe('25:00');
    expect(formatDurationMMSS(65)).toBe('01:05');
    expect(formatDurationMMSS(-5)).toBe('00:00');

    const fixed = new Date('2026-06-15T12:00:00Z');
    const bj = formatClockParts(fixed, 'Asia/Shanghai', true);
    const tokyo = formatClockParts(fixed, 'Asia/Tokyo', true);
    expect(bj.hours).toBe('20');
    expect(tokyo.hours).toBe('21');
  });

  it('starts clean with zero demo pollution and supports explicit opt-in demo logs', () => {
    const store = useWorkspaceStore.getState();
    expect(store.focusLogs).toEqual([]);
    expect(store.hydration.todayCups).toBe(0);
    expect(store.tasks.every((t) => !t.completed)).toBe(true);
    expect(store.furniture.studioLampOn).toBe(true);
    expect(store.furniture.studioCandleOn).toBe(true);
    expect(store.furniture.phoneOn).toBe(true);
    expect(store.furniture.clockFace).toBe('digits');

    store.loadDemoFocusLogs();
    expect(useWorkspaceStore.getState().focusLogs.length).toBeGreaterThan(0);
    expect(useWorkspaceStore.getState().focusLogs.every((l) => l.isDemo)).toBe(true);

    // Add a real focus log and confirm exportBackupJson excludes demo logs
    useWorkspaceStore.setState((s) => ({
      focusLogs: [
        ...s.focusLogs,
        {
          id: 'real-1',
          date: toDateKey(new Date()),
          durationMinutes: 25,
          focusModeId: 'standard-study',
          completedAt: new Date().toISOString(),
        },
      ],
    }));

    const exported = JSON.parse(useWorkspaceStore.getState().exportBackupJson()) as {
      focusLogs: Array<{ id: string; isDemo?: boolean }>;
    };
    expect(exported.focusLogs.map((l) => l.id)).toEqual(['real-1']);

    useWorkspaceStore.getState().clearDemoFocusLogs();
    expect(useWorkspaceStore.getState().focusLogs.map((l) => l.id)).toEqual(['real-1']);
  });

  it('completes a focus phase, increments round, and logs session', () => {
    const store = useWorkspaceStore.getState();
    const initialLogs = store.focusLogs.length;
    useWorkspaceStore.setState((s) => ({
      timer: { ...s.timer, remainingSeconds: 1, totalPhaseSeconds: 1500, isRunning: true },
    }));

    const result = useWorkspaceStore.getState().tickTimerSecond();
    const next = useWorkspaceStore.getState();

    expect(result.completedPhase).toBe('focus');
    expect(result.focusCompletedMinutes).toBe(25);
    expect(next.timer.phase).toBe('shortBreak');
    expect(next.timer.completedRounds).toBe(1);
    expect(next.timer.isRunning).toBe(false);
    expect(next.focusLogs.length).toBe(initialLogs + 1);
  });

  it('does NOT reset timer or mutate sidebarCollapsed when re-selecting the active focus mode or starting timer', () => {
    useWorkspaceStore.setState((s) => ({
      sidebarCollapsed: false,
      timer: {
        ...s.timer,
        activeFocusModeId: 'standard-study',
        remainingSeconds: 742,
        totalPhaseSeconds: 1500,
        isRunning: true,
      },
    }));

    useWorkspaceStore.getState().setActiveFocusMode('standard-study');
    let next = useWorkspaceStore.getState();
    expect(next.timer.remainingSeconds).toBe(742);
    expect(next.timer.isRunning).toBe(true);
    expect(next.sidebarCollapsed).toBe(false);

    // Switching to deep-focus updates mode but keeps sidebarCollapsed unchanged
    useWorkspaceStore.getState().setActiveFocusMode('deep-focus');
    useWorkspaceStore.getState().startTimer();
    next = useWorkspaceStore.getState();
    expect(next.timer.activeFocusModeId).toBe('deep-focus');
    expect(next.timer.isRunning).toBe(true);
    expect(next.sidebarCollapsed).toBe(false);
  });

  it('enforces Apple-style Focus Mode app whitelist blocking', () => {
    const store = useWorkspaceStore.getState();
    const google = store.connectors.find((c) => c.id === 'google')!;
    const gemini = store.connectors.find((c) => c.id === 'gemini')!;

    expect(store.checkConnectorAccess(google).allowed).toBe(true);

    store.setActiveFocusMode('deep-focus');
    expect(useWorkspaceStore.getState().checkConnectorAccess(google).allowed).toBe(false);
    expect(useWorkspaceStore.getState().checkConnectorAccess(gemini).allowed).toBe(true);
  });

  it('supports Pen Box quick-note capture, GlassBoard workspaces, and desk mat switching', () => {
    const store = useWorkspaceStore.getState();
    store.quickAddPenBoxNote('测试灵感');
    const quickDoc = useWorkspaceStore.getState().notes.find((n) => n.id === 'note-quick');
    expect(quickDoc?.content).toContain('测试灵感');

    const wsId = store.addWorkspace({
      name: '算法冲刺',
      description: '刷题与复习',
      connectorIds: ['github'],
      folderIds: ['folder-main'],
    });
    expect(useWorkspaceStore.getState().workspaces.some((w) => w.id === wsId)).toBe(true);
    store.deleteWorkspace(wsId);
    expect(useWorkspaceStore.getState().workspaces.some((w) => w.id === wsId)).toBe(false);

    store.togglePhoneDisplay();
    expect(useWorkspaceStore.getState().furniture.phoneOn).toBe(false);
    store.toggleStudioCandle();
    expect(useWorkspaceStore.getState().furniture.studioCandleOn).toBe(false);
  });

  it('triggers hydration reminder after interval and resets on drinkWater()', () => {
    const now = 1_700_000_000_000;
    useWorkspaceStore.setState((s) => ({
      hydration: { ...s.hydration, enabled: true, intervalMinutes: 30, lastDrinkAt: now, reminderDue: false, todayCups: 2 },
    }));

    useWorkspaceStore.getState().tickHydrationCheck(now + 10 * 60 * 1000);
    expect(useWorkspaceStore.getState().hydration.reminderDue).toBe(false);

    useWorkspaceStore.getState().tickHydrationCheck(now + 31 * 60 * 1000);
    expect(useWorkspaceStore.getState().hydration.reminderDue).toBe(true);

    useWorkspaceStore.getState().drinkWater(now + 32 * 60 * 1000);
    const after = useWorkspaceStore.getState().hydration;
    expect(after.reminderDue).toBe(false);
    expect(after.todayCups).toBe(3);
  });

  it('filters Apple Reminders smart lists correctly', () => {
    const today = toDateKey(new Date());
    // Complete one starter task explicitly since clean default has zero pre-completed tasks
    useWorkspaceStore.getState().toggleTaskComplete('task-2');
    const tasks = useWorkspaceStore.getState().tasks;

    const todayList = filterTasksBySmartList(tasks, 'today', today);
    const flaggedList = filterTasksBySmartList(tasks, 'flagged', today);
    const completedList = filterTasksBySmartList(tasks, 'completed', today);

    expect(todayList.every((t) => !t.completed && t.dueDate === today)).toBe(true);
    expect(flaggedList.every((t) => !t.completed && t.flagged)).toBe(true);
    expect(completedList.length).toBe(1);
    expect(completedList.every((t) => t.completed)).toBe(true);
  });

  it('validates custom extension manifests and rejects conflicts', () => {
    const valid = validateCustomExtensionManifest(
      JSON.stringify({
        id: 'anki-quick-link',
        nameZh: 'Anki 闪卡',
        nameEn: 'Anki Flashcards',
        descriptionZh: '快速打开 Anki 记忆卡片',
        slots: ['sidebar'],
        quickActionUrl: 'https://apps.ankiweb.net',
      })
    );
    expect(valid.valid).toBe(true);
    expect(valid.manifest?.category).toBe('custom');

    const conflict = validateCustomExtensionManifest(
      JSON.stringify({ id: 'world-clocks', nameZh: 'Duplicate' })
    );
    expect(conflict.valid).toBe(false);

    const badJson = validateCustomExtensionManifest('{invalid');
    expect(badJson.valid).toBe(false);
  });

  it('toggles extensions cleanly and resets route if active extension disabled', () => {
    const store = useWorkspaceStore.getState();
    store.setActiveRoute('analytics');
    store.setExtensionEnabled('focus-analytics', false);
    expect(useWorkspaceStore.getState().enabledExtensions['focus-analytics']).toBe(false);
    expect(useWorkspaceStore.getState().activeRoute).toBe('home');
  });
});
