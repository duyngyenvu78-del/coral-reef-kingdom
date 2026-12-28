import type { DailyMissions, MissionId } from './game/missions.ts';
import { ITEM_IDS, MAX_LEVEL, isFreeSkin, skinById, type BoardSkin, type FxSkin, type ItemId, type SkinKind, type UnitSkin } from './game/shopCatalog.ts';
import { FINAL_STAGE, levelById, nextStage } from './game/reefWaves.ts';
import { STARTERS } from './game/reefUnits.ts';
import { cleanLoadout } from './game/squad.ts';
import type { UnitKind } from './game/reefTypes.ts';
import { isActiveBattle, type ActiveBattle } from './game/snapshot.ts';
import { isLocale, type Locale } from './i18n/types.ts';

export interface Save {
  version: 5;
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
  bestEndlessWave: number;
  /** Đã mở Vực Thẳm Vô Tận. */
  abyssUnlocked: boolean;
  chapterClearCount: Record<string, number>;
  unitUpgrades: Record<string, number>;
  /** 4 quân mang ra trận, theo thứ tự ô. */
  loadout: UnitKind[];
  consumables: Record<ItemId, number>;
  ownedSkinIds: string[];
  equippedBoardSkin: BoardSkin;
  equippedUnitSkin: UnitSkin;
  equippedMergeFx: FxSkin;
  noAds: boolean;
  perks: { pearlSack: boolean; quickStaff: boolean; abyssStarter: boolean };
  dailyMissions: DailyMissions | null;
  /** Số video đã xem trong ngày, theo vị trí đặt. */
  adDailyCounts: { date: string; counts: Record<string, number> };
  skinAdProgress: Record<string, number>;
  /** Skin đủ tiền mua mà người chơi đã thấy trong Shop: không chấm báo lại. */
  seenOffers: string[];
  /** Trận đang dở, để "Chơi tiếp" nối lại đúng đợt sóng. */
  activeBattle: ActiveBattle | null;
}

const KEY = 'crk.save';

export const defaultSave = (): Save => ({
  version: 5,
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
  bestEndlessWave: 0,
  abyssUnlocked: false,
  chapterClearCount: {},
  unitUpgrades: {},
  loadout: [...STARTERS],
  consumables: { hammer: 0, star: 0, charge: 0, shield: 0 },
  ownedSkinIds: [],
  equippedBoardSkin: 'sunrise',
  equippedUnitSkin: 'ocean',
  equippedMergeFx: 'bubble',
  noAds: false,
  perks: { pearlSack: false, quickStaff: false, abyssStarter: false },
  dailyMissions: null,
  adDailyCounts: { date: '', counts: {} },
  skinAdProgress: {},
  seenOffers: [],
  activeBattle: null,
});

const count = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

const counts = (v: unknown, max = Infinity) => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) out[k] = Math.min(max, count(n, 0));
  return out;
};

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const record = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Skin đang đeo phải đúng loại và đã sở hữu, không thì về mặc định. */
function equipped<T extends string>(v: unknown, kind: SkinKind, owned: string[], fallback: T): T {
  const skin = typeof v === 'string' ? skinById(v) : undefined;
  return skin && skin.kind === kind && (isFreeSkin(skin) || owned.includes(skin.id)) ? (v as T) : fallback;
}

/** Màn đã mở; đã thắng nó mà nay có màn kế (cập nhật thêm chương) thì mở luôn màn kế. */
function unlocked(v: unknown, stars: Record<string, number>) {
  if (typeof v !== 'string' || v === 'endless' || !levelById(v)) return '1-1';
  let stage = v;
  while (stars[stage] && nextStage(stage)) stage = nextStage(stage);
  return stage;
}

function missions(v: unknown): DailyMissions | null {
  const m = record(v);
  if (typeof m.date !== 'string') return null;
  return { date: m.date, ids: strings(m.ids) as MissionId[], progress: counts(m.progress), claimed: strings(m.claimed) as MissionId[], chest: flag(m.chest, false) };
}

/** Chỉ nhận đúng kiểu; trường hỏng quay về mặc định. Bản lưu v1–v4 được nâng lên v5, giữ nguyên dữ liệu cũ. */
export function sanitize(raw: unknown): Save {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const s = raw as Record<string, unknown>;
  const manual = typeof s.manualLocale === 'string' && isLocale(s.manualLocale) ? s.manualLocale : null;
  const owned = [...new Set([...strings(s.ownedSkinIds), ...strings(s.unlockedSkinIds)])];
  const consumables = record(s.consumables);
  const perks = record(s.perks);
  const ads = record(s.adDailyCounts);
  const stars = counts(s.stars, 3);
  return {
    version: 5,
    localeMode: s.localeMode === 'manual' && manual ? 'manual' : 'auto',
    manualLocale: manual,
    detectedCountry: typeof s.detectedCountry === 'string' && /^[A-Z]{2}$/.test(s.detectedCountry) ? s.detectedCountry : '',
    sound: flag(s.sound, d.sound),
    music: flag(s.music, d.music),
    pearls: count(s.pearls, d.pearls),
    shells: count(s.shells, d.shells),
    unlockedStage: unlocked(s.unlockedStage, stars),
    stars,
    ftueDone: flag(s.ftueDone, d.ftueDone),
    bestEndlessWave: count(s.bestEndlessWave, 0),
    // Trước v5, thắng 5-5 là mở Vực Thẳm: giữ nguyên quyền cho người chơi cũ.
    abyssUnlocked: flag(s.abyssUnlocked, false) || !!stars[FINAL_STAGE] || (count(s.version, 0) < 5 && (!!stars['5-5'] || count(s.bestEndlessWave, 0) > 0)),
    chapterClearCount: counts(s.chapterClearCount),
    unitUpgrades: counts(s.unitUpgrades, MAX_LEVEL),
    loadout: cleanLoadout(s.loadout, { stars, chapterClearCount: counts(s.chapterClearCount) }),
    consumables: Object.fromEntries(ITEM_IDS.map((id) => [id, count(consumables[id], 0)])) as Save['consumables'],
    ownedSkinIds: owned,
    equippedBoardSkin: equipped(s.equippedBoardSkin, 'board', owned, d.equippedBoardSkin),
    equippedUnitSkin: equipped(s.equippedUnitSkin, 'unit', owned, d.equippedUnitSkin),
    equippedMergeFx: equipped(s.equippedMergeFx, 'fx', owned, d.equippedMergeFx),
    noAds: flag(s.noAds, false),
    perks: { pearlSack: flag(perks.pearlSack, false), quickStaff: flag(perks.quickStaff, false), abyssStarter: flag(perks.abyssStarter, false) },
    dailyMissions: missions(s.dailyMissions),
    adDailyCounts: { date: typeof ads.date === 'string' ? ads.date : '', counts: counts(ads.counts) },
    skinAdProgress: counts(s.skinAdProgress),
    seenOffers: strings(s.seenOffers),
    activeBattle: isActiveBattle(s.activeBattle) ? s.activeBattle : null,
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
