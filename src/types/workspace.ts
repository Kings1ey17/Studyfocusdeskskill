export type NavRoute =
  | 'home'
  | 'focus'
  | 'calendar'
  | 'penbox'
  | 'analytics'
  | 'extensions'
  | 'settings';

export type WallpaperId =
  | 'alpine_morning'
  | 'kyoto_rain'
  | 'coastal_sunset'
  | 'nordic_snow'
  | 'sakura_lake'
  | 'custom';

export type SoundChannelId = 'rain' | 'wind' | 'fireplace' | 'cafe';

export interface WallpaperPreset {
  id: Exclude<WallpaperId, 'custom'>;
  nameZh: string;
  nameEn: string;
  subtitleZh: string;
  subtitleEn: string;
  imagePath: string;
  tintCss: string;
  accentHex: string;
  accentSoftCss: string;
  scrimCss: string;
  defaultSoundPreset: SoundChannelId;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'alpine_morning',
    nameZh: '晨雾阿尔卑斯',
    nameEn: 'Alpine Morning',
    subtitleZh: '雪山湖谷 · 金色晨曦',
    subtitleEn: 'Glacial valley · soft sunrise',
    imagePath: '/wallpapers/alpine_morning.jpg',
    tintCss: 'rgba(244, 232, 210, 0.14)',
    accentHex: '#d9913b',
    accentSoftCss: 'rgba(217, 145, 59, 0.20)',
    scrimCss: 'rgba(15, 22, 30, 0.22)',
    defaultSoundPreset: 'wind',
  },
  {
    id: 'kyoto_rain',
    nameZh: '京都雨后竹庭',
    nameEn: 'Kyoto Rain Garden',
    subtitleZh: '青苔竹径 · 细雨静思',
    subtitleEn: 'Moss & bamboo · gentle rain',
    imagePath: '/wallpapers/kyoto_rain.jpg',
    tintCss: 'rgba(182, 214, 188, 0.12)',
    accentHex: '#5fa378',
    accentSoftCss: 'rgba(95, 163, 120, 0.20)',
    scrimCss: 'rgba(12, 22, 16, 0.26)',
    defaultSoundPreset: 'rain',
  },
  {
    id: 'coastal_sunset',
    nameZh: '落日海岸悬崖',
    nameEn: 'Coastal Sunset',
    subtitleZh: '海平面夕照 · 温润琥珀',
    subtitleEn: 'Golden cliffside · calm tide',
    imagePath: '/wallpapers/coastal_sunset.jpg',
    tintCss: 'rgba(245, 206, 174, 0.14)',
    accentHex: '#de8352',
    accentSoftCss: 'rgba(222, 131, 82, 0.20)',
    scrimCss: 'rgba(28, 18, 14, 0.24)',
    defaultSoundPreset: 'fireplace',
  },
  {
    id: 'nordic_snow',
    nameZh: '北欧冬日雪林',
    nameEn: 'Nordic Winter',
    subtitleZh: '蓝调松林 · 静谧霜雪',
    subtitleEn: 'Blue-hour pines · fresh snow',
    imagePath: '/wallpapers/nordic_snow.jpg',
    tintCss: 'rgba(186, 206, 236, 0.13)',
    accentHex: '#7da2d4',
    accentSoftCss: 'rgba(125, 162, 212, 0.22)',
    scrimCss: 'rgba(12, 18, 30, 0.28)',
    defaultSoundPreset: 'fireplace',
  },
  {
    id: 'sakura_lake',
    nameZh: '暮春樱花湖畔',
    nameEn: 'Sakura Lake',
    subtitleZh: '淡粉枝影 · 清透晨雾',
    subtitleEn: 'Blossom canopy · lake mist',
    imagePath: '/wallpapers/sakura_lake.jpg',
    tintCss: 'rgba(232, 220, 224, 0.13)',
    accentHex: '#c97e91',
    accentSoftCss: 'rgba(201, 126, 145, 0.20)',
    scrimCss: 'rgba(20, 24, 30, 0.24)',
    defaultSoundPreset: 'cafe',
  },
];

export type WindowFrameStyle = 'modern-black' | 'japanese-wood' | 'french-arch' | 'frameless';
export type DeskSurfaceStyle = 'light-oak' | 'walnut' | 'cream-stone' | 'matte-white';
export type ComputerStyle = 'silver-laptop' | 'studio-display' | 'retro-cream' | 'dual-monitor';
export type CupStyle = 'clear-glass' | 'ceramic-tea' | 'matte-thermos' | 'iced-matcha';
export type PenBoxStyle = 'frosted-acrylic' | 'wood-drawer' | 'canvas-pouch' | 'brushed-aluminum';
export type DeskDecorType = 'lamp' | 'plant' | 'vinyl' | 'books' | 'cat' | 'candle';

export interface DeskDecorItem {
  id: string;
  type: DeskDecorType;
  enabled: boolean;
  slot: number;
  active?: boolean;
}

export interface FurnitureConfig {
  wallpaperId: WallpaperId;
  customWallpaperDataUrl: string | null;
  windowFrame: WindowFrameStyle;
  deskSurface: DeskSurfaceStyle;
  computerStyle: ComputerStyle;
  cupStyle: CupStyle;
  penBoxStyle: PenBoxStyle;
  decorItems: DeskDecorItem[];
}

export type WorldClockStyle = 'analog' | 'flip' | 'pill';

export interface WorldClockConfig {
  id: string;
  cityZh: string;
  cityEn: string;
  timeZone: string;
  style: WorldClockStyle;
}

export type HydrationAlertMode = 'full' | 'visual-only' | 'paused';
export type FocusIconKey = 'sparkles' | 'book' | 'brain' | 'coffee' | 'moon' | 'flame' | 'headphones' | 'compass';

export interface FocusModeProfile {
  id: string;
  nameZh: string;
  nameEn: string;
  descriptionZh: string;
  descriptionEn: string;
  icon: FocusIconKey;
  color: string;
  isBuiltIn: boolean;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  roundsBeforeLongBreak: number;
  allowedAppIds: string[];
  blockNonWhitelistedApps: boolean;
  hydrationAlertMode: HydrationAlertMode;
  muteNotifications: boolean;
  immersiveHideSidebar: boolean;
  dimWindowAmount: number; // 0 to 0.55
  autoSoundPreset: SoundChannelId | null;
}

export type TimerMode = 'pomodoro' | 'stopwatch';
export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface TimerState {
  mode: TimerMode;
  phase: TimerPhase;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  elapsedSeconds: number;
  isRunning: boolean;
  completedRounds: number;
  activeTaskId: string | null;
  activeFocusModeId: string;
}

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';
export type SmartListId = 'today' | 'scheduled' | 'all' | 'flagged' | 'completed';

export interface ReminderList {
  id: string;
  nameZh: string;
  nameEn: string;
  color: string;
  icon: 'inbox' | 'book' | 'flask' | 'graduation' | 'star' | 'folder';
}

export interface ReminderTask {
  id: string;
  title: string;
  notes: string;
  listId: string;
  dueDate: string | null; // YYYY-MM-DD
  dueTime: string | null; // HH:mm
  flagged: boolean;
  priority: TaskPriority;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
}

export type ConnectorIconKey = 'google' | 'chatgpt' | 'gemini' | 'github' | 'notion' | 'globe' | 'terminal' | 'app';

export interface AppConnector {
  id: string;
  name: string;
  kind: 'url' | 'app';
  target: string;
  iconKey: ConnectorIconKey;
  accentColor: string;
  category: 'search' | 'ai' | 'dev' | 'study' | 'custom';
}

export interface StudyFolder {
  id: string;
  name: string;
  path: string;
  pinned: boolean;
}

export interface HydrationState {
  enabled: boolean;
  intervalMinutes: number;
  dailyGoalCups: number;
  todayCups: number;
  todayDate: string; // YYYY-MM-DD
  lastDrinkAt: number; // epoch ms
  reminderDue: boolean;
  soundEnabled: boolean;
  eyeCare202020Enabled: boolean;
  lastEyeBreakAt: number; // epoch ms
  eyeBreakDue: boolean;
}

export interface FocusSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  focusModeId: string;
  taskId?: string | null;
  completedAt: string;
}

export interface MindMapNodeData {
  label: string;
  color?: string;
  isRoot?: boolean;
  [key: string]: unknown;
}

export interface MindMapEdgeData {
  id: string;
  source: string;
  target: string;
}

export interface MindMapNodeRecord {
  id: string;
  type?: string;
  position: { x: number; y: number };
  data: MindMapNodeData;
}

export interface PenBoxMindMapDoc {
  id: string;
  title: string;
  updatedAt: string;
  nodes: MindMapNodeRecord[];
  edges: MindMapEdgeData[];
}

export interface PenBoxDrawingDoc {
  id: string;
  title: string;
  updatedAt: string;
  elements: unknown[];
  appState?: Record<string, unknown>;
}

export interface PenBoxNoteDoc {
  id: string;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

export interface SoundscapeState {
  masterMuted: boolean;
  channels: Record<SoundChannelId, { enabled: boolean; volume: number }>;
}

export type GlassTone = 'adaptive' | 'obsidian' | 'warm-mist';
export type Language = 'zh-CN' | 'en-US';

export interface AppSettings {
  language: Language;
  glassTone: GlassTone;
  glassBlurStrength: number; // 12 to 36
  liquidRefractionEnabled: boolean;
  reduceMotionOverride: boolean;
  soundEffectsEnabled: boolean;
  clock24Hour: boolean;
}

export type ToastKind = 'info' | 'success' | 'warning';

export interface ToastMessage {
  id: string;
  message: string;
  kind: ToastKind;
}

export type ExtensionId =
  | 'furniture-studio'
  | 'world-clocks'
  | 'pen-box-studio'
  | 'hydration-guard'
  | 'ambient-soundscape'
  | 'focus-analytics'
  | 'command-palette'
  | (string & {});

export type ExtensionCategory = 'scene' | 'productivity' | 'wellness' | 'custom';

export interface ExtensionManifest {
  id: ExtensionId;
  nameZh: string;
  nameEn: string;
  descriptionZh: string;
  descriptionEn: string;
  version: string;
  author: string;
  category: ExtensionCategory;
  icon: 'armchair' | 'clock' | 'pen-tool' | 'droplets' | 'waves' | 'bar-chart' | 'command' | 'puzzle';
  slots: Array<'desk' | 'sidebar' | 'top-bar' | 'modal' | 'shortcut'>;
  permissions: string[];
  defaultEnabled: boolean;
  isOfficial: boolean;
  settingsRoute?: NavRoute;
  quickActionLabelZh?: string;
  quickActionLabelEn?: string;
  quickActionUrl?: string;
}

export interface DirectoryEntry {
  name: string;
  path: string;
  isDir: boolean;
  extension: string;
  sizeBytes: number;
  modifiedMs: number;
}
