/** Bảng giá và danh mục Cửa Hàng. Thuần dữ liệu, dùng chung cho game và scripts/battle-sim.mjs. */
export type ItemId = 'hammer' | 'star' | 'charge' | 'shield';
export type SkinKind = 'board' | 'unit' | 'fx';
export type BoardSkin = 'sunrise' | 'pearlBay' | 'kelp' | 'crystalIce' | 'neon' | 'goldCity';
export type UnitSkin = 'ocean' | 'amber' | 'quartz' | 'festival' | 'solar';
export type FxSkin = 'bubble' | 'blossom' | 'meteor' | 'jade' | 'aurora';
export type PremiumId = 'noAds' | 'pearlSack' | 'quickStaff' | 'abyssStarter' | 'artBundle';

export interface Price {
  currency: 'pearls' | 'shells';
  amount: number;
}
const pearls = (amount: number): Price => ({ currency: 'pearls', amount });
const shells = (amount: number): Price => ({ currency: 'shells', amount });

export const ITEM_IDS: ItemId[] = ['hammer', 'star', 'charge', 'shield'];
export const ITEM_PRICES: Record<ItemId, { qty: 1 | 3; price: Price }[]> = {
  hammer: [{ qty: 1, price: pearls(90) }, { qty: 3, price: pearls(240) }],
  star: [{ qty: 1, price: shells(4) }, { qty: 3, price: shells(10) }],
  charge: [{ qty: 1, price: pearls(80) }, { qty: 3, price: pearls(210) }],
  shield: [{ qty: 1, price: pearls(100) }, { qty: 3, price: pearls(270) }],
};

export interface Skin {
  id: BoardSkin | UnitSkin | FxSkin;
  kind: SkinKind;
  /** null + premium = chỉ mở bằng ProMax; null thường = có sẵn. */
  price: Price | null;
  premium?: boolean;
  /** Mở được bằng cách xem đủ số video. */
  videos?: number;
}

export const SKINS: Skin[] = [
  { id: 'sunrise', kind: 'board', price: null },
  { id: 'pearlBay', kind: 'board', price: shells(10) },
  { id: 'kelp', kind: 'board', price: shells(18) },
  { id: 'crystalIce', kind: 'board', price: shells(28), videos: 3 },
  { id: 'neon', kind: 'board', price: shells(35) },
  { id: 'goldCity', kind: 'board', price: null, premium: true },
  { id: 'ocean', kind: 'unit', price: null },
  { id: 'amber', kind: 'unit', price: shells(12) },
  { id: 'quartz', kind: 'unit', price: shells(24) },
  { id: 'festival', kind: 'unit', price: shells(30) },
  { id: 'solar', kind: 'unit', price: null, premium: true },
  { id: 'bubble', kind: 'fx', price: null },
  { id: 'blossom', kind: 'fx', price: shells(8) },
  { id: 'meteor', kind: 'fx', price: shells(20) },
  { id: 'jade', kind: 'fx', price: shells(32) },
  { id: 'aurora', kind: 'fx', price: null, premium: true },
];

export const skinById = (id: string) => SKINS.find((s) => s.id === id);
export const isFreeSkin = (s: Skin) => !s.price && !s.premium;

export const PREMIUM_IDS: PremiumId[] = ['noAds', 'pearlSack', 'quickStaff', 'abyssStarter', 'artBundle'];
export const ART_BUNDLE: Skin['id'][] = ['goldCity', 'solar', 'aurora'];
export const STARTER_PACK = { pearls: 400, shells: 20, each: 2 };

/** Quà xem video. */
export const FREE_PEARLS = 60;
export const FREE_SHELLS = 2;

export const EXCHANGE = [
  { id: 'toShells', give: pearls(200), get: shells(3) },
  { id: 'toPearls', give: shells(5), get: pearls(220) },
] as const;

/** Rương San Hô: giá, khoảng phần thưởng và tỷ lệ công bố đúng như cách rút. */
export const CHEST = {
  price: shells(8),
  pearls: [80, 220],
  shells: { low: [1, 3], high: [4, 6], highChance: 0.3 },
  twoItemChance: 0.3,
} as const;

// ── Nâng cấp vĩnh viễn ──
export const MAX_LEVEL = 10;
export const LEVEL_BONUS = 0.045;
const UPGRADE_PEARLS = [60, 90, 130, 180, 240, 310, 390, 480, 600];
const UPGRADE_SHELLS = [1, 2, 2, 3, 4, 5, 6, 8, 10];

/** Giá để lên từ cấp `level` sang cấp kế; null khi đã tối đa. */
export const upgradeCost = (level: number) =>
  level >= MAX_LEVEL ? null : { pearls: UPGRADE_PEARLS[level - 1], shells: UPGRADE_SHELLS[level - 1] };
export const upgradeFactor = (level = 1) => 1 + LEVEL_BONUS * (Math.min(MAX_LEVEL, Math.max(1, level)) - 1);
