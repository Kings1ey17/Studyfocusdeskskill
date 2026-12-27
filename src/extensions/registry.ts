import type { ExtensionManifest } from '../types/workspace';
import type { CustomExtensionValidationResult } from './types';

export const OFFICIAL_EXTENSIONS: ExtensionManifest[] = [
  {
    id: 'furniture-studio',
    nameZh: '家具与桌面摆件工坊',
    descriptionZh: '切换窗外风景、建筑窗框、桌板与桌垫材质、电脑/水杯/笔盒样式，以及管理台灯、绿植、黑胶唱片机、打盹小猫等桌面摆件。',
    version: '2.0.0',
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
    descriptionZh: '在书桌左侧呈现 3 枚可自定义 IANA 时区与外观（烟色胶囊 / 极简指针 / 翻页数字）的地区小时钟。',
    version: '2.0.0',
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
    descriptionZh: '点击桌上笔盒快速记一笔，或进入三合一创作空间：思维导图、自由绘图白板与 Markdown 实时笔记。',
    version: '2.0.0',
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
    descriptionZh: '水杯随杯型呈现局部液面涟漪、微气泡、热茶白雾或呼吸光环，点击记录饮水杯数并支持 20-20-20 护眼提醒。',
    version: '2.0.0',
    author: 'Studyfocusdeskskill',
    category: 'wellness',
    icon: 'droplets',
    slots: ['desk'],
    permissions: ['audio:chime', 'notification:optional'],
    defaultEnabled: true,
    isOfficial: true,
    settingsRoute: 'settings',
  },
  {
    id: 'ambient-soundscape',
    nameZh: '离线白噪音混音台',
    descriptionZh: '纯 Web Audio API 实时合成窗外细雨、山谷松风、壁炉柴火与书咖环境音，支持独立音量调节与专注模式自动联动。',
    version: '2.0.0',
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
    descriptionZh: '真实记录每日专注时长、连续打卡轨迹、近 7 天柱状分布与各模式投入占比（支持按需体验演示数据）。',
    version: '2.0.0',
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
    descriptionZh: '参考 Raycast 的烟色磨砂快捷键启动器，一键切换页面、控制番茄钟、打开大面板、更换窗景或快速添加待办。',
    version: '2.0.0',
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
    return { valid: false, error: 'JSON 格式无效，请检查语法' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: '扩展清单必须是 JSON 对象' };
  }

  const obj = parsed as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const nameZh =
    typeof obj.nameZh === 'string' && obj.nameZh.trim()
      ? obj.nameZh.trim()
      : typeof obj.nameEn === 'string'
        ? obj.nameEn.trim()
        : '';
  const descriptionZh =
    typeof obj.descriptionZh === 'string' && obj.descriptionZh.trim()
      ? obj.descriptionZh.trim()
      : typeof obj.descriptionEn === 'string'
        ? obj.descriptionEn.trim()
        : '';
  const version = typeof obj.version === 'string' ? obj.version.trim() : '1.0.0';
  const author = typeof obj.author === 'string' ? obj.author.trim() : '社区贡献';

  if (!ID_REGEX.test(id)) {
    return {
      valid: false,
      error: 'id 需为 3-49 位小写字母、数字、连字符或下划线',
    };
  }
  if (OFFICIAL_EXTENSIONS.some((ext) => ext.id === id)) {
    return {
      valid: false,
      error: 'id 与官方内置扩展冲突',
    };
  }
  if (!nameZh) {
    return { valid: false, error: '请填写扩展名称 nameZh' };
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
      nameZh,
      descriptionZh: descriptionZh || '用户导入的自定义学习工作台扩展',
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
      quickActionUrl,
    },
  };
}
