import type { EnemyKind, Tier, UnitKind } from './reefTypes.ts';

export const UNIT_KINDS: UnitKind[] = ['turtle', 'lobster', 'octopus', 'seahorse'];

/** Mỗi cấp mạnh hơn hai lần cấp trước, để ghép luôn có lợi. */
export const TIER_POWER: Record<Tier, number> = { 1: 1, 2: 2.6, 3: 6.6, 4: 16, 5: 38 };

export interface UnitSpec {
  hp: number;
  damage: number;
  interval: number;
  range: number;
  armor: number;
}

export const UNIT_SPECS: Record<UnitKind, UnitSpec> = {
  turtle: { hp: 240, damage: 9, interval: 1.1, range: 1.1, armor: 0.3 },
  lobster: { hp: 140, damage: 24, interval: 1.0, range: 1.5, armor: 0.1 },
  octopus: { hp: 90, damage: 11, interval: 1.6, range: 4.6, armor: 0 },
  seahorse: { hp: 80, damage: 13, interval: 1.35, range: 9, armor: 0 },
};

export interface EnemySpec {
  hp: number;
  speed: number;
  damage: number;
  interval: number;
  reward: number;
  armored: boolean;
  /** Máu Cổng mất khi quái chạm tới. */
  gateDamage: number;
  /** Bán kính va chạm theo ô. */
  size: number;
}

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  crab: { hp: 44, speed: 0.5, damage: 9, interval: 1.0, reward: 4, gateDamage: 20, armored: false, size: 0.35 },
  stoneCrab: { hp: 90, speed: 0.38, damage: 14, interval: 1.2, reward: 7, gateDamage: 34, armored: true, size: 0.4 },
  swordfish: { hp: 58, speed: 0.62, damage: 18, interval: 1.1, reward: 6, gateDamage: 28, armored: false, size: 0.35 },
  jelly: { hp: 105, speed: 0.34, damage: 8, interval: 1.2, reward: 8, gateDamage: 28, armored: false, size: 0.4 },
  emperor: { hp: 2600, speed: 0.13, damage: 55, interval: 1.6, reward: 80, gateDamage: 60, armored: true, size: 0.85 },
  crablet: { hp: 26, speed: 0.6, damage: 6, interval: 0.9, reward: 1, gateDamage: 9, armored: false, size: 0.25 },
};

/** Sát thương của quân thường lên Giáp Đá; Tôm Hùm thì nhân LOBSTER_BREAK. */
export const ARMOR_FACTOR = 0.5;
export const LOBSTER_BREAK = 2.5;
/** Boss: mai dày hơn Giáp Đá thường; không bị mực làm chậm thì cuồng nộ và tái tạo giáp. */
export const BOSS_ARMOR_FACTOR = 0.15;
export const BOSS_RAGE_SPEED = 1.7;
export const BOSS_SHIELD_REGEN = 0.2;
/** Sát thương Boss nhận khi đang cuồng nộ. */
export const BOSS_RAGE_GUARD = 0.3;
