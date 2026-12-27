import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { zhCN, type TranslationDict } from './zhCN';
import { enUS } from './enUS';

export function useI18n(): {
  lang: 'zh-CN' | 'en-US';
  t: TranslationDict;
  isZh: boolean;
} {
  const lang = useWorkspaceStore((s) => s.settings.language);
  return {
    lang,
    t: lang === 'en-US' ? enUS : zhCN,
    isZh: lang !== 'en-US',
  };
}
