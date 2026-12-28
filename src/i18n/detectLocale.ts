import { localeForCountry } from './countryMap.ts';
import { isLocale, LOCALES, type Locale } from './types.ts';

export const GEO_TIMEOUT_MS = 1500;
const GEO_ENDPOINT: string =
  (typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_GEO_ENDPOINT : '') || '/api/geo';

export function matchNavigator(languages: readonly string[]): Locale | null {
  for (const raw of languages) {
    const [lang, ...rest] = raw.toLowerCase().replace(/_/g, '-').split('-');
    if (lang === 'zh') {
      if (rest.includes('hans')) return 'zh-CN';
      return rest.some((p) => ['hant', 'tw', 'hk', 'mo'].includes(p)) ? 'zh-TW' : 'zh-CN';
    }
    const code = lang === 'in' ? 'id' : lang;
    if (isLocale(code)) return code;
  }
  return null;
}

export function readUrlOverride(search: string): { lang: Locale | null; country: string } {
  const q = new URLSearchParams(search);
  const lang = (q.get('lang') ?? '').toLowerCase();
  const country = (q.get('country') ?? '').toUpperCase();
  return {
    lang: LOCALES.find((l) => l.toLowerCase() === lang) ?? null,
    country: /^[A-Z]{2}$/.test(country) ? country : '',
  };
}

/** Hỏi /api/geo; mọi lỗi (timeout, mạng, JSON hỏng) đều trả chuỗi rỗng. */
export async function fetchCountry(
  fetcher: typeof fetch = fetch,
  endpoint = GEO_ENDPOINT,
  timeoutMs = GEO_TIMEOUT_MS,
): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<string>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve('');
    }, timeoutMs);
  });
  const request = (async () => {
    const res = await fetcher(endpoint, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) return '';
    const data = (await res.json()) as { country?: unknown };
    const code = typeof data.country === 'string' ? data.country.toUpperCase() : '';
    return /^[A-Z]{2}$/.test(code) ? code : '';
  })().catch(() => '');
  try {
    return await Promise.race([request, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export interface DetectInput {
  mode: 'auto' | 'manual';
  manualLocale: Locale | null;
  search: string;
  languages: readonly string[];
  getCountry?: () => Promise<string>;
}

export interface Detection {
  locale: Locale;
  source: 'url' | 'manual' | 'geo' | 'navigator' | 'fallback';
  /** Mã vùng phát hiện được ('' nếu không biết). */
  country: string;
  /** true khi mã vùng đến từ ?country= (không được lưu lại). */
  simulated: boolean;
}

/** ?lang (test) → chọn tay → vị trí (?country hoặc /api/geo) → trình duyệt → en. */
export async function detectLocale(input: DetectInput): Promise<Detection> {
  const url = readUrlOverride(input.search);
  const simulated = url.country !== '';
  if (url.lang) return { locale: url.lang, source: 'url', country: url.country, simulated };
  if (input.mode === 'manual' && input.manualLocale)
    return { locale: input.manualLocale, source: 'manual', country: url.country, simulated };

  const country = url.country || (await (input.getCountry ?? fetchCountry)().catch(() => ''));
  const byGeo = country ? localeForCountry(country) : null;
  if (byGeo) return { locale: byGeo, source: 'geo', country, simulated };
  const byNav = matchNavigator(input.languages);
  return byNav
    ? { locale: byNav, source: 'navigator', country, simulated }
    : { locale: 'en', source: 'fallback', country, simulated };
}
