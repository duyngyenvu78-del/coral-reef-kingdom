import type { EnemyKind, Tier, UnitKind } from './reefTypes.ts';

/** Bốn thủ lĩnh gốc: có sẵn và là đội hình mặc định. */
export const STARTERS: UnitKind[] = ['turtle', 'lobster', 'octopus', 'seahorse'];
export const UNIT_KINDS: UnitKind[] = [...STARTERS, 'anemone', 'puffer', 'starfish', 'mantis', 'lionfish', 'nautilus'];
export const SQUAD_SIZE = 4;

/** Thắng màn Boss của chương này thì mở quân. Mỗi con mở ngay trước chương cần nó nhất. */
export const UNLOCK_CHAPTER: Partial<Record<UnitKind, number>> = { anemone: 2, starfish: 4, puffer: 6, nautilus: 7, lionfish: 8, mantis: 9 };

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
  // Hải Quỳ: `damage` là gai chích; lượng hồi tính theo máu tối đa đồng đội (HEAL_SHARE).
  anemone: { hp: 130, damage: 15, interval: 1.8, range: 2.6, armor: 0 },
  puffer: { hp: 185, damage: 11, interval: 1.4, range: 1.35, armor: 0.2 },
  starfish: { hp: 85, damage: 11, interval: 1.3, range: 4.4, armor: 0 },
  mantis: { hp: 120, damage: 10, interval: 0.45, range: 1.8, armor: 0.1 },
  lionfish: { hp: 100, damage: 15, interval: 1.3, range: 3.6, armor: 0 },
  nautilus: { hp: 80, damage: 26, interval: 2.7, range: 9, armor: 0 },
};

/** Hải Quỳ: phần máu tối đa hồi mỗi nhịp ở C1 (mỗi cấp +2%). */
export const HEAL_SHARE = 0.15;
/** Cá Mao Tiên: đồng đội kề bên đánh nhanh hơn và tỉnh choáng nhanh gấp đôi. */
export const AURA_HASTE = 0.25;
/** Ốc Anh Vũ đánh Boss mạnh hơn. */
export const CANNON_BOSS = 1.3;

export interface EnemySpec {
  hp: number;
  speed: number;
  damage: number;
  interval: number;
  reward: number;
  /** Giáp Đá: quân thường bị giảm sát thương, Tôm Hùm đánh ×LOBSTER_BREAK. */
  armored: boolean;
  /** Máu Cổng mất khi quái chạm tới. */
  gateDamage: number;
  /** Bán kính va chạm theo ô. */
  size: number;
  boss?: boolean;
  /** Lớp giáp riêng, tính theo phần máu tối đa. */
  plate?: number;
  /** Lao nhanh khi không bị làm chậm. */
  dash?: number;
  /** Sang pha 2 khi dưới nửa máu. */
  phases?: boolean;
  /** Mini-Boss: quá nặng để bị đẩy lùi hay kéo đi (tránh giam cầm vô hạn). */
  heavy?: boolean;
}

const e = (hp: number, speed: number, damage: number, interval: number, reward: number, gateDamage: number, size: number, extra: Partial<EnemySpec> = {}): EnemySpec => ({
  hp, speed, damage, interval, reward, gateDamage, size, armored: false, ...extra,
});

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  crab: e(44, 0.5, 9, 1.0, 4, 20, 0.35),
  stoneCrab: e(90, 0.38, 14, 1.2, 7, 34, 0.4, { armored: true }),
  swordfish: e(58, 0.62, 18, 1.1, 6, 28, 0.35, { dash: 2.4 }),
  jelly: e(105, 0.34, 8, 1.2, 8, 28, 0.4),
  crablet: e(26, 0.6, 6, 0.9, 1, 9, 0.25),
  hermit: e(80, 0.3, 14, 1.3, 9, 34, 0.42, { plate: 0.8 }),
  hammerShark: e(135, 0.46, 20, 1.2, 10, 40, 0.45, { dash: 2.1 }),
  shard: e(60, 0.22, 4, 1.5, 2, 10, 0.3, { armored: true }),
  emperor: e(2600, 0.13, 55, 1.6, 80, 60, 0.85, { boss: true, plate: 0.12, dash: 1.7 }),
  volcano: e(2600, 0.11, 60, 2.0, 90, 70, 0.9, { boss: true, armored: true, plate: 0.3 }),
  octoLord: e(3000, 0.11, 45, 1.5, 100, 60, 0.9, { boss: true, plate: 0.35 }),
  ancient: e(3600, 0.11, 55, 1.6, 140, 70, 0.95, { boss: true, armored: true, plate: 0.2 }),
  magmaCrab: e(420, 0.25, 26, 1.3, 30, 60, 0.55, { heavy: true, armored: true }),
  furnace: e(2800, 0.11, 55, 1.8, 110, 70, 0.92, { boss: true, plate: 0.25, phases: true }),
  iceUrchin: e(380, 0.24, 18, 1.3, 30, 55, 0.55, { heavy: true, plate: 0.3 }),
  glacier: e(3000, 0.1, 55, 1.8, 120, 70, 0.92, { boss: true, plate: 0.2, phases: true }),
  anchorEel: e(330, 0.34, 28, 1.2, 28, 55, 0.5, { heavy: true, dash: 1.9, plate: 0.4 }),
  wreckKing: e(3200, 0.1, 60, 1.7, 130, 70, 0.95, { boss: true, armored: true, plate: 0.25, phases: true }),
  stormRay: e(300, 0.3, 20, 1.1, 30, 50, 0.5, { heavy: true }),
  jellyEmperor: e(3300, 0.11, 45, 1.5, 140, 65, 0.92, { boss: true, phases: true }),
  abyssGuard: e(460, 0.24, 30, 1.4, 36, 65, 0.55, { heavy: true, armored: true, plate: 0.35 }),
  primordial: e(4200, 0.1, 60, 1.6, 180, 80, 1, { boss: true, armored: true, plate: 0.25, phases: true }),
};

/** Sát thương của quân thường lên Giáp Đá; Tôm Hùm thì nhân LOBSTER_BREAK. */
export const ARMOR_FACTOR = 0.5;
export const LOBSTER_BREAK = 2.5;
/** Lớp giáp của Ốc Mượn Hồn chống đòn thường rất tốt. */
export const PLATE_FACTOR = 0.25;
/** Cua Hoàng Đế còn mai (chưa dính mực): đòn thường còn 40%. */
export const BOSS_SHELL = 0.4;
/** Giáp đá của Boss 3-5 và 5-5 (pha 1). */
export const BOSS_ARMOR = 0.4;
export const BOSS_SHIELD_REGEN = 0.2;
