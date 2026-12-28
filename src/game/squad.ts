/** Mở khoá quân và đội hình 4 ô. Quân mở khoá suy ra từ tiến trình, chỉ đội hình là được lưu. */
import type { UnitKind } from './reefTypes.ts';
import { SQUAD_SIZE, STARTERS, UNIT_KINDS, UNLOCK_CHAPTER } from './reefUnits.ts';

interface Progress {
  chapterClearCount: Record<string, number>;
  stars: Record<string, number>;
}

export const unitUnlocked = (p: Progress, kind: UnitKind) => {
  const chapter = UNLOCK_CHAPTER[kind];
  return !chapter || (p.chapterClearCount[chapter] ?? 0) > 0 || !!p.stars[`${chapter}-5`];
};

/** Đội hình luôn đủ 4 quân khác nhau đã mở; thiếu thì bù bằng quân gốc. */
export function cleanLoadout(v: unknown, p: Progress): UnitKind[] {
  const picked = Array.isArray(v) ? v.filter((k): k is UnitKind => UNIT_KINDS.includes(k as UnitKind) && unitUnlocked(p, k as UnitKind)) : [];
  return [...new Set([...picked, ...STARTERS])].slice(0, SQUAD_SIZE);
}

/** Đội hình mang vào trận. Đúng 4 quân gốc thì trả null: mỗi màn dùng đội hình dạy chơi như cũ. */
export const rosterOf = (s: Progress & { loadout: UnitKind[] }): UnitKind[] | null => {
  const squad = cleanLoadout(s.loadout, s);
  return squad.every((k) => STARTERS.includes(k)) ? null : squad;
};

/** Đặt `kind` vào ô `slot`; quân đang ở đội thì hai ô đổi chỗ. */
export function equip(loadout: UnitKind[], slot: number, kind: UnitKind): UnitKind[] {
  const next = [...loadout];
  const at = next.indexOf(kind);
  if (at >= 0) next[at] = next[slot];
  next[slot] = kind;
  return next;
}
