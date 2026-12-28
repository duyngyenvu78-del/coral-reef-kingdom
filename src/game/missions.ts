/** Nhiệm Vụ Ngày: 4 nhiệm vụ theo ngày địa phương, tiến độ lấy từ sự kiện của reefEngine. */
import type { Save } from '../storage.ts';
import { ITEM_IDS, type ItemId } from './shopCatalog.ts';
import type { BattleEvent } from './reefTypes.ts';

export type MissionId = 'win' | 'merge' | 'staff' | 'kill' | 'synergy' | 'armor' | 'wipe' | 'abyss';

export const GOALS: Record<MissionId, number> = { win: 2, merge: 10, staff: 2, kill: 35, synergy: 1, armor: 10, wipe: 3, abyss: 1 };

/** Chỉ giao việc người chơi đã đủ sức làm. */
const ELIGIBLE: Partial<Record<MissionId, (s: Save) => boolean>> = {
  synergy: (s) => !!s.stars['1-2'],
  armor: (s) => !!s.stars['1-3'],
  wipe: (s) => !!s.stars['4-4'],
  abyss: (s) => !!s.stars['5-5'],
};

export const MISSION_REWARD = { pearls: 40, shells: 1 };
export const CHEST_REWARD = { pearls: 150, shells: 3 };
/** Số nhiệm vụ phải xong để mở Rương Ngày. */
export const CHEST_NEEDS = 3;

export interface DailyMissions {
  date: string;
  ids: MissionId[];
  progress: Partial<Record<MissionId, number>>;
  claimed: MissionId[];
  chest: boolean;
}

export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const hash = (s: string) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Bộ nhiệm vụ của ngày `date`: giữ nguyên nếu đã sinh, sang ngày mới thì đổi. */
export function missionsFor(save: Save, date = today()): DailyMissions {
  const saved = save.dailyMissions;
  if (saved && saved.date === date && saved.ids.length === 4) return saved;
  const pool = (Object.keys(GOALS) as MissionId[]).filter((id) => ELIGIBLE[id]?.(save) ?? true);
  const ids = pool.map((id) => [hash(date + id), id] as const).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, id]) => id);
  return { date, ids, progress: {}, claimed: [], chest: false };
}

export const done = (m: DailyMissions, id: MissionId) => (m.progress[id] ?? 0) >= GOALS[id];

export const claimable = (m: DailyMissions) => m.ids.filter((id) => done(m, id) && !m.claimed.includes(id));
export const chestReady = (m: DailyMissions) => !m.chest && m.ids.filter((id) => done(m, id)).length >= CHEST_NEEDS;
/** Chấm báo: còn thưởng chưa nhận. */
export const hasClaim = (m: DailyMissions) => claimable(m).length > 0 || chestReady(m);

export type Tally = Partial<Record<MissionId, number>>;

/** Cộng dồn một sự kiện trận vào bộ đếm. `endless`: đang ở Vực Thẳm. */
export function tally(out: Tally, e: BattleEvent, endless: boolean) {
  const add = (id: MissionId) => (out[id] = (out[id] ?? 0) + 1);
  if (e.type === 'won') add('win');
  else if (e.type === 'merge') add('merge');
  else if (e.type === 'vortex' || e.type === 'shield') add('staff');
  else if (e.type === 'death') add('kill');
  else if (e.type === 'synergy') add('synergy');
  else if (e.type === 'armorBreak' || e.type === 'shellBreak') add('armor');
  else if (e.type === 'wipe') add('wipe');
  else if (e.type === 'waveClear' && endless) add('abyss');
}

export function advance(save: Save, counts: Tally): Partial<Save> | null {
  const m = missionsFor(save);
  const progress = { ...m.progress };
  let changed = save.dailyMissions?.date !== m.date;
  for (const id of m.ids) {
    const add = counts[id];
    if (!add || done(m, id)) continue;
    progress[id] = Math.min(GOALS[id], (progress[id] ?? 0) + add);
    changed = true;
  }
  return changed ? { dailyMissions: { ...m, progress } } : null;
}

export function claim(save: Save, ids: MissionId[]): Partial<Save> | null {
  const m = missionsFor(save);
  const ready = claimable(m).filter((id) => ids.includes(id));
  if (!ready.length) return null;
  return {
    pearls: save.pearls + MISSION_REWARD.pearls * ready.length,
    shells: save.shells + MISSION_REWARD.shells * ready.length,
    dailyMissions: { ...m, claimed: [...m.claimed, ...ready] },
  };
}

export function claimChest(save: Save, random = Math.random): { item: ItemId; patch: Partial<Save> } | null {
  const m = missionsFor(save);
  if (!chestReady(m)) return null;
  const item = ITEM_IDS[Math.floor(random() * ITEM_IDS.length)];
  return {
    item,
    patch: {
      pearls: save.pearls + CHEST_REWARD.pearls,
      shells: save.shells + CHEST_REWARD.shells,
      consumables: { ...save.consumables, [item]: save.consumables[item] + 1 },
      dailyMissions: { ...m, chest: true },
    },
  };
}
