/** Mua, trang bị, nâng cấp: hàm thuần nhận bản lưu, trả về phần cần ghi (null = không hợp lệ). */
import type { Save } from '../storage.ts';
import { UNIT_KINDS } from './reefUnits.ts';
import { unitUnlocked } from './squad.ts';
import type { UnitKind } from './reefTypes.ts';
import {
  ART_BUNDLE, CHEST, EXCHANGE, ITEM_IDS, ITEM_PRICES, SKINS, STARTER_PACK, isFreeSkin, skinById, upgradeCost,
  type ItemId, type PremiumId, type Price, type Skin,
} from './shopCatalog.ts';

export const afford = (s: Save, price: Price) => s[price.currency] >= price.amount;
const pay = (s: Save, price: Price): Partial<Save> => ({ [price.currency]: s[price.currency] - price.amount });

export const owns = (s: Save, id: Skin['id']) => {
  const skin = skinById(id);
  return !!skin && (isFreeSkin(skin) || s.ownedSkinIds.includes(id));
};

export const equippedKey = { board: 'equippedBoardSkin', unit: 'equippedUnitSkin', fx: 'equippedMergeFx' } as const;

export function equip(s: Save, id: Skin['id']): Partial<Save> | null {
  const skin = skinById(id);
  return skin && owns(s, id) ? { [equippedKey[skin.kind]]: id } : null;
}

/** Mua xong trang bị luôn. */
export function buySkin(s: Save, id: Skin['id']): Partial<Save> | null {
  const skin = skinById(id);
  if (!skin?.price || owns(s, id) || !afford(s, skin.price)) return null;
  return { ...pay(s, skin.price), ownedSkinIds: [...s.ownedSkinIds, id], [equippedKey[skin.kind]]: id };
}

export function watchSkin(s: Save, id: Skin['id']): Partial<Save> | null {
  const skin = skinById(id);
  if (!skin?.videos || owns(s, id)) return null;
  const seen = (s.skinAdProgress[id] ?? 0) + 1;
  return {
    skinAdProgress: { ...s.skinAdProgress, [id]: seen },
    ...(seen >= skin.videos ? { ownedSkinIds: [...s.ownedSkinIds, id], [equippedKey[skin.kind]]: id } : null),
  };
}

export function buyItem(s: Save, item: ItemId, qty: number): Partial<Save> | null {
  const offer = ITEM_PRICES[item].find((o) => o.qty === qty);
  if (!offer || !afford(s, offer.price)) return null;
  return { ...pay(s, offer.price), consumables: { ...s.consumables, [item]: s.consumables[item] + qty } };
}

export function exchange(s: Save, id: (typeof EXCHANGE)[number]['id']): Partial<Save> | null {
  const deal = EXCHANGE.find((d) => d.id === id);
  if (!deal || !afford(s, deal.give)) return null;
  return { [deal.give.currency]: s[deal.give.currency] - deal.give.amount, [deal.get.currency]: s[deal.get.currency] + deal.get.amount };
}

export interface Loot {
  pearls: number;
  shells: number;
  items: ItemId[];
}

export function openChest(s: Save, random = Math.random): { loot: Loot; patch: Partial<Save> } | null {
  if (!afford(s, CHEST.price)) return null;
  const between = ([a, b]: readonly number[]) => a + Math.floor(random() * (b - a + 1));
  const loot: Loot = {
    pearls: between(CHEST.pearls),
    shells: between(random() < CHEST.shells.highChance ? CHEST.shells.high : CHEST.shells.low),
    items: Array.from({ length: random() < CHEST.twoItemChance ? 2 : 1 }, () => ITEM_IDS[Math.floor(random() * ITEM_IDS.length)]),
  };
  const consumables = { ...s.consumables };
  for (const item of loot.items) consumables[item]++;
  return { loot, patch: { pearls: s.pearls + loot.pearls, shells: s.shells - CHEST.price.amount + loot.shells, consumables } };
}

export const premiumOwned = (s: Save, id: PremiumId) =>
  id === 'noAds' ? s.noAds : id === 'artBundle' ? ART_BUNDLE.every((skin) => s.ownedSkinIds.includes(skin)) : s.perks[id];

/** Gói ProMax: bản web chỉ mô phỏng, không thu tiền. */
export function grantPremium(s: Save, id: PremiumId | Skin['id']): Partial<Save> | null {
  const skin = skinById(id);
  if (skin) {
    if (!skin.premium || owns(s, skin.id)) return null;
    return { ownedSkinIds: [...s.ownedSkinIds, skin.id], [equippedKey[skin.kind]]: skin.id };
  }
  const pack = id as PremiumId;
  if (premiumOwned(s, pack)) return null;
  if (pack === 'noAds') return { noAds: true };
  if (pack === 'artBundle') return { ownedSkinIds: [...new Set([...s.ownedSkinIds, ...ART_BUNDLE])] };
  const perks = { ...s.perks, [pack]: true };
  if (pack !== 'abyssStarter') return { perks };
  const consumables = { ...s.consumables };
  for (const item of ITEM_IDS) consumables[item] += STARTER_PACK.each;
  return { perks, consumables, pearls: s.pearls + STARTER_PACK.pearls, shells: s.shells + STARTER_PACK.shells };
}

export const levelOf = (s: Save, kind: UnitKind) => s.unitUpgrades[kind] ?? 1;

export function upgrade(s: Save, kind: UnitKind): Partial<Save> | null {
  const level = levelOf(s, kind);
  const cost = upgradeCost(level);
  if (!UNIT_KINDS.includes(kind) || !unitUnlocked(s, kind) || !cost || s.pearls < cost.pearls || s.shells < cost.shells) return null;
  return { pearls: s.pearls - cost.pearls, shells: s.shells - cost.shells, unitUpgrades: { ...s.unitUpgrades, [kind]: level + 1 } };
}

/** Phần nâng cấp/đặc quyền mang vào trận. */
export const boostOf = (s: Save) => ({ levels: { ...s.unitUpgrades }, pearlSack: s.perks.pearlSack, quickStaff: s.perks.quickStaff });

/** Skin chưa mở mà đã đủ tiền mua (để chấm báo). */
export const affordableSkins = (s: Save) => SKINS.filter((k) => k.price && !owns(s, k.id) && afford(s, k.price)).map((k) => k.id as string);
