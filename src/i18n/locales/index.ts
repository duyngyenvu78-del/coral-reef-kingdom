import type { Locale } from '../types.ts';
import en, { type Messages } from './en.ts';

/** Tiếng Anh nằm sẵn trong bundle (dự phòng khi mạng lỗi); 11 ngôn ngữ kia là chunk riêng. */
const LOADERS: Record<Exclude<Locale, 'en'>, () => Promise<{ default: Messages }>> = {
  vi: () => import('./vi.ts'),
  ja: () => import('./ja.ts'),
  ko: () => import('./ko.ts'),
  'zh-CN': () => import('./zh-CN.ts'),
  'zh-TW': () => import('./zh-TW.ts'),
  th: () => import('./th.ts'),
  id: () => import('./id.ts'),
  fr: () => import('./fr.ts'),
  de: () => import('./de.ts'),
  es: () => import('./es.ts'),
  pt: () => import('./pt.ts'),
};

/** Nạp bản dịch; tải lỗi thì trả tiếng Anh. */
export async function loadMessages(locale: Locale): Promise<Messages> {
  if (locale === 'en') return en;
  try {
    return (await LOADERS[locale]()).default;
  } catch {
    return en;
  }
}
