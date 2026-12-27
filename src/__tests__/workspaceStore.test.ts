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

  it('enforces Apple-style Focus Mode app whitelist blocking', () => {
    const store = useWorkspaceStore.getState();
    const google = store.connectors.find((c) => c.id === 'google')!;
    const gemini = store.connectors.find((c) => c.id === 'gemini')!;

    // Standard study allows all connectors
    expect(store.checkConnectorAccess(google).allowed).toBe(true);

    // Deep Focus blocks non-whitelisted Google, allows whitelisted Gemini
    store.setActiveFocusMode('deep-focus');
    expect(useWorkspaceStore.getState().checkConnectorAccess(google).allowed).toBe(false);
    expect(useWorkspaceStore.getState().checkConnectorAccess(gemini).allowed).toBe(true);
  });

  it('triggers hydration reminder after interval and resets on drinkWater()', () => {
    const now = 1_700_000_000_000;
    useWorkspaceStore.setState((s) => ({
      hydration: { ...s.hydration, enabled: true, intervalMinutes: 30, lastDrinkAt: now, reminderDue: false, todayCups: 2 },
    }));

    // Not due yet at +10 min
    useWorkspaceStore.getState().tickHydrationCheck(now + 10 * 60 * 1000);
    expect(useWorkspaceStore.getState().hydration.reminderDue).toBe(false);

    // Due at +31 min
    useWorkspaceStore.getState().tickHydrationCheck(now + 31 * 60 * 1000);
    expect(useWorkspaceStore.getState().hydration.reminderDue).toBe(true);

    // Sip clears reminder and increments count
    useWorkspaceStore.getState().drinkWater(now + 32 * 60 * 1000);
    const after = useWorkspaceStore.getState().hydration;
    expect(after.reminderDue).toBe(false);
    expect(after.todayCups).toBe(3);
  });

  it('filters Apple Reminders smart lists correctly', () => {
    const today = toDateKey(new Date());
    const tasks = useWorkspaceStore.getState().tasks;

    const todayList = filterTasksBySmartList(tasks, 'today', today);
    const flaggedList = filterTasksBySmartList(tasks, 'flagged', today);
    const completedList = filterTasksBySmartList(tasks, 'completed', today);

    expect(todayList.every((t) => !t.completed && t.dueDate === today)).toBe(true);
    expect(flaggedList.every((t) => !t.completed && t.flagged)).toBe(true);
    expect(completedList.length).toBeGreaterThanOrEqual(1);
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
