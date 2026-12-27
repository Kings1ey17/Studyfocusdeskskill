import { zhCN, type TranslationDict } from './zhCN';

export function useI18n(): {
  t: TranslationDict;
} {
  return { t: zhCN };
}
