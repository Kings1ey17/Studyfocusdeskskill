import { initialPlacement, validPlacement, type Placement } from '../types/studio';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppConnector,
  AppSettings,
  ComputerStyle,
  CupStyle,
  DeskDecorItem,
  DeskMatStyle,
  DeskSurfaceStyle,
  ExtensionId,
  ExtensionManifest,
  FocusModeProfile,
  FocusSessionLog,
  FurnitureConfig,
  GlassBoardWorkspace,
  HydrationState,
  NavRoute,
  PenBoxDrawingDoc,
  PenBoxMindMapDoc,
  PenBoxNoteDoc,
  PenBoxStyle,
  ReminderList,
  ReminderTask,
  SmartListId,
  SoundChannelId,
  SoundscapeState,
  StudyFolder,
  TimerMode,
  TimerPhase,
  TimerState,
  ToastKind,
  ToastMessage,
  WallpaperId,
  WindowFrameStyle,
  WorldClockConfig,
} from '../types/workspace';
import { OFFICIAL_EXTENSIONS } from '../extensions/registry';
import { addDaysKey, makeId, toDateKey } from '../lib/dateUtils';

const todayKey = () => toDateKey(new Date());

function createDefaultFocusModes(): FocusModeProfile[] {
  return [
    {
      id: 'deep-focus',
      nameZh: '深度专注',
      descriptionZh: '仅放行核心 AI/检索工具，静音饮水提醒音效并柔和压暗窗景。',
      icon: 'brain',
      color: '#6b94e8',
      isBuiltIn: true,
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      roundsBeforeLongBreak: 3,
      allowedAppIds: ['gemini'],
      blockNonWhitelistedApps: true,
      hydrationAlertMode: 'visual-only',
      muteNotifications: true,
      immersiveHideSidebar: true,
      dimWindowAmount: 0.24,
      autoSoundPreset: 'rain',
    },
    {
      id: 'standard-study',
      nameZh: '常规学习',
      descriptionZh: '经典 25/5 番茄节奏，平衡高效专注与饮水护眼提醒。',
      icon: 'sparkles',
      color: '#d9913b',
      isBuiltIn: true,
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      roundsBeforeLongBreak: 4,
      allowedAppIds: ['google', 'chatgpt', 'gemini', 'github'],
      blockNonWhitelistedApps: false,
      hydrationAlertMode: 'full',
      muteNotifications: false,
      immersiveHideSidebar: false,
      dimWindowAmount: 0.08,
      autoSoundPreset: null,
    },
    {
      id: 'light-reading',
      nameZh: '轻度阅读',
      descriptionZh: '温和 40 分钟阅读节律，开放所有参考入口，保留柔光氛围。',
      icon: 'book',
      color: '#63a87d',
      isBuiltIn: true,
      focusMinutes: 40,
      shortBreakMinutes: 8,
      longBreakMinutes: 15,
      roundsBeforeLongBreak: 3,
      allowedAppIds: ['google', 'chatgpt', 'gemini', 'github'],
      blockNonWhitelistedApps: false,
      hydrationAlertMode: 'full',
      muteNotifications: true,
      immersiveHideSidebar: false,
      dimWindowAmount: 0.04,
      autoSoundPreset: 'wind',
    },
    {
      id: 'free-break',
      nameZh: '自由休息',
      descriptionZh: '放松片刻，补充水分、远眺窗外风景或整理桌面灵感。',
      icon: 'coffee',
      color: '#e08959',
      isBuiltIn: true,
      focusMinutes: 15,
      shortBreakMinutes: 5,
      longBreakMinutes: 10,
      roundsBeforeLongBreak: 4,
      allowedAppIds: ['google', 'chatgpt', 'gemini', 'github'],
      blockNonWhitelistedApps: false,
      hydrationAlertMode: 'full',
      muteNotifications: false,
      immersiveHideSidebar: false,
      dimWindowAmount: 0,
      autoSoundPreset: 'cafe',
    },
  ];
}

function createDefaultDecor(): DeskDecorItem[] {
  return [
    { id: 'decor-lamp', type: 'lamp', enabled: true, slot: 0, active: true },
    { id: 'decor-plant', type: 'plant', enabled: true, slot: 1 },
    { id: 'decor-books', type: 'books', enabled: true, slot: 2 },
    { id: 'decor-vinyl', type: 'vinyl', enabled: true, slot: 3, active: false },
    { id: 'decor-cat', type: 'cat', enabled: false, slot: 4 },
    { id: 'decor-candle', type: 'candle', enabled: false, slot: 5, active: true },
  ];
}

function createDefaultFurniture(): FurnitureConfig {
  return {
    layout: 'studio',
    studioLampOn: true,
    placement: initialPlacement(),
    clockFace: 'digits',
    wallpaperId: 'alpine_morning',
    customWallpaperDataUrl: null,
    windowFrame: 'modern-black',
    deskSurface: 'matte-charcoal',
    deskMatStyle: 'wool-felt',
    computerStyle: 'studio-display',
    cupStyle: 'clear-glass',
    penBoxStyle: 'wood-drawer',
    decorItems: createDefaultDecor(),
  };
}

function restoreFurniture(input:Partial<FurnitureConfig> & {studioView?:unknown}) {
  const { studioView: _obsolete, ...settings } = input;
  return { ...settings, placement: validPlacement(settings.placement) };
}

function createDefaultWorldClocks(): WorldClockConfig[] {
  return [
    { id: 'wc-1', cityZh: '北京', timeZone: 'Asia/Shanghai', style: 'pill' },
    { id: 'wc-2', cityZh: '温哥华', timeZone: 'America/Vancouver', style: 'pill' },
    { id: 'wc-3', cityZh: '东京', timeZone: 'Asia/Tokyo', style: 'pill' },
  ];
}

function createDefaultConnectors(): AppConnector[] {
  return [
    {
      id: 'google',
      name: 'Google',
      kind: 'url',
      target: 'https://www.google.com',
      iconKey: 'google',
      accentColor: '#4285F4',
      category: 'search',
    },
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      kind: 'url',
      target: 'https://chatgpt.com',
      iconKey: 'chatgpt',
      accentColor: '#10a37f',
      category: 'ai',
    },
    {
      id: 'gemini',
      name: 'Gemini',
      kind: 'url',
      target: 'https://gemini.google.com',
      iconKey: 'gemini',
      accentColor: '#5b8def',
      category: 'ai',
    },
    {
      id: 'github',
      name: 'GitHub',
      kind: 'url',
      target: 'https://github.com',
      iconKey: 'github',
      accentColor: '#94a3b8',
      category: 'dev',
    },
  ];
}

function createDefaultStudyFolders(): StudyFolder[] {
  return [
    {
      id: 'folder-main',
      name: '学习资料库',
      path: '~/Documents/StudyVault',
      pinned: true,
    },
  ];
}

function createDefaultWorkspaces(): GlassBoardWorkspace[] {
  return [
    {
      id: 'ws-research',
      name: '论文研读工作区',
      description: '开启深度专注模式，并直达 Gemini、Google 与学习资料库。',
      connectorIds: ['gemini', 'google'],
      folderIds: ['folder-main'],
      focusModeId: 'deep-focus',
    },
    {
      id: 'ws-dev',
      name: '工程开发工作区',
      description: '切换常规学习节奏，联动 GitHub 与 ChatGPT 协同开发。',
      connectorIds: ['github', 'chatgpt'],
      folderIds: ['folder-main'],
      focusModeId: 'standard-study',
    },
  ];
}

function createDefaultReminderLists(): ReminderList[] {
  return [
    { id: 'list-study', nameZh: '日常学习', color: '#6b94e8', icon: 'book' },
    { id: 'list-research', nameZh: '论文与项目', color: '#63a87d', icon: 'flask' },
    { id: 'list-exam', nameZh: '考试冲刺', color: '#e08959', icon: 'graduation' },
  ];
}

function createDefaultTasks(): ReminderTask[] {
  const today = toDateKey(new Date());
  return [
    {
      id: 'task-1',
      title: '精读论文第 3 章并整理要点',
      notes: '点击桌面笔盒可随时快速记一笔灵感或打开思维导图。',
      listId: 'list-research',
      dueDate: today,
      dueTime: '14:30',
      flagged: true,
      priority: 'high',
      completed: false,
      completedAt: null,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      estimatedPomodoros: 3,
      completedPomodoros: 0,
    },
    {
      id: 'task-2',
      title: '复习线性代数特征值与 SVD 分解',
      notes: '完成核心推导练习，把易错步骤记入学习笔记。',
      listId: 'list-exam',
      dueDate: today,
      dueTime: '19:00',
      flagged: false,
      priority: 'medium',
      completed: false,
      completedAt: null,
      createdAt: new Date(Date.now() - 1800000).toISOString(),
      estimatedPomodoros: 2,
      completedPomodoros: 0,
    },
  ];
}

/** Explicit opt-in demo focus logs (never loaded automatically on clean launch). */
function createDemoFocusLogs(): FocusSessionLog[] {
  const logs: FocusSessionLog[] = [];
  const now = new Date();
  const modeIds = ['standard-study', 'deep-focus', 'light-reading'];
  for (let i = 34; i >= 0; i--) {
    const date = addDaysKey(now, -i);
    const seed = (i * 7 + 3) % 5;
    if (seed === 0 && i > 2) continue;
    const count = i === 0 ? 2 : (i % 3) + 1;
    for (let c = 0; c < count; c++) {
      const modeId = modeIds[(i + c) % modeIds.length];
      logs.push({
        id: `demo-${date}-${c}`,
        date,
        durationMinutes: modeId === 'deep-focus' ? 50 : modeId === 'light-reading' ? 40 : 25,
        focusModeId: modeId,
        taskId: c === 0 ? 'task-1' : null,
        completedAt: `${date}T${String(9 + c * 2).padStart(2, '0')}:30:00.000Z`,
        isDemo: true,
      });
    }
  }
  return logs;
}

function createDefaultMindMaps(): PenBoxMindMapDoc[] {
  return [
    {
      id: 'mm-1',
      title: '机器学习知识图谱',
      updatedAt: new Date().toISOString(),
      nodes: [
        {
          id: 'root',
          position: { x: 80, y: 180 },
          data: { label: '机器学习核心', color: '#d9913b', isRoot: true },
        },
        {
          id: 'n-1',
          position: { x: 340, y: 60 },
          data: { label: '监督学习', color: '#6b94e8' },
        },
        {
          id: 'n-2',
          position: { x: 340, y: 180 },
          data: { label: '无监督学习', color: '#63a87d' },
        },
        {
          id: 'n-3',
          position: { x: 340, y: 300 },
          data: { label: '表示与优化', color: '#e08959' },
        },
        {
          id: 'n-1a',
          position: { x: 600, y: 20 },
          data: { label: '线性回归 / 分类', color: '#6b94e8' },
        },
        {
          id: 'n-1b',
          position: { x: 600, y: 100 },
          data: { label: 'Transformer', color: '#6b94e8' },
        },
      ],
      edges: [
        { id: 'e-r-1', source: 'root', target: 'n-1' },
        { id: 'e-r-2', source: 'root', target: 'n-2' },
        { id: 'e-r-3', source: 'root', target: 'n-3' },
        { id: 'e-1-a', source: 'n-1', target: 'n-1a' },
        { id: 'e-1-b', source: 'n-1', target: 'n-1b' },
      ],
    },
  ];
}

function createDefaultDrawings(): PenBoxDrawingDoc[] {
  return [
    {
      id: 'draw-1',
      title: '架构草图板',
      updatedAt: new Date().toISOString(),
      elements: [],
      appState: {},
    },
  ];
}

function createDefaultNotes(): PenBoxNoteDoc[] {
  return [
    {
      id: 'note-quick',
      title: '桌面速记',
      tags: ['速记', '灵感'],
      updatedAt: new Date().toISOString(),
      content: `# 桌面速记\n\n点击首页书桌右侧的**笔盒**即可直接追加一条新想法到这里。\n`,
    },
  ];
}

function createDefaultHydration(): HydrationState {
  const now = Date.now();
  return {
    enabled: true,
    intervalMinutes: 45,
    dailyGoalCups: 8,
    todayCups: 0,
    todayDate: todayKey(),
    lastDrinkAt: now,
    reminderDue: false,
    soundEnabled: true,
    eyeCare202020Enabled: true,
    lastEyeBreakAt: now,
    eyeBreakDue: false,
  };
}

function createDefaultSoundscape(): SoundscapeState {
  return {
    masterMuted: false,
    channels: {
      rain: { enabled: false, volume: 0.45 },
      wind: { enabled: false, volume: 0.35 },
      fireplace: { enabled: false, volume: 0.40 },
      cafe: { enabled: false, volume: 0.30 },
    },
  };
}

function createDefaultSettings(): AppSettings {
  return {
    glassBlurStrength: 24,
    glassOpacity: 0.60,
    glassEdgeStrength: 1.0,
    liquidRefractionEnabled: true,
    reduceMotionOverride: false,
    soundEffectsEnabled: true,
    clock24Hour: true,
  };
}

function createDefaultEnabledExtensions(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const ext of OFFICIAL_EXTENSIONS) {
    map[ext.id] = ext.defaultEnabled;
  }
  return map;
}

function isLegacySeedLog(log: FocusSessionLog): boolean {
  return typeof log.id === 'string' && log.id.startsWith('seed-');
}

export interface WorkspaceState {
  // Navigation & UI overlays
  activeRoute: NavRoute;
  sidebarCollapsed: boolean;
  furnitureDrawerOpen: boolean;
  commandPaletteOpen: boolean;
  glassBoardOpen: boolean;
  mixerOpen: boolean;
  penBoxModalOpen: boolean;
  penBoxActiveTab: 'mindmap' | 'drawing' | 'notes';
  pendingGuardConnector: AppConnector | null;
  toasts: ToastMessage[];

  // Domain State
  furniture: FurnitureConfig;
  worldClocks: WorldClockConfig[];
  focusModes: FocusModeProfile[];
  timer: TimerState;
  reminderLists: ReminderList[];
  tasks: ReminderTask[];
  connectors: AppConnector[];
  workspaces: GlassBoardWorkspace[];
  studyFolders: StudyFolder[];
  hydration: HydrationState;
  soundscape: SoundscapeState;
  focusLogs: FocusSessionLog[];
  mindMaps: PenBoxMindMapDoc[];
  drawings: PenBoxDrawingDoc[];
  notes: PenBoxNoteDoc[];
  enabledExtensions: Record<string, boolean>;
  customExtensions: ExtensionManifest[];
  settings: AppSettings;

  // Navigation / Overlays
  setActiveRoute: (route: NavRoute) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setFurnitureDrawerOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setGlassBoardOpen: (open: boolean) => void;
  setMixerOpen: (open: boolean) => void;
  openPenBoxStudio: (tab?: 'mindmap' | 'drawing' | 'notes') => void;
  closePenBoxStudio: () => void;
  setPenBoxActiveTab: (tab: 'mindmap' | 'drawing' | 'notes') => void;
  setPendingGuardConnector: (connector: AppConnector | null) => void;
  pushToast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: string) => void;

  // Timer & Focus Modes
  tickTimerSecond: (seconds?: number) => { completedPhase?: TimerPhase; focusCompletedMinutes?: number };
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  skipTimerPhase: () => void;
  setTimerMode: (mode: TimerMode) => void;
  setTimerPhase: (phase: TimerPhase) => void;
  bindTaskToTimer: (taskId: string | null) => void;
  setActiveFocusMode: (modeId: string) => void;
  addFocusMode: (profile: Omit<FocusModeProfile, 'id' | 'isBuiltIn'>) => string;
  updateFocusMode: (id: string, patch: Partial<Omit<FocusModeProfile, 'id'>>) => void;
  deleteFocusMode: (id: string) => void;
  checkConnectorAccess: (connector: AppConnector) => { allowed: boolean; mode?: FocusModeProfile };

  // Furniture & Scenery
  setDeskLayout: (layout: FurnitureConfig['layout']) => void;
  toggleStudioLamp: () => void;
  studioFocus: boolean;
  notebookAwake: boolean;
  setStudioFocus: (focus: boolean) => void;
  toggleNotebook: () => void;
  setPlacement: (placement: Placement) => void;
  setCountdownMinutes: (minutes: number) => void;
  toggleClockFace: () => void;
  setWallpaper: (id: WallpaperId, customDataUrl?: string | null) => void;
  setWindowFrame: (frame: WindowFrameStyle) => void;
  setDeskSurface: (surface: DeskSurfaceStyle) => void;
  setDeskMatStyle: (mat: DeskMatStyle) => void;
  setComputerStyle: (style: ComputerStyle) => void;
  setCupStyle: (style: CupStyle) => void;
  setPenBoxStyle: (style: PenBoxStyle) => void;
  toggleDecorItem: (id: string) => void;
  toggleDecorActive: (id: string) => void;
  moveDecorItem: (id: string, direction: 'left' | 'right') => void;

  // World Clocks
  updateWorldClock: (id: string, patch: Partial<Omit<WorldClockConfig, 'id'>>) => void;

  // Hydration & Eye Care
  tickHydrationCheck: (nowMs?: number) => void;
  triggerHydrationReminderNow: () => void;
  drinkWater: (nowMs?: number) => void;
  triggerEyeBreakNow: () => void;
  resetEyeBreak: (nowMs?: number) => void;
  updateHydrationSettings: (patch: Partial<HydrationState>) => void;

  // Soundscape
  setSoundChannel: (channel: SoundChannelId, patch: { enabled?: boolean; volume?: number }) => void;
  toggleMasterMute: () => void;

  // Reminders & Lists
  addReminderList: (list: Omit<ReminderList, 'id'>) => string;
  deleteReminderList: (id: string) => void;
  addTask: (task: Partial<Omit<ReminderTask, 'id' | 'createdAt'>> & { title: string }) => string;
  updateTask: (id: string, patch: Partial<Omit<ReminderTask, 'id'>>) => void;
  toggleTaskComplete: (id: string) => void;
  toggleTaskFlag: (id: string) => void;
  deleteTask: (id: string) => void;

  // Connectors, GlassBoard Workspaces & Study Folders
  addConnector: (connector: Omit<AppConnector, 'id'>) => string;
  updateConnector: (id: string, patch: Partial<Omit<AppConnector, 'id'>>) => void;
  deleteConnector: (id: string) => void;
  addWorkspace: (ws: Omit<GlassBoardWorkspace, 'id'>) => string;
  deleteWorkspace: (id: string) => void;
  addStudyFolder: (folder: Omit<StudyFolder, 'id'>) => string;
  deleteStudyFolder: (id: string) => void;
  toggleStudyFolderPin: (id: string) => void;

  // Pen Box Documents & Quick Note
  upsertMindMap: (doc: PenBoxMindMapDoc) => void;
  deleteMindMap: (id: string) => void;
  upsertDrawing: (doc: PenBoxDrawingDoc) => void;
  deleteDrawing: (id: string) => void;
  upsertNote: (doc: PenBoxNoteDoc) => void;
  deleteNote: (id: string) => void;
  quickAddPenBoxNote: (text: string) => void;

  // Analytics Demo Data (Explicit Opt-In)
  loadDemoFocusLogs: () => void;
  clearDemoFocusLogs: () => void;

  // Extensions
  setExtensionEnabled: (id: ExtensionId, enabled: boolean) => void;
  installCustomExtension: (manifest: ExtensionManifest) => void;
  removeCustomExtension: (id: string) => void;

  // Settings & Data Backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

function getPhaseSeconds(mode: FocusModeProfile | undefined, phase: TimerPhase): number {
  const focus = mode?.focusMinutes ?? 25;
  const shortB = mode?.shortBreakMinutes ?? 5;
  const longB = mode?.longBreakMinutes ?? 15;
  if (phase === 'shortBreak') return shortB * 60;
  if (phase === 'longBreak') return longB * 60;
  return focus * 60;
}

const initialModes = createDefaultFocusModes();
const initialMode = initialModes[1]; // standard-study

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      activeRoute: 'home',
      sidebarCollapsed: false,
      furnitureDrawerOpen: false,
      commandPaletteOpen: false,
      glassBoardOpen: false,
      mixerOpen: false,
      penBoxModalOpen: false,
      penBoxActiveTab: 'mindmap',
      pendingGuardConnector: null,
      toasts: [],

      furniture: createDefaultFurniture(),
      worldClocks: createDefaultWorldClocks(),
      focusModes: initialModes,
      timer: {
        mode: 'pomodoro',
        phase: 'focus',
        remainingSeconds: initialMode.focusMinutes * 60,
        totalPhaseSeconds: initialMode.focusMinutes * 60,
        elapsedSeconds: 0,
        isRunning: false,
        completedRounds: 0,
        activeTaskId: 'task-1',
        activeFocusModeId: initialMode.id,
      },
      reminderLists: createDefaultReminderLists(),
      tasks: createDefaultTasks(),
      connectors: createDefaultConnectors(),
      workspaces: createDefaultWorkspaces(),
      studyFolders: createDefaultStudyFolders(),
      hydration: createDefaultHydration(),
      soundscape: createDefaultSoundscape(),
      focusLogs: [],
      mindMaps: createDefaultMindMaps(),
      drawings: createDefaultDrawings(),
      notes: createDefaultNotes(),
      enabledExtensions: createDefaultEnabledExtensions(),
      customExtensions: [],
      settings: createDefaultSettings(),

      setActiveRoute: (route) => set({ activeRoute: route }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setFurnitureDrawerOpen: (open) => set({ furnitureDrawerOpen: open }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setGlassBoardOpen: (open) => set({ glassBoardOpen: open }),
      setMixerOpen: (open) => set({ mixerOpen: open }),
      openPenBoxStudio: (tab) =>
        set((s) => ({
          penBoxModalOpen: true,
          penBoxActiveTab: tab ?? s.penBoxActiveTab,
        })),
      closePenBoxStudio: () => set({ penBoxModalOpen: false }),
      setPenBoxActiveTab: (tab) => set({ penBoxActiveTab: tab }),
      setPendingGuardConnector: (connector) => set({ pendingGuardConnector: connector }),
      pushToast: (message, kind = 'info') => {
        const id = makeId('toast');
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, kind }] }));
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 3200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      tickTimerSecond: (seconds = 1) => {
        const state = get();
        if (!state.timer.isRunning || !Number.isSafeInteger(seconds) || seconds < 1) return {};

        if (state.timer.mode === 'stopwatch') {
          set((s) => ({
            timer: { ...s.timer, elapsedSeconds: s.timer.elapsedSeconds + seconds },
          }));
          return {};
        }

        if (state.timer.remainingSeconds > seconds) {
          set((s) => ({
            timer: { ...s.timer, remainingSeconds: s.timer.remainingSeconds - seconds },
          }));
          return {};
        }

        // Phase completed
        const activeMode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        const completedPhase = state.timer.phase;
        let nextPhase: TimerPhase = 'focus';
        let nextRounds = state.timer.completedRounds;
        let newLogs = state.focusLogs;
        let newTasks = state.tasks;
        let focusCompletedMinutes: number | undefined;

        if (completedPhase === 'focus') {
          nextRounds += 1;
          const every = activeMode?.roundsBeforeLongBreak ?? 4;
          nextPhase = nextRounds % every === 0 ? 'longBreak' : 'shortBreak';
          focusCompletedMinutes = Math.max(1, Math.round(state.timer.totalPhaseSeconds / 60));
          newLogs = [
            ...state.focusLogs,
            {
              id: makeId('log'),
              date: todayKey(),
              durationMinutes: focusCompletedMinutes,
              focusModeId: state.timer.activeFocusModeId,
              taskId: state.timer.activeTaskId,
              completedAt: new Date().toISOString(),
            },
          ];
          if (state.timer.activeTaskId) {
            newTasks = state.tasks.map((task) =>
              task.id === state.timer.activeTaskId
                ? { ...task, completedPomodoros: task.completedPomodoros + 1 }
                : task
            );
          }
        } else {
          nextPhase = 'focus';
        }

        const nextSeconds = getPhaseSeconds(activeMode, nextPhase);
        set({
          focusLogs: newLogs,
          tasks: newTasks,
          timer: {
            ...state.timer,
            phase: nextPhase,
            remainingSeconds: nextSeconds,
            totalPhaseSeconds: nextSeconds,
            completedRounds: nextRounds,
            isRunning: false,
          },
        });
        return { completedPhase, focusCompletedMinutes };
      },

      // Keep sidebar width untouched so clock & desk computer stay locked on a fixed central axis
      startTimer: () => set((s) => ({ studioFocus: true, notebookAwake: true, timer: { ...s.timer, isRunning: true } })),

      pauseTimer: () => set((s) => ({ timer: { ...s.timer, isRunning: false } })),

      toggleTimer: () => {
        const { timer, startTimer, pauseTimer } = get();
        if (timer.isRunning) pauseTimer();
        else startTimer();
      },

      resetTimer: () => {
        const state = get();
        const seconds = state.timer.totalPhaseSeconds;
        set((s) => ({
          timer: {
            ...s.timer,
            isRunning: false,
            remainingSeconds: seconds,
            totalPhaseSeconds: seconds,
            elapsedSeconds: 0,
          },
        }));
      },

      skipTimerPhase: () => {
        const state = get();
        const mode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        const nextPhase: TimerPhase = state.timer.phase === 'focus' ? 'shortBreak' : 'focus';
        const seconds = getPhaseSeconds(mode, nextPhase);
        set((s) => ({
          timer: {
            ...s.timer,
            phase: nextPhase,
            remainingSeconds: seconds,
            totalPhaseSeconds: seconds,
            isRunning: false,
          },
        }));
      },

      setTimerMode: (mode) =>
        set((s) => ({
          timer: { ...s.timer, mode, isRunning: false },
        })),

      setTimerPhase: (phase) => {
        const state = get();
        if (state.timer.mode === 'pomodoro' && state.timer.phase === phase) return;
        const mode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        const seconds = getPhaseSeconds(mode, phase);
        set((s) => ({
          timer: {
            ...s.timer,
            mode: 'pomodoro',
            phase,
            remainingSeconds: seconds,
            totalPhaseSeconds: seconds,
            isRunning: false,
          },
        }));
      },

      bindTaskToTimer: (taskId) =>
        set((s) => ({ timer: { ...s.timer, activeTaskId: taskId } })),

      setActiveFocusMode: (modeId) => {
        const state = get();
        // Bug fix: re-selecting the already active mode must never reset an active or paused timer
        if (modeId === state.timer.activeFocusModeId) return;
        const mode = state.focusModes.find((m) => m.id === modeId);
        if (!mode) return;
        const seconds = getPhaseSeconds(mode, 'focus');
        const nextSound = { ...state.soundscape, channels: { ...state.soundscape.channels } };
        if (mode.autoSoundPreset && state.enabledExtensions['ambient-soundscape']) {
          (Object.keys(nextSound.channels) as SoundChannelId[]).forEach((ch) => {
            nextSound.channels[ch] = {
              ...nextSound.channels[ch],
              enabled: ch === mode.autoSoundPreset,
            };
          });
        }
        set({
          soundscape: nextSound,
          timer: {
            ...state.timer,
            activeFocusModeId: modeId,
            phase: 'focus',
            remainingSeconds: seconds,
            totalPhaseSeconds: seconds,
            isRunning: false,
          },
        });
      },

      addFocusMode: (profile) => {
        const id = makeId('mode');
        set((s) => ({
          focusModes: [...s.focusModes, { ...profile, id, isBuiltIn: false }],
        }));
        return id;
      },

      updateFocusMode: (id, patch) => {
        set((s) => {
          const updated = s.focusModes.map((m) => (m.id === id ? { ...m, ...patch } : m));
          const active = updated.find((m) => m.id === s.timer.activeFocusModeId);
          if (s.timer.activeFocusModeId === id && !s.timer.isRunning && active) {
            const seconds = getPhaseSeconds(active, s.timer.phase);
            return {
              focusModes: updated,
              timer: { ...s.timer, remainingSeconds: seconds, totalPhaseSeconds: seconds },
            };
          }
          return { focusModes: updated };
        });
      },

      deleteFocusMode: (id) =>
        set((s) => {
          const target = s.focusModes.find((m) => m.id === id);
          if (!target || target.isBuiltIn) return s;
          const remaining = s.focusModes.filter((m) => m.id !== id);
          const nextActiveId =
            s.timer.activeFocusModeId === id ? 'standard-study' : s.timer.activeFocusModeId;
          return {
            focusModes: remaining,
            timer: { ...s.timer, activeFocusModeId: nextActiveId },
          };
        }),

      checkConnectorAccess: (connector) => {
        const state = get();
        const mode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        if (!mode || !mode.blockNonWhitelistedApps) return { allowed: true, mode };
        const allowed = mode.allowedAppIds.includes(connector.id);
        return { allowed, mode };
      },

      setDeskLayout: (layout) => set((s) => ({ furniture: { ...s.furniture, layout } })),
      toggleClockFace: () => set((s) => ({
        furniture: { ...s.furniture, clockFace: s.furniture.clockFace === 'dials' ? 'digits' : 'dials' },
      })),
      studioFocus: false,
      notebookAwake: true,
      setStudioFocus: (studioFocus) => set((s) => ({
        studioFocus,
        notebookAwake: true,
        glassBoardOpen: false,
        activeRoute: 'home',
        timer: studioFocus ? s.timer : { ...s.timer, isRunning: false },
      })),
      toggleNotebook: () => set((s) => ({ notebookAwake: !s.notebookAwake })),
      setPlacement: (placement) => set((s) => ({
        furniture: { ...s.furniture, placement: validPlacement(placement) },
      })),
      setCountdownMinutes: (minutes) => {
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180 || get().timer.isRunning) return;
        const seconds = minutes * 60;
        set((s) => ({
          timer: { ...s.timer, mode: 'pomodoro', phase: 'focus', totalPhaseSeconds: seconds, remainingSeconds: seconds },
        }));
      },
      toggleStudioLamp: () => set((s) => ({
        furniture: { ...s.furniture, studioLampOn: !s.furniture.studioLampOn },
      })),
      setWallpaper: (id, customDataUrl) =>
        set((s) => ({
          furniture: {
            ...s.furniture,
            wallpaperId: id,
            customWallpaperDataUrl:
              id === 'custom'
                ? customDataUrl ?? s.furniture.customWallpaperDataUrl
                : s.furniture.customWallpaperDataUrl,
          },
        })),

      setWindowFrame: (windowFrame) =>
        set((s) => ({ furniture: { ...s.furniture, windowFrame } })),
      setDeskSurface: (deskSurface) =>
        set((s) => ({ furniture: { ...s.furniture, deskSurface } })),
      setDeskMatStyle: (deskMatStyle) =>
        set((s) => ({ furniture: { ...s.furniture, deskMatStyle } })),
      setComputerStyle: (computerStyle) =>
        set((s) => ({ furniture: { ...s.furniture, computerStyle } })),
      setCupStyle: (cupStyle) => set((s) => ({ furniture: { ...s.furniture, cupStyle } })),
      setPenBoxStyle: (penBoxStyle) =>
        set((s) => ({ furniture: { ...s.furniture, penBoxStyle } })),

      toggleDecorItem: (id) =>
        set((s) => ({
          furniture: {
            ...s.furniture,
            decorItems: s.furniture.decorItems.map((item) =>
              item.id === id ? { ...item, enabled: !item.enabled } : item
            ),
          },
        })),

      toggleDecorActive: (id) =>
        set((s) => ({
          furniture: {
            ...s.furniture,
            decorItems: s.furniture.decorItems.map((item) =>
              item.id === id ? { ...item, active: !item.active } : item
            ),
          },
        })),

      moveDecorItem: (id, direction) =>
        set((s) => {
          const sorted = [...s.furniture.decorItems].sort((a, b) => a.slot - b.slot);
          const idx = sorted.findIndex((i) => i.id === id);
          if (idx === -1) return s;
          const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= sorted.length) return s;
          const swap = sorted[targetIdx];
          sorted[targetIdx] = sorted[idx];
          sorted[idx] = swap;
          return {
            furniture: {
              ...s.furniture,
              decorItems: sorted.map((item, slot) => ({ ...item, slot })),
            },
          };
        }),

      updateWorldClock: (id, patch) =>
        set((s) => ({
          worldClocks: s.worldClocks.map((wc) => (wc.id === id ? { ...wc, ...patch } : wc)),
        })),

      tickHydrationCheck: (nowMs = Date.now()) => {
        const state = get();
        if (!state.enabledExtensions['hydration-guard']) return;
        const today = todayKey();
        let next = state.hydration;
        let changed = false;

        if (next.todayDate !== today) {
          next = { ...next, todayDate: today, todayCups: 0 };
          changed = true;
        }

        const activeMode = state.focusModes.find((m) => m.id === state.timer.activeFocusModeId);
        const hydrationPaused = activeMode?.hydrationAlertMode === 'paused' && state.timer.isRunning;

        if (next.enabled && !hydrationPaused && !next.reminderDue) {
          const elapsedMs = nowMs - next.lastDrinkAt;
          if (elapsedMs >= next.intervalMinutes * 60 * 1000) {
            next = { ...next, reminderDue: true };
            changed = true;
          }
        }

        if (next.eyeCare202020Enabled && !hydrationPaused && !next.eyeBreakDue) {
          if (nowMs - next.lastEyeBreakAt >= 20 * 60 * 1000) {
            next = { ...next, eyeBreakDue: true };
            changed = true;
          }
        }

        if (changed) set({ hydration: next });
      },

      triggerHydrationReminderNow: () =>
        set((s) => ({
          hydration: { ...s.hydration, enabled: true, reminderDue: true },
        })),

      drinkWater: (nowMs = Date.now()) =>
        set((s) => ({
          hydration: {
            ...s.hydration,
            todayDate: todayKey(),
            todayCups: s.hydration.todayDate === todayKey() ? s.hydration.todayCups + 1 : 1,
            lastDrinkAt: nowMs,
            reminderDue: false,
          },
        })),

      triggerEyeBreakNow: () =>
        set((s) => ({
          hydration: { ...s.hydration, eyeCare202020Enabled: true, eyeBreakDue: true },
        })),

      resetEyeBreak: (nowMs = Date.now()) =>
        set((s) => ({
          hydration: { ...s.hydration, lastEyeBreakAt: nowMs, eyeBreakDue: false },
        })),

      updateHydrationSettings: (patch) =>
        set((s) => ({
          hydration: { ...s.hydration, ...patch },
        })),

      setSoundChannel: (channel, patch) =>
        set((s) => ({
          soundscape: {
            ...s.soundscape,
            channels: {
              ...s.soundscape.channels,
              [channel]: { ...s.soundscape.channels[channel], ...patch },
            },
          },
        })),

      toggleMasterMute: () =>
        set((s) => ({
          soundscape: { ...s.soundscape, masterMuted: !s.soundscape.masterMuted },
        })),

      addReminderList: (list) => {
        const id = makeId('list');
        set((s) => ({ reminderLists: [...s.reminderLists, { ...list, id }] }));
        return id;
      },

      deleteReminderList: (id) =>
        set((s) => ({
          reminderLists: s.reminderLists.filter((l) => l.id !== id),
          tasks: s.tasks.filter((t) => t.listId !== id),
        })),

      addTask: (task) => {
        const id = makeId('task');
        const created: ReminderTask = {
          id,
          title: task.title.trim(),
          notes: task.notes ?? '',
          listId: task.listId ?? get().reminderLists[0]?.id ?? 'list-study',
          dueDate: task.dueDate ?? null,
          dueTime: task.dueTime ?? null,
          flagged: task.flagged ?? false,
          priority: task.priority ?? 'none',
          completed: false,
          completedAt: null,
          createdAt: new Date().toISOString(),
          estimatedPomodoros: task.estimatedPomodoros ?? 1,
          completedPomodoros: 0,
        };
        set((s) => ({ tasks: [created, ...s.tasks] }));
        return id;
      },

      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      toggleTaskComplete: (id) =>
        set((s) => ({
          timer: s.timer.activeTaskId === id ? { ...s.timer, activeTaskId: null } : s.timer,
          tasks: s.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  completed: !t.completed,
                  completedAt: !t.completed ? new Date().toISOString() : null,
                }
              : t
          ),
        })),

      toggleTaskFlag: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, flagged: !t.flagged } : t)),
        })),

      deleteTask: (id) =>
        set((s) => ({
          tasks: s.tasks.filter((t) => t.id !== id),
          timer: s.timer.activeTaskId === id ? { ...s.timer, activeTaskId: null } : s.timer,
        })),

      addConnector: (connector) => {
        const id = makeId('app');
        set((s) => ({ connectors: [...s.connectors, { ...connector, id }] }));
        return id;
      },

      updateConnector: (id, patch) =>
        set((s) => ({
          connectors: s.connectors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      deleteConnector: (id) =>
        set((s) => ({
          connectors: s.connectors.filter((c) => c.id !== id),
          focusModes: s.focusModes.map((m) => ({
            ...m,
            allowedAppIds: m.allowedAppIds.filter((appId) => appId !== id),
          })),
          workspaces: s.workspaces.map((ws) => ({
            ...ws,
            connectorIds: ws.connectorIds.filter((cid) => cid !== id),
          })),
        })),

      addWorkspace: (ws) => {
        const id = makeId('ws');
        set((s) => ({ workspaces: [...s.workspaces, { ...ws, id }] }));
        return id;
      },

      deleteWorkspace: (id) =>
        set((s) => ({ workspaces: s.workspaces.filter((ws) => ws.id !== id) })),

      addStudyFolder: (folder) => {
        const id = makeId('folder');
        set((s) => ({ studyFolders: [...s.studyFolders, { ...folder, id }] }));
        return id;
      },

      deleteStudyFolder: (id) =>
        set((s) => ({
          studyFolders: s.studyFolders.filter((f) => f.id !== id),
          workspaces: s.workspaces.map((ws) => ({
            ...ws,
            folderIds: ws.folderIds.filter((fid) => fid !== id),
          })),
        })),

      toggleStudyFolderPin: (id) =>
        set((s) => ({
          studyFolders: s.studyFolders.map((f) => (f.id === id ? { ...f, pinned: !f.pinned } : f)),
        })),

      upsertMindMap: (doc) =>
        set((s) => {
          const exists = s.mindMaps.some((m) => m.id === doc.id);
          return {
            mindMaps: exists
              ? s.mindMaps.map((m) => (m.id === doc.id ? doc : m))
              : [doc, ...s.mindMaps],
          };
        }),

      deleteMindMap: (id) =>
        set((s) => ({ mindMaps: s.mindMaps.filter((m) => m.id !== id) })),

      upsertDrawing: (doc) =>
        set((s) => {
          const exists = s.drawings.some((d) => d.id === doc.id);
          return {
            drawings: exists
              ? s.drawings.map((d) => (d.id === doc.id ? doc : d))
              : [doc, ...s.drawings],
          };
        }),

      deleteDrawing: (id) =>
        set((s) => ({ drawings: s.drawings.filter((d) => d.id !== id) })),

      upsertNote: (doc) =>
        set((s) => {
          const exists = s.notes.some((n) => n.id === doc.id);
          return {
            notes: exists ? s.notes.map((n) => (n.id === doc.id ? doc : n)) : [doc, ...s.notes],
          };
        }),

      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      quickAddPenBoxNote: (text) => {
        const clean = text.trim();
        if (!clean) return;
        const now = new Date();
        const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const dateLabel = `${now.getMonth() + 1}/${now.getDate()}`;
        const line = `- **${dateLabel} ${stamp}** ${clean}`;
        set((s) => {
          const existing = s.notes.find((n) => n.id === 'note-quick');
          if (existing) {
            return {
              notes: s.notes.map((n) =>
                n.id === 'note-quick'
                  ? {
                      ...n,
                      updatedAt: now.toISOString(),
                      content: `${n.content.trimEnd()}\n${line}\n`,
                    }
                  : n
              ),
            };
          }
          const created: PenBoxNoteDoc = {
            id: 'note-quick',
            title: '桌面速记',
            tags: ['速记', '灵感'],
            updatedAt: now.toISOString(),
            content: `# 桌面速记\n\n${line}\n`,
          };
          return { notes: [created, ...s.notes] };
        });
      },

      loadDemoFocusLogs: () =>
        set((s) => ({
          focusLogs: [
            ...s.focusLogs.filter((l) => !l.isDemo && !isLegacySeedLog(l)),
            ...createDemoFocusLogs(),
          ],
        })),

      clearDemoFocusLogs: () =>
        set((s) => ({
          focusLogs: s.focusLogs.filter((l) => !l.isDemo && !isLegacySeedLog(l)),
        })),

      setExtensionEnabled: (id, enabled) =>
        set((s) => ({
          enabledExtensions: { ...s.enabledExtensions, [id]: enabled },
          furnitureDrawerOpen:
            id === 'furniture-studio' && !enabled ? false : s.furnitureDrawerOpen,
          mixerOpen: id === 'ambient-soundscape' && !enabled ? false : s.mixerOpen,
          commandPaletteOpen: id === 'command-palette' && !enabled ? false : s.commandPaletteOpen,
          penBoxModalOpen: id === 'pen-box-studio' && !enabled ? false : s.penBoxModalOpen,
          activeRoute:
            (id === 'focus-analytics' && !enabled && s.activeRoute === 'analytics') ||
            (id === 'pen-box-studio' && !enabled && s.activeRoute === 'penbox')
              ? 'home'
              : s.activeRoute,
        })),

      installCustomExtension: (manifest) =>
        set((s) => ({
          customExtensions: [
            ...s.customExtensions.filter((e) => e.id !== manifest.id),
            manifest,
          ],
          enabledExtensions: { ...s.enabledExtensions, [manifest.id]: true },
        })),

      removeCustomExtension: (id) =>
        set((s) => {
          const nextEnabled = { ...s.enabledExtensions };
          delete nextEnabled[id];
          return {
            customExtensions: s.customExtensions.filter((e) => e.id !== id),
            enabledExtensions: nextEnabled,
          };
        }),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      exportBackupJson: () => {
        const s = get();
        const payload = {
          version: 2,
          exportedAt: new Date().toISOString(),
          furniture: s.furniture,
          worldClocks: s.worldClocks,
          focusModes: s.focusModes,
          reminderLists: s.reminderLists,
          tasks: s.tasks,
          connectors: s.connectors,
          workspaces: s.workspaces,
          studyFolders: s.studyFolders,
          hydration: s.hydration,
          focusLogs: s.focusLogs.filter((l) => !l.isDemo && !isLegacySeedLog(l)),
          mindMaps: s.mindMaps,
          drawings: s.drawings,
          notes: s.notes,
          enabledExtensions: s.enabledExtensions,
          customExtensions: s.customExtensions,
          settings: s.settings,
        };
        return JSON.stringify(payload, null, 2);
      },

      importBackupJson: (raw) => {
        try {
          const data = JSON.parse(raw) as Partial<WorkspaceState> & {
            settings?: Partial<AppSettings>;
            furniture?: Partial<FurnitureConfig>;
          };
          if (!data || typeof data !== 'object') {
            return { ok: false, error: '无效的备份 JSON 数据' };
          }
          set((s) => ({
            furniture: data.furniture
              ? {
                  ...s.furniture,
                  ...restoreFurniture(data.furniture),
                  deskMatStyle: data.furniture.deskMatStyle ?? s.furniture.deskMatStyle,
                }
              : s.furniture,
            worldClocks: Array.isArray(data.worldClocks) ? data.worldClocks : s.worldClocks,
            focusModes: Array.isArray(data.focusModes) ? data.focusModes : s.focusModes,
            reminderLists: Array.isArray(data.reminderLists) ? data.reminderLists : s.reminderLists,
            tasks: Array.isArray(data.tasks) ? data.tasks : s.tasks,
            connectors: Array.isArray(data.connectors) ? data.connectors : s.connectors,
            workspaces: Array.isArray(data.workspaces) ? data.workspaces : s.workspaces,
            studyFolders: Array.isArray(data.studyFolders) ? data.studyFolders : s.studyFolders,
            hydration: data.hydration ?? s.hydration,
            focusLogs: Array.isArray(data.focusLogs)
              ? data.focusLogs.filter((l) => !isLegacySeedLog(l))
              : s.focusLogs,
            mindMaps: Array.isArray(data.mindMaps) ? data.mindMaps : s.mindMaps,
            drawings: Array.isArray(data.drawings) ? data.drawings : s.drawings,
            notes: Array.isArray(data.notes) ? data.notes : s.notes,
            enabledExtensions: data.enabledExtensions ?? s.enabledExtensions,
            customExtensions: Array.isArray(data.customExtensions)
              ? data.customExtensions
              : s.customExtensions,
            settings: data.settings
              ? {
                  ...s.settings,
                  glassBlurStrength:
                    typeof data.settings.glassBlurStrength === 'number'
                      ? data.settings.glassBlurStrength
                      : s.settings.glassBlurStrength,
                  glassOpacity:
                    typeof data.settings.glassOpacity === 'number'
                      ? data.settings.glassOpacity
                      : s.settings.glassOpacity,
                  glassEdgeStrength:
                    typeof data.settings.glassEdgeStrength === 'number'
                      ? data.settings.glassEdgeStrength
                      : s.settings.glassEdgeStrength,
                  liquidRefractionEnabled:
                    typeof data.settings.liquidRefractionEnabled === 'boolean'
                      ? data.settings.liquidRefractionEnabled
                      : s.settings.liquidRefractionEnabled,
                  reduceMotionOverride:
                    typeof data.settings.reduceMotionOverride === 'boolean'
                      ? data.settings.reduceMotionOverride
                      : s.settings.reduceMotionOverride,
                  soundEffectsEnabled:
                    typeof data.settings.soundEffectsEnabled === 'boolean'
                      ? data.settings.soundEffectsEnabled
                      : s.settings.soundEffectsEnabled,
                  clock24Hour:
                    typeof data.settings.clock24Hour === 'boolean'
                      ? data.settings.clock24Hour
                      : s.settings.clock24Hour,
                }
              : s.settings,
          }));
          return { ok: true };
        } catch {
          return { ok: false, error: '备份文件 JSON 解析失败' };
        }
      },

      resetAllData: () => {
        const modes = createDefaultFocusModes();
        const def = modes[1];
        set({
          activeRoute: 'home',
          sidebarCollapsed: false,
          studioFocus: false,
          notebookAwake: true,
          glassBoardOpen: false,
          furniture: createDefaultFurniture(),
          worldClocks: createDefaultWorldClocks(),
          focusModes: modes,
          timer: {
            mode: 'pomodoro',
            phase: 'focus',
            remainingSeconds: def.focusMinutes * 60,
            totalPhaseSeconds: def.focusMinutes * 60,
            elapsedSeconds: 0,
            isRunning: false,
            completedRounds: 0,
            activeTaskId: 'task-1',
            activeFocusModeId: def.id,
          },
          reminderLists: createDefaultReminderLists(),
          tasks: createDefaultTasks(),
          connectors: createDefaultConnectors(),
          workspaces: createDefaultWorkspaces(),
          studyFolders: createDefaultStudyFolders(),
          hydration: createDefaultHydration(),
          soundscape: createDefaultSoundscape(),
          focusLogs: [],
          mindMaps: createDefaultMindMaps(),
          drawings: createDefaultDrawings(),
          notes: createDefaultNotes(),
          enabledExtensions: createDefaultEnabledExtensions(),
          customExtensions: [],
          settings: createDefaultSettings(),
        });
      },
    }),
    {
      name: 'studyfocusdeskskill-v2',
      version: 6,
      migrate: (persisted: unknown, version: number) => {
        const p = (persisted ?? {}) as Partial<WorkspaceState> & {
          settings?: Partial<AppSettings>;
          furniture?: Partial<FurnitureConfig>;
        };
        const defFurniture = createDefaultFurniture();
        const defSettings = createDefaultSettings();
        const shouldUpgradeScene = version < 3 && (!p.furniture?.deskSurface || p.furniture.deskSurface === 'walnut');
        return {
          ...p,
          furniture: {
            ...defFurniture,
            ...restoreFurniture(p.furniture ?? {}),
            deskSurface: shouldUpgradeScene ? defFurniture.deskSurface : (p.furniture?.deskSurface ?? defFurniture.deskSurface),
            deskMatStyle: p.furniture?.deskMatStyle ?? defFurniture.deskMatStyle,
            penBoxStyle: version < 3 && p.furniture?.penBoxStyle === 'frosted-acrylic'
              ? defFurniture.penBoxStyle
              : (p.furniture?.penBoxStyle ?? defFurniture.penBoxStyle),
          },
          settings: {
            glassBlurStrength:
              typeof p.settings?.glassBlurStrength === 'number'
                ? p.settings.glassBlurStrength
                : defSettings.glassBlurStrength,
            glassOpacity:
              typeof p.settings?.glassOpacity === 'number'
                ? p.settings.glassOpacity
                : defSettings.glassOpacity,
            glassEdgeStrength:
              typeof p.settings?.glassEdgeStrength === 'number'
                ? p.settings.glassEdgeStrength
                : defSettings.glassEdgeStrength,
            liquidRefractionEnabled:
              typeof p.settings?.liquidRefractionEnabled === 'boolean'
                ? p.settings.liquidRefractionEnabled
                : defSettings.liquidRefractionEnabled,
            reduceMotionOverride:
              typeof p.settings?.reduceMotionOverride === 'boolean'
                ? p.settings.reduceMotionOverride
                : defSettings.reduceMotionOverride,
            soundEffectsEnabled:
              typeof p.settings?.soundEffectsEnabled === 'boolean'
                ? p.settings.soundEffectsEnabled
                : defSettings.soundEffectsEnabled,
            clock24Hour:
              typeof p.settings?.clock24Hour === 'boolean'
                ? p.settings.clock24Hour
                : defSettings.clock24Hour,
          },
          workspaces:
            Array.isArray(p.workspaces)
              ? p.workspaces
              : createDefaultWorkspaces(),
          focusLogs: Array.isArray(p.focusLogs)
            ? p.focusLogs.filter((l) => !isLegacySeedLog(l))
            : [],
        } as WorkspaceState;
      },
      partialize: (state) => ({
        furniture: state.furniture,
        worldClocks: state.worldClocks,
        focusModes: state.focusModes,
        timer: { ...state.timer, isRunning: false },
        reminderLists: state.reminderLists,
        tasks: state.tasks,
        connectors: state.connectors,
        workspaces: state.workspaces,
        studyFolders: state.studyFolders,
        hydration: state.hydration,
        soundscape: state.soundscape,
        focusLogs: state.focusLogs,
        mindMaps: state.mindMaps,
        drawings: state.drawings,
        notes: state.notes,
        enabledExtensions: state.enabledExtensions,
        customExtensions: state.customExtensions,
        settings: state.settings,
      }),
    }
  )
);

export function filterTasksBySmartList(
  tasks: ReminderTask[],
  smartList: SmartListId,
  today = toDateKey(new Date())
): ReminderTask[] {
  switch (smartList) {
    case 'today':
      return tasks.filter((t) => !t.completed && t.dueDate === today);
    case 'scheduled':
      return tasks.filter((t) => !t.completed && Boolean(t.dueDate));
    case 'flagged':
      return tasks.filter((t) => !t.completed && t.flagged);
    case 'completed':
      return tasks.filter((t) => t.completed);
    case 'all':
    default:
      return tasks.filter((t) => !t.completed);
  }
}
