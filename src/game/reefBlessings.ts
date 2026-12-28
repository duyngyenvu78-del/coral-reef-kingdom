import type { BlessingId, SynergyId, Tag } from './reefTypes.ts';

export interface Blessing {
  id: BlessingId;
  tag: Tag;
  /** Số lần tối đa được chọn trong một màn. */
  max: number;
}

export const BLESSINGS: Blessing[] = [
  { id: 'haste', tag: 'tide', max: 2 },
  { id: 'bounceRay', tag: 'light', max: 1 },
  { id: 'frostBubble', tag: 'frost', max: 1 },
  { id: 'armorHammer', tag: 'hammer', max: 1 },
  { id: 'coralArmor', tag: 'tide', max: 2 },
  { id: 'pearlRain', tag: 'pearl', max: 9 },
  { id: 'gateHeal', tag: 'pearl', max: 9 },
  { id: 'fastCharge', tag: 'light', max: 1 },
  { id: 'wideInk', tag: 'frost', max: 1 },
  { id: 'waveCrit', tag: 'hammer', max: 1 },
];

export const BLESSING = Object.fromEntries(BLESSINGS.map((b) => [b.id, b])) as Record<BlessingId, Blessing>;

/** Gom đủ thẻ của mọi hệ trong `needs` thì Hợp Kích tự bật. Thêm Hợp Kích = thêm một dòng. */
export const SYNERGIES: { id: SynergyId; needs: Tag[] }[] = [
  { id: 'frostRay', needs: ['light', 'frost'] },
  { id: 'thunderHammer', needs: ['hammer', 'light'] },
];

export const tagsOf = (taken: readonly BlessingId[]) => [...new Set(taken.map((id) => BLESSING[id].tag))];

export const synergiesOf = (taken: readonly BlessingId[]) => {
  const tags = new Set(taken.map((id) => BLESSING[id].tag));
  return SYNERGIES.filter((s) => s.needs.every((t) => tags.has(t))).map((s) => s.id);
};

export function offerBlessings(taken: readonly BlessingId[], rng: () => number): BlessingId[] {
  const pool = BLESSINGS.filter((b) => taken.filter((id) => id === b.id).length < b.max).map((b) => b.id);
  const picks: BlessingId[] = [];
  while (picks.length < 3 && pool.length) picks.push(...pool.splice(Math.floor(rng() * pool.length), 1));
  return picks;
}
