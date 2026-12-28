import type { BlessingId, Level, SynergyId, Tag, UnitKind } from './reefTypes.ts';

export interface Blessing {
  id: BlessingId;
  tag: Tag;
  /** Số lần tối đa được chọn trong một màn. */
  max: number;
  /** Thẻ chỉ xuất hiện khi màn có cơ chế liên quan. */
  when?: (level: Level) => boolean;
  /** Thẻ riêng của quân: đội tự chọn phải có một trong số này. */
  needs?: UnitKind[];
}

export const BLESSINGS: Blessing[] = [
  { id: 'haste', tag: 'tide', max: 2 },
  { id: 'bounceRay', tag: 'light', max: 1, needs: ['seahorse'] },
  { id: 'frostBubble', tag: 'frost', max: 1, needs: ['octopus', 'turtle'] },
  { id: 'armorHammer', tag: 'hammer', max: 1 },
  { id: 'coralArmor', tag: 'tide', max: 2 },
  { id: 'pearlRain', tag: 'pearl', max: 9 },
  { id: 'gateHeal', tag: 'pearl', max: 9 },
  { id: 'fastCharge', tag: 'light', max: 1 },
  { id: 'wideInk', tag: 'frost', max: 1, needs: ['octopus'] },
  { id: 'waveCrit', tag: 'hammer', max: 1 },
  { id: 'bigVortex', tag: 'tide', max: 1 },
  { id: 'twinShell', tag: 'pearl', max: 1, when: (l) => l.shells.length > 0 },
  { id: 'counterSpike', tag: 'hammer', max: 1 },
  { id: 'gateFrost', tag: 'frost', max: 1 },
  { id: 'forkRay', tag: 'light', max: 1, needs: ['seahorse'] },
  { id: 'quakeHammer', tag: 'hammer', max: 1, needs: ['lobster'] },
  { id: 'tideCall', tag: 'tide', max: 1, when: (l) => l.tide !== 'none' },
];

export const BLESSING = Object.fromEntries(BLESSINGS.map((b) => [b.id, b])) as Record<BlessingId, Blessing>;

/** Gom đủ thẻ của mọi hệ trong `needs` thì Hợp Kích tự bật. */
export const SYNERGIES: { id: SynergyId; needs: [Tag, Tag] }[] = [
  { id: 'frostRay', needs: ['light', 'frost'] },
  { id: 'thunderHammer', needs: ['hammer', 'light'] },
  { id: 'inkStorm', needs: ['frost', 'tide'] },
  { id: 'coralReflect', needs: ['hammer', 'pearl'] },
];

export const tagsOf = (taken: readonly BlessingId[]) => [...new Set(taken.map((id) => BLESSING[id].tag))];

export const synergiesOf = (taken: readonly BlessingId[]) => {
  const tags = new Set(taken.map((id) => BLESSING[id].tag));
  return SYNERGIES.filter((s) => s.needs.every((t) => tags.has(t))).map((s) => s.id);
};

export function offerBlessings(taken: readonly BlessingId[], rng: () => number, level: Level, roster: UnitKind[] | null = null): BlessingId[] {
  const pool = BLESSINGS.filter((b) => (b.when?.(level) ?? true) && (!roster || !b.needs || b.needs.some((k) => roster.includes(k))) && taken.filter((id) => id === b.id).length < b.max).map((b) => b.id);
  const picks: BlessingId[] = [];
  while (picks.length < 3 && pool.length) picks.push(...pool.splice(Math.floor(rng() * pool.length), 1));
  return picks;
}
