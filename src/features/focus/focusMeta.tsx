import {
  BookOpen,
  Brain,
  Coffee,
  Compass,
  Flame,
  Headphones,
  Moon,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { FocusIconKey } from '../../types/workspace';

export interface FocusIconOption {
  key: FocusIconKey;
  Icon: LucideIcon;
  labelZh: string;
  labelEn: string;
}

export const FOCUS_ICON_OPTIONS: FocusIconOption[] = [
  { key: 'brain', Icon: Brain, labelZh: '深度思考', labelEn: 'Brain' },
  { key: 'sparkles', Icon: Sparkles, labelZh: '星光', labelEn: 'Sparkles' },
  { key: 'book', Icon: BookOpen, labelZh: '阅读', labelEn: 'Reading' },
  { key: 'coffee', Icon: Coffee, labelZh: '休息', labelEn: 'Coffee' },
  { key: 'moon', Icon: Moon, labelZh: '夜读', labelEn: 'Moon' },
  { key: 'flame', Icon: Flame, labelZh: '冲刺', labelEn: 'Flame' },
  { key: 'headphones', Icon: Headphones, labelZh: '沉浸音频', labelEn: 'Headphones' },
  { key: 'compass', Icon: Compass, labelZh: '探索', labelEn: 'Compass' },
];

export const FOCUS_ICON_MAP: Record<FocusIconKey, LucideIcon> = {
  brain: Brain,
  sparkles: Sparkles,
  book: BookOpen,
  coffee: Coffee,
  moon: Moon,
  flame: Flame,
  headphones: Headphones,
  compass: Compass,
};

/** Calm, muted nature-inspired swatches — intentionally no neon or purple hues. */
export const FOCUS_COLOR_SWATCHES: Array<{ hex: string; labelZh: string; labelEn: string }> = [
  { hex: '#5b8def', labelZh: '雾蓝', labelEn: 'Mist Blue' },
  { hex: '#4f7da8', labelZh: '湖钢蓝', labelEn: 'Slate Blue' },
  { hex: '#5fa378', labelZh: '竹青', labelEn: 'Bamboo Jade' },
  { hex: '#6b9080', labelZh: '苔绿', labelEn: 'Sage Green' },
  { hex: '#d9913b', labelZh: '琥珀金', labelEn: 'Amber Gold' },
  { hex: '#de8352', labelZh: '落日陶', labelEn: 'Sunset Clay' },
  { hex: '#c97e91', labelZh: '樱灰粉', labelEn: 'Sakura Rose' },
  { hex: '#7d8597', labelZh: '岩灰', labelEn: 'Stone Gray' },
];

export function FocusModeIcon({
  iconKey,
  className,
  style,
}: {
  iconKey: FocusIconKey;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = FOCUS_ICON_MAP[iconKey] ?? Sparkles;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
