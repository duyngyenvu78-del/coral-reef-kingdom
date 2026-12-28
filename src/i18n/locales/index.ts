import vi from './vi.ts';
import en from './en.ts';
import ja from './ja.ts';
import ko from './ko.ts';
import zhCN from './zh-CN.ts';
import zhTW from './zh-TW.ts';
import th from './th.ts';
import id from './id.ts';
import fr from './fr.ts';
import de from './de.ts';
import es from './es.ts';
import pt from './pt.ts';
import type { Messages } from './en.ts';
import type { Locale } from '../types.ts';

export const MESSAGES: Record<Locale, Messages> = {
  vi,
  en,
  ja,
  ko,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  th,
  id,
  fr,
  de,
  es,
  pt,
};
