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
}

export const FOCUS_ICON_OPTIONS: FocusIconOption[] = [
  { key: 'brain', Icon: Brain, labelZh: '深度思考' },
  { key: 'sparkles', Icon: Sparkles, labelZh: '星光' },
  { key: 'book', Icon: BookOpen, labelZh: '阅读' },
  { key: 'coffee', Icon: Coffee, labelZh: '休息' },
  { key: 'moon', Icon: Moon, labelZh: '夜读' },
  { key: 'flame', Icon: Flame, labelZh: '冲刺' },
  { key: 'headphones', Icon: Headphones, labelZh: '沉浸音频' },
  { key: 'compass', Icon: Compass, labelZh: '探索' },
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

export const FOCUS_COLOR_SWATCHES: Array<{ hex: string; labelZh: string }> = [
  { hex: '#6b94e8', labelZh: '雾蓝' },
  { hex: '#4f7da8', labelZh: '湖钢蓝' },
  { hex: '#63a87d', labelZh: '竹青' },
  { hex: '#6b9080', labelZh: '苔绿' },
  { hex: '#d9913b', labelZh: '琥珀金' },
  { hex: '#e08959', labelZh: '落日陶' },
  { hex: '#cc8296', labelZh: '樱灰粉' },
  { hex: '#7d8597', labelZh: '岩灰' },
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
