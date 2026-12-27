import type { ExtensionManifest } from '../types/workspace';
import type { CustomExtensionValidationResult } from './types';

export const OFFICIAL_EXTENSIONS: ExtensionManifest[] = [
  {
    id: 'furniture-studio',
    nameZh: '家具与桌面摆件工坊',
    nameEn: 'Furniture & Decor Studio',
    descriptionZh: '自由切换窗外风景、建筑窗框、桌板材质、电脑/水杯/笔盒样式，以及增删台灯、绿植、黑胶唱片机、打盹小猫等桌面摆件。',
    descriptionEn: 'Customize window views, architectural frames, desk surfaces, computer/cup/pen-box styles, and interactive desk decor.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'scene',
    icon: 'armchair',
    slots: ['desk', 'top-bar', 'modal'],
    permissions: ['workspace:furniture'],
    defaultEnabled: true,
    isOfficial: true,
  },
  {
    id: 'world-clocks',
    nameZh: '世界时钟（3 地区）',
    nameEn: 'World Clocks (3 Zones)',
    descriptionZh: '在书桌一侧优雅摆放 3 枚可自定义 IANA 时区与外观（指针 / 翻页 / 液态玻璃胶囊）的地区小时钟。',
    descriptionEn: 'Display 3 customizable regional desk clocks with analog, flip-card, or liquid glass pill faces.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'scene',
    icon: 'clock',
    slots: ['desk'],
    permissions: ['workspace:clocks'],
    defaultEnabled: true,
    isOfficial: true,
    settingsRoute: 'settings',
  },
  {
    id: 'pen-box-studio',
    nameZh: '笔盒灵感工作室',
    nameEn: 'Pen Box Creative Studio',
    descriptionZh: '点击桌上笔盒进入三合一创作空间：@xyflow/react 思维导图、@excalidraw/excalidraw 自由绘图白板、Markdown 实时学习笔记。',
    descriptionEn: 'Click the desk pen box to open the 3-in-1 studio: React Flow mind maps, Excalidraw whiteboard, and Markdown study notes.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'productivity',
    icon: 'pen-tool',
    slots: ['desk', 'sidebar', 'modal'],
    permissions: ['workspace:notes', 'fs:export-study-folder'],
    defaultEnabled: true,
    isOfficial: true,
    settingsRoute: 'penbox',
  },
  {
    id: 'hydration-guard',
    nameZh: '饮水与护眼守护',
    nameEn: 'Hydration & Eye-Care Guard',
    descriptionZh: '水杯随杯型呈现液面涟漪、微气泡、热茶白雾或呼吸光环，提醒喝水；支持点击记录饮水杯数与 20-20-20 护眼提醒。',
    descriptionEn: 'Adaptive water cup animations (ripples, bubbles, steam, soft halo), click-to-sip logging, and optional 20-20-20 eye breaks.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'wellness',
    icon: 'droplets',
    slots: ['desk', 'top-bar'],
    permissions: ['audio:chime', 'notification:optional'],
    defaultEnabled: true,
    isOfficial: true,
    settingsRoute: 'settings',
  },
  {
    id: 'ambient-soundscape',
    nameZh: '离线白噪音混音台',
    nameEn: 'Ambient Soundscape Mixer',
    descriptionZh: '纯 Web Audio API 实时合成窗外细雨、山谷松风、壁炉柴火与书咖环境音，支持独立音量调节与专注模式自动联动。',
    descriptionEn: 'Offline procedural Web Audio soundscapes (rain, forest wind, fireplace, cafe) with per-channel sliders and focus-mode presets.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'wellness',
    icon: 'waves',
    slots: ['desk', 'top-bar'],
    permissions: ['audio:playback'],
    defaultEnabled: true,
    isOfficial: true,
  },
  {
    id: 'focus-analytics',
    nameZh: '专注热力图与统计',
    nameEn: 'Focus Heatmap & Analytics',
    descriptionZh: 'GitHub 风格年度专注热力图、近 7 天专注时长柱状图、模式时长分布、连续打卡与饮水达成统计。',
    descriptionEn: 'GitHub-style contribution heatmap, 7-day focus duration chart, focus mode breakdown, streak counter, and hydration progress.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'productivity',
    icon: 'bar-chart',
    slots: ['sidebar'],
    permissions: ['workspace:logs'],
    defaultEnabled: true,
    isOfficial: true,
    settingsRoute: 'analytics',
  },
  {
    id: 'command-palette',
    nameZh: '全局快捷指令面板',
    nameEn: 'Command Palette (Cmd/Ctrl+K)',
    descriptionZh: '参考 Raycast 的液态玻璃快捷键启动器，一键切换页面、控制番茄钟、更换窗景、打开 App 或快速新建待办提醒。',
    descriptionEn: 'Raycast-inspired quick launcher for views, focus timers, focus modes, connectors, hydration logs, and rapid task capture.',
    version: '1.0.0',
    author: 'Studyfocusdeskskill',
    category: 'productivity',
    icon: 'command',
    slots: ['shortcut', 'modal'],
    permissions: ['keyboard:shortcut'],
    defaultEnabled: true,
    isOfficial: true,
  },
];

const ALLOWED_SLOTS = new Set(['desk', 'sidebar', 'top-bar', 'modal', 'shortcut']);
const ID_REGEX = /^[a-z0-9][a-z0-9-_]{2,48}$/;

export function validateCustomExtensionManifest(rawJson: string): CustomExtensionValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, error: 'JSON 格式无效 / Invalid JSON syntax' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: '扩展清单必须是 JSON 对象 / Manifest must be an object' };
  }

  const obj = parsed as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const nameZh = typeof obj.nameZh === 'string' ? obj.nameZh.trim() : '';
  const nameEn = typeof obj.nameEn === 'string' ? obj.nameEn.trim() : nameZh;
  const descriptionZh =
    typeof obj.descriptionZh === 'string' ? obj.descriptionZh.trim() : '';
  const descriptionEn =
    typeof obj.descriptionEn === 'string' ? obj.descriptionEn.trim() : descriptionZh;
  const version = typeof obj.version === 'string' ? obj.version.trim() : '1.0.0';
  const author = typeof obj.author === 'string' ? obj.author.trim() : 'Community';

  if (!ID_REGEX.test(id)) {
    return {
      valid: false,
      error: 'id 需为 3-49 位小写字母、数字、连字符或下划线 / Invalid extension id',
    };
  }
  if (OFFICIAL_EXTENSIONS.some((ext) => ext.id === id)) {
    return {
      valid: false,
      error: 'id 与官方扩展冲突 / Extension id conflicts with an official extension',
    };
  }
  if (!nameZh && !nameEn) {
    return { valid: false, error: '请填写扩展名称 nameZh 或 nameEn / Name is required' };
  }

  const slotsRaw = Array.isArray(obj.slots) ? obj.slots : ['sidebar'];
  const slots = slotsRaw.filter(
    (s): s is ExtensionManifest['slots'][number] => typeof s === 'string' && ALLOWED_SLOTS.has(s)
  );

  const permissions = Array.isArray(obj.permissions)
    ? obj.permissions.filter((p): p is string => typeof p === 'string')
    : [];

  const quickActionUrl =
    typeof obj.quickActionUrl === 'string' && /^https?:\/\//i.test(obj.quickActionUrl)
      ? obj.quickActionUrl
      : undefined;

  return {
    valid: true,
    manifest: {
      id,
      nameZh: nameZh || nameEn,
      nameEn: nameEn || nameZh,
      descriptionZh: descriptionZh || descriptionEn || '用户导入的自定义学习工作台扩展',
      descriptionEn: descriptionEn || descriptionZh || 'User-imported custom study desk extension',
      version,
      author,
      category: 'custom',
      icon: 'puzzle',
      slots: slots.length > 0 ? slots : ['sidebar'],
      permissions,
      defaultEnabled: true,
      isOfficial: false,
      quickActionLabelZh:
        typeof obj.quickActionLabelZh === 'string' ? obj.quickActionLabelZh : undefined,
      quickActionLabelEn:
        typeof obj.quickActionLabelEn === 'string' ? obj.quickActionLabelEn : undefined,
      quickActionUrl,
    },
  };
}
