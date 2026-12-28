import type { Placement } from './studio';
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
  subtitleZh: string;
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
    subtitleZh: '雪山湖谷 · 金色晨曦',
    imagePath: '/wallpapers/alpine_morning.jpg',
    tintCss: 'rgba(244, 232, 210, 0.14)',
    accentHex: '#d9913b',
    accentSoftCss: 'rgba(217, 145, 59, 0.22)',
    scrimCss: 'rgba(12, 16, 22, 0.26)',
    defaultSoundPreset: 'wind',
  },
  {
    id: 'kyoto_rain',
    nameZh: '京都雨后竹庭',
    subtitleZh: '青苔竹径 · 细雨静思',
    imagePath: '/wallpapers/kyoto_rain.jpg',
    tintCss: 'rgba(182, 214, 188, 0.12)',
    accentHex: '#63a87d',
    accentSoftCss: 'rgba(99, 168, 125, 0.22)',
    scrimCss: 'rgba(10, 16, 13, 0.26)',
    defaultSoundPreset: 'rain',
  },
  {
    id: 'coastal_sunset',
    nameZh: '落日海岸悬崖',
    subtitleZh: '海平面夕照 · 温润琥珀',
    imagePath: '/wallpapers/coastal_sunset.jpg',
    tintCss: 'rgba(245, 206, 174, 0.14)',
    accentHex: '#e08959',
    accentSoftCss: 'rgba(224, 137, 89, 0.22)',
    scrimCss: 'rgba(20, 15, 13, 0.26)',
    defaultSoundPreset: 'fireplace',
  },
  {
    id: 'nordic_snow',
    nameZh: '北欧冬日雪林',
    subtitleZh: '蓝调松林 · 静谧霜雪',
    imagePath: '/wallpapers/nordic_snow.jpg',
    tintCss: 'rgba(186, 206, 236, 0.13)',
    accentHex: '#7fa4d6',
    accentSoftCss: 'rgba(127, 164, 214, 0.22)',
    scrimCss: 'rgba(11, 16, 24, 0.28)',
    defaultSoundPreset: 'fireplace',
  },
  {
    id: 'sakura_lake',
    nameZh: '暮春樱花湖畔',
    subtitleZh: '淡粉枝影 · 清透晨雾',
    imagePath: '/wallpapers/sakura_lake.jpg',
    tintCss: 'rgba(232, 220, 224, 0.13)',
    accentHex: '#cc8296',
    accentSoftCss: 'rgba(204, 130, 150, 0.22)',
    scrimCss: 'rgba(16, 18, 24, 0.26)',
    defaultSoundPreset: 'cafe',
  },
];

export type WindowFrameStyle = 'modern-black' | 'japanese-wood' | 'french-arch' | 'frameless';
export type DeskSurfaceStyle = 'matte-charcoal' | 'walnut' | 'light-oak' | 'cream-stone' | 'matte-white';
export type DeskMatStyle = 'wool-felt' | 'charcoal-leather' | 'none';
export type ComputerStyle = 'studio-display' | 'silver-laptop' | 'retro-cream' | 'dual-monitor';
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
  layout: 'studio' | 'free';
  studioLampOn: boolean;
  placement: Placement;
  clockFace: 'digits' | 'dials';
  wallpaperId: WallpaperId;
  customWallpaperDataUrl: string | null;
  windowFrame: WindowFrameStyle;
  deskSurface: DeskSurfaceStyle;
  deskMatStyle: DeskMatStyle;
  computerStyle: ComputerStyle;
  cupStyle: CupStyle;
  penBoxStyle: PenBoxStyle;
  decorItems: DeskDecorItem[];
}

export type WorldClockStyle = 'analog' | 'flip' | 'pill';

export interface WorldClockConfig {
  id: string;
  cityZh: string;
  timeZone: string;
  style: WorldClockStyle;
}

export type HydrationAlertMode = 'full' | 'visual-only' | 'paused';
export type FocusIconKey = 'sparkles' | 'book' | 'brain' | 'coffee' | 'moon' | 'flame' | 'headphones' | 'compass';

export interface FocusModeProfile {
  id: string;
  nameZh: string;
  descriptionZh: string;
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

export interface GlassBoardWorkspace {
  id: string;
  name: string;
  description: string;
  connectorIds: string[];
  folderIds: string[];
  focusModeId?: string;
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
  isDemo?: boolean;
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

export interface AppSettings {
  glassBlurStrength: number; // 12 to 36 (px)
  glassOpacity: number; // 0.38 to 0.72 (smoked frosted glass density)
  glassEdgeStrength: number; // 0 to 1.5 (specular border highlight)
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
  descriptionZh: string;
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
