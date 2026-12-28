import { isLocale, type Locale } from './i18n/types.ts';

export interface Save {
  version: 1;
  localeMode: 'auto' | 'manual';
  manualLocale: Locale | null;
  detectedCountry: string;
  sound: boolean;
  music: boolean;
  pearls: number;
  shells: number;
  /** Màn xa nhất đã mở, dạng "chương-màn". */
  unlockedStage: string;
  stars: Record<string, number>;
  ftueDone: boolean;
}

const KEY = 'crk.save';

export const defaultSave = (): Save => ({
  version: 1,
  localeMode: 'auto',
  manualLocale: null,
  detectedCountry: '',
  sound: true,
  music: true,
  pearls: 120,
  shells: 5,
  unlockedStage: '1-1',
  stars: {},
  ftueDone: false,
});

const count = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

/** Chỉ nhận đúng kiểu; trường hỏng quay về mặc định. */
export function sanitize(raw: unknown): Save {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const s = raw as Record<string, unknown>;
  const stars: Record<string, number> = {};
  if (s.stars && typeof s.stars === 'object')
    for (const [k, v] of Object.entries(s.stars)) stars[k] = Math.min(3, count(v, 0));
  const manual = typeof s.manualLocale === 'string' && isLocale(s.manualLocale) ? s.manualLocale : null;
  return {
    version: 1,
    localeMode: s.localeMode === 'manual' && manual ? 'manual' : 'auto',
    manualLocale: manual,
    detectedCountry: typeof s.detectedCountry === 'string' && /^[A-Z]{2}$/.test(s.detectedCountry) ? s.detectedCountry : '',
    sound: flag(s.sound, d.sound),
    music: flag(s.music, d.music),
    pearls: count(s.pearls, d.pearls),
    shells: count(s.shells, d.shells),
    unlockedStage: typeof s.unlockedStage === 'string' && /^[1-5]-[1-5]$/.test(s.unlockedStage) ? s.unlockedStage : d.unlockedStage,
    stars,
    ftueDone: flag(s.ftueDone, d.ftueDone),
  };
}

let current: Save | null = null;
const listeners = new Set<() => void>();

export function getSave(): Save {
  if (current) return current;
  try {
    current = sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    current = defaultSave();
  }
  return current;
}

function commit(next: Save, persist: () => void) {
  current = next;
  try {
    persist();
  } catch {
    // localStorage bị chặn hoặc đầy: vẫn chơi được bằng bộ nhớ tạm.
  }
  listeners.forEach((fn) => fn());
}

export function updateSave(patch: Partial<Save>) {
  const next = { ...getSave(), ...patch };
  commit(next, () => localStorage.setItem(KEY, JSON.stringify(next)));
}

export function resetSave() {
  commit(defaultSave(), () => localStorage.removeItem(KEY));
}

export function subscribeSave(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export const hasProgress = (s: Save) => s.ftueDone || s.unlockedStage !== '1-1' || Object.keys(s.stars).length > 0;
